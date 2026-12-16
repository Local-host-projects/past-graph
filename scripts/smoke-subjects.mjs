#!/usr/bin/env node
/**
 * scripts/smoke-subjects.mjs - practice UI acceptance for the eight newer subjects.
 *
 * At 390x844: loads /practice, confirms all fourteen subjects are named and no
 * SOON badge remains, then opens each newer 2025 paper, checks 40 sections and
 * four options, picks one answer and requires the EXAMINER'S NOTE explanation.
 * Finally checks / and /practice fit 320px with no horizontal overflow.
 *
 * Usage:
 *   node scripts/smoke-subjects.mjs
 *   node scripts/smoke-subjects.mjs --url=http://localhost:3000
 *   node scripts/smoke-subjects.mjs --shots=.temp/subject-smoke
 *   CHROME_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe" \
 *     node scripts/smoke-subjects.mjs
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const base = arg("url", "http://localhost:3000").replace(/\/$/, "");
const shotsDir = arg("shots", ".temp/subject-smoke");
fs.mkdirSync(shotsDir, { recursive: true });

const subjects = [
  ["government", "Government"],
  ["literature", "Literature in English"],
  ["accounting", "Financial Accounting"],
  ["commerce", "Commerce"],
  ["geography", "Geography"],
  ["crs", "Christian Religious Studies"],
  ["agric", "Agricultural Science"],
  ["civic", "Civic Education"],
];

const BROWSERS = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean);
const exe = BROWSERS.find((candidate) => fs.existsSync(candidate));
if (!exe) throw new Error("no Chrome/Edge found; set CHROME_PATH");

let Socket = globalThis.WebSocket;
if (typeof Socket !== "function") ({ default: Socket } = await import("ws"));

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "pg-subject-smoke-"));
const port = 10700 + Math.floor(Math.random() * 300);
const child = spawn(exe, [
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`,
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-extensions",
  "--disable-background-networking",
  "--mute-audio",
  "--window-size=390,844",
  "--enable-unsafe-swiftshader",
  "--use-angle=swiftshader",
  "--headless=new",
  "about:blank",
], { stdio: ["ignore", "ignore", "ignore"] });
process.on("exit", () => {
  try {
    if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else child.kill("SIGKILL");
  } catch { /* already gone */ }
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let pageWs = "";
for (let attempt = 0; attempt < 600 && !pageWs; attempt++) {
  try {
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const tab = targets.find((target) => target.type === "page");
    if (tab?.webSocketDebuggerUrl) pageWs = tab.webSocketDebuggerUrl;
  } catch { /* booting */ }
  if (!pageWs) await sleep(200);
}
if (!pageWs) throw new Error("browser did not open a DevTools page");

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new Socket(url);
    ws.addEventListener("open", () => resolve(ws), { once: true });
    ws.addEventListener("error", () => reject(new Error(`cannot connect to ${url}`)), { once: true });
  });
}
class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    ws.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        if (message.error) pending.reject(new Error(message.error.message));
        else pending.resolve(message.result);
        return;
      }
      for (const fn of this.listeners.get(message.method) ?? []) fn(message.params);
    });
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }
  once(method) {
    return new Promise((resolve) => {
      const fn = (params) => {
        const list = this.listeners.get(method) ?? [];
        const index = list.indexOf(fn);
        if (index >= 0) list.splice(index, 1);
        resolve(params);
      };
      this.on(method, fn);
    });
  }
  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.delete(id)) reject(new Error(`${method} timed out`));
      }, 60000);
    });
  }
  async eval(expression) {
    const result = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result?.value;
  }
}

const page = new Cdp(await connect(pageWs));
await page.send("Page.enable");
await page.send("Runtime.enable");
await page.send("Log.enable");
const consoleErrors = [];
page.on("Runtime.exceptionThrown", (p) => consoleErrors.push(`exception: ${p.exceptionDetails?.text}`));
page.on("Log.entryAdded", (p) => {
  if (p.entry?.level === "error") consoleErrors.push(`console: ${p.entry.text}`);
});
await page.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenWidth: 390, screenHeight: 844 });
await page.send("Emulation.setTouchEmulationEnabled", { enabled: true });

async function waitFor(predicate, label, timeout = 90000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      if (await page.eval(predicate)) return;
    } catch { /* between docs */ }
    await sleep(250);
  }
  throw new Error(`timeout waiting for ${label}`);
}

async function navigate(url) {
  const loaded = page.once("Page.loadEventFired");
  await page.send("Page.navigate", { url });
  await Promise.race([loaded, sleep(30000)]);
}

async function screenshot(name) {
  const shot = await page.send("Page.captureScreenshot", { format: "png", fromSurface: true });
  fs.writeFileSync(path.join(shotsDir, `${name}.png`), Buffer.from(shot.data, "base64"));
}

// 1. Subject list: no SOON badges once the live counts resolve.
await navigate(`${base}/practice`);
await waitFor(
  "performance.getEntriesByType('resource').some((e) => e.name.includes('/api/practice?counts=1')) && ![...document.querySelectorAll('button')].some((b) => /\\bsoon\\b/i.test(b.textContent))",
  "practice subject counts"
).catch(async (error) => {
  await screenshot("debug-practice");
  throw error;
});
await sleep(1200);
const listed = await page.eval(`(() => {
  const d = document.documentElement;
  const buttons = [...document.querySelectorAll('button')].map((b) => b.textContent.replace(/\\s+/g, ' ').trim());
  const soon = buttons.filter((t) => /\\bsoon\\b/i.test(t));
  return {
    scrollWidth: d.scrollWidth,
    clientWidth: d.clientWidth,
    soonButtons: soon,
    soonAria: [...document.querySelectorAll('button[aria-label$="papers coming soon"]')].map((b) => b.textContent.replace(/\\s+/g, ' ').trim()),
    missingSubjects: ${JSON.stringify(subjects.map((s) => s[1]))}.filter((name) => !buttons.some((t) => t.includes(name))),
  };
})()`);
console.log("practice list:", JSON.stringify(listed));
if (listed.scrollWidth > listed.clientWidth + 1) throw new Error(`practice list overflows horizontally: ${listed.scrollWidth} > ${listed.clientWidth}`);
if (listed.soonButtons.length || listed.soonAria.length) throw new Error(`SOON badges remain: ${[...listed.soonButtons, ...listed.soonAria].join(', ')}`);
if (listed.missingSubjects.length) throw new Error(`subjects missing from practice list: ${listed.missingSubjects.join(', ')}`);
await screenshot("practice-list-390");

// 1b. Real click regression for the eight newer subjects:
//     subject chip -> 2025 -> "Sit this paper" -> questions actually open.
for (const [slug, name] of subjects) {
  await navigate(`${base}/practice`);
  await waitFor(
    `performance.getEntriesByType('resource').some((e) => e.name.includes('/api/practice?counts=1')) && [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === ${JSON.stringify(name)})`,
    `${slug} entry screen`
  );
  await sleep(300);
  await page.eval(`(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.replace(/\\s+/g, ' ').trim() === ${JSON.stringify(name)});
    if (!b) throw new Error('subject button missing: ${name}');
    b.scrollIntoView({ block: 'center' });
    b.click();
  })()`);
  await waitFor(
    `[...document.querySelectorAll('button')].some((b) => b.textContent.trim() === '2025')`,
    `${slug} year rail`
  );
  await page.eval(`(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === '2025');
    if (!b) throw new Error('2025 button missing');
    b.scrollIntoView({ block: 'center' });
    b.click();
  })()`);
  await waitFor(
    `[...document.querySelectorAll('button')].some((b) => b.textContent.replace(/\\s+/g, ' ').trim().startsWith('Sit this paper'))`,
    `${slug} sit button`
  );
  await page.eval(`(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.replace(/\\s+/g, ' ').trim().startsWith('Sit this paper'));
    if (!b) throw new Error('sit button missing');
    b.scrollIntoView({ block: 'center' });
    b.click();
  })()`);
  await waitFor(
    `document.querySelectorAll('.reel-section').length >= 40 || !!document.querySelector('[role="alert"]')`,
    `${slug} clicked paper`,
    30000
  );
  const clicked = await page.eval(`(() => {
    const alert = document.querySelector('[role="alert"]')?.innerText.replace(/\\s+/g, ' ').trim() ?? '';
    return {
      sections: document.querySelectorAll('.reel-section').length,
      chip: document.querySelector('.reel-chip-top')?.textContent.replace(/\\s+/g, ' ').trim() ?? '',
      firstOptions: document.querySelectorAll('.reel-section[data-i="0"] .opt').length,
      alert,
    };
  })()`);
  if (clicked.sections < 40 || clicked.firstOptions !== 4 || !clicked.chip.includes('/40')) {
    await screenshot(`click-fail-${slug}-390`);
    throw new Error(`${slug}: click flow did not open paper: ${JSON.stringify(clicked)}`);
  }
  await page.eval(`(() => {
    const b = [...document.querySelectorAll('.reels button')].find((x) => x.textContent.replace(/\\s+/g, ' ').trim().endsWith('Exit'));
    if (!b) throw new Error('Exit button missing');
    b.click();
  })()`);
  await sleep(350);
  console.log(`click ${slug}: ok`, JSON.stringify({ sections: clicked.sections, chip: clicked.chip }));
}

// 2. Open each paper, answer one question, read the explanation.
const results = [];
for (const [slug, name] of subjects) {
  await navigate(`${base}/practice?subject=${slug}&year=2025&enter=1`);
  await waitFor(
    "!!document.querySelector('.reel-section[data-i=\"0\"] .opt') && document.querySelectorAll('.reel-section').length >= 40",
    `${slug} paper`
  );
  const before = await page.eval(`(() => {
    const section = document.querySelector('.reel-section[data-i="0"]');
    const d = document.documentElement;
    return {
      chip: document.querySelector('.reel-chip-top')?.textContent.replace(/\\s+/g, ' ').trim() ?? '',
      sections: document.querySelectorAll('.reel-section').length,
      header: section?.querySelector('.slip .mono')?.textContent.replace(/\\s+/g, ' ').trim() ?? '',
      stem: section?.querySelector('.qtext')?.textContent.replace(/\\s+/g, ' ').trim().slice(0, 120) ?? '',
      optionCount: section?.querySelectorAll('.opt').length ?? 0,
      scrollWidth: d.scrollWidth,
      clientWidth: d.clientWidth,
    };
  })()`);
  if (before.optionCount !== 4) throw new Error(`${slug}: expected 4 options, saw ${before.optionCount}`);
  if (!before.chip.includes('/40')) throw new Error(`${slug}: expected /40 session label, saw "${before.chip}"`);
  if (before.scrollWidth > before.clientWidth + 1) throw new Error(`${slug}: horizontal overflow ${before.scrollWidth} > ${before.clientWidth}`);

  await page.eval(`document.querySelector('.reel-section[data-i="0"] .opt').click()`);
  await waitFor(
    "!!document.querySelector('.reel-section[data-i=\"0\"] .opt-correct') && document.querySelector('.reel-section[data-i=\"0\"]').innerText.includes(\"EXAMINER'S NOTE\")",
    `${slug} explanation`
  );
  const after = await page.eval(`(() => {
    const section = document.querySelector('.reel-section[data-i="0"]');
    const correct = section.querySelector('.opt-correct');
    const note = [...section.querySelectorAll('p')].find((p) => p.textContent.includes("EXAMINER'S NOTE"))?.parentElement;
    const noteText = note?.textContent.replace(/\\s+/g, ' ').trim() ?? '';
    const correctLabel = correct?.querySelector('span')?.textContent.trim() ?? '';
    return {
      picked: section.querySelector('.opt-wrong')?.querySelector('span')?.textContent.trim() ?? correctLabel,
      correctLabel,
      noteText,
      noteLength: noteText.length,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      overlays: section.getBoundingClientRect().right > document.documentElement.clientWidth + 1,
    };
  })()`);
  if (!after.noteText.includes("EXAMINER'S NOTE") || !/(Answer:|Correct — and here is why\.)/.test(after.noteText)) throw new Error(`${slug}: missing explanation block: ${after.noteText}`);
  if (after.noteLength < 40) throw new Error(`${slug}: explanation too short (${after.noteLength})`);
  if (after.scrollWidth > after.clientWidth + 1 || after.overlays) throw new Error(`${slug}: overflow after answering (${after.scrollWidth}/${after.clientWidth})`);
  await screenshot(`paper-${slug}-390`);
  results.push({ slug, name, ...before, ...after });
  console.log(`${slug}: ok`, JSON.stringify({ sections: before.sections, header: before.header, stem: before.stem.slice(0, 70), noteLength: after.noteLength, picked: after.picked, key: after.correctLabel }));
}

// 3. Narrow 320px spot-check of home and practice.
await page.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 640, deviceScaleFactor: 1, mobile: true, screenWidth: 320, screenHeight: 640 });
for (const route of ["/", "/practice"]) {
  await navigate(`${base}${route}`);
  await sleep(2500);
  const narrow = await page.eval(`({
    innerWidth: window.innerWidth,
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  })`);
  console.log(`320 ${route}:`, JSON.stringify(narrow));
  if (narrow.scrollWidth > narrow.clientWidth + 1) throw new Error(`320px ${route} overflows: ${narrow.scrollWidth} > ${narrow.clientWidth}`);
  await screenshot(`narrow-${route === "/" ? "home" : "practice"}-320`);
}

if (consoleErrors.length) {
  console.log("console errors:", consoleErrors.slice(0, 10));
  throw new Error(`${consoleErrors.length} console error(s)`);
}
console.log(`SMOKE OK: ${results.length}/8 papers answered with explanations; no SOON badges; 390 and 320 fit the screen.`);
process.exit(0);
