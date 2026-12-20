#!/usr/bin/env node
/**
 * scripts/smoke-mobile.mjs — horizontal-overflow acceptance at phone widths.
 *
 * Launches a fresh headless Chrome, emulates a 390x844 phone and a 320x640
 * phone, and loads each public route. A route passes only when the document's
 * scrollWidth fits its clientWidth; the widest offenders are printed when it
 * does not. Optional screenshots make the evidence reviewable.
 *
 * Usage:
 *   node scripts/smoke-mobile.mjs
 *   node scripts/smoke-mobile.mjs --url=http://localhost:3000
 *   node scripts/smoke-mobile.mjs --shots=docs/verification
 *   node scripts/smoke-mobile.mjs --routes=/,/practice
 *   CHROME_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe" \
 *     node scripts/smoke-mobile.mjs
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
const shots = arg("shots", "");
const routes = arg(
  "routes",
  "/,/practice,/music,/pathfinder,/pricing,/sims,/videos,/ask,/login,/signup"
).split(",").filter(Boolean);
const widths = [
  { width: 390, height: 844 },
  { width: 320, height: 640 },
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

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "pg-mobile-smoke-"));
const port = 11100 + Math.floor(Math.random() * 300);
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
  } catch { /* browser is booting */ }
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
      }, 45000);
    });
  }

  async eval(expression) {
    const result = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    }
    return result.result?.value;
  }
}

const page = new Cdp(await connect(pageWs));
await page.send("Page.enable");
await page.send("Runtime.enable");
await page.send("Log.enable");
await page.send("Emulation.setTouchEmulationEnabled", { enabled: true });

const failures = [];
const consoleErrors = [];
page.on("Runtime.exceptionThrown", (p) => consoleErrors.push(p.exceptionDetails?.text ?? "exception"));
page.on("Log.entryAdded", (p) => {
  if (p.entry?.level === "error") consoleErrors.push(p.entry.text);
});

const measure = `(() => {
  const d = document.documentElement;
  const vw = d.clientWidth;
  const offenders = [...document.querySelectorAll('body *')]
    .filter((el) => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && (r.right > vw + 1 || r.left < -1);
    })
    .map((el) => {
      const r = el.getBoundingClientRect();
      return {
        tag: el.tagName.toLowerCase(),
        cls: String(el.className || '').split(/\\s+/).slice(0, 3).join(' '),
        text: (el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 60),
        left: Math.round(r.left),
        right: Math.round(r.right),
      };
    })
    .sort((a, b) => b.right - a.right)
    .slice(0, 5);
  return {
    clientWidth: vw,
    scrollWidth: d.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
    offenders,
  };
})()`;

for (const { width, height } of widths) {
  await page.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: true,
    screenWidth: width,
    screenHeight: height,
  });
  for (const route of routes) {
    const url = `${base}${route.startsWith("/") ? route : `/${route}`}`;
    const loaded = page.once("Page.loadEventFired");
    try {
      await page.send("Page.navigate", { url });
      await Promise.race([loaded, sleep(25000)]);
      if (route.startsWith("/practice")) {
        for (let i = 0; i < 120; i++) {
          const done = await page.eval(
            "performance.getEntriesByType('resource').some((e) => e.name.includes('/api/practice?counts=1')) && ![...document.querySelectorAll('button')].some((b) => /\\bsoon\\b/i.test(b.textContent))"
          );
          if (done) break;
          await sleep(250);
        }
        await sleep(600);
      } else if (route === "/music") {
        for (let i = 0; i < 40; i++) {
          if (await page.eval("document.querySelectorAll('.music-row').length >= 40")) break;
          await sleep(250);
        }
      } else {
        await sleep(800);
      }
      await page.eval("document.fonts.ready.then(() => true)").catch(() => {});
      const result = await page.eval(measure);
      const ok = result.scrollWidth <= result.clientWidth + 1;
      console.log(
        `${ok ? "PASS" : "FAIL"} ${width}px ${route}  client=${result.clientWidth} scroll=${result.scrollWidth}`
      );
      if (!ok) {
        failures.push(`${width}px ${route}: ${result.scrollWidth} > ${result.clientWidth}`);
        for (const item of result.offenders) console.log("   ", JSON.stringify(item));
      }
      if (shots) {
        fs.mkdirSync(shots, { recursive: true });
        const shot = await page.send("Page.captureScreenshot", { format: "png", fromSurface: true });
        const name = `${route.replace(/\W+/g, "_") || "home"}-${width}.png`;
        fs.writeFileSync(path.resolve(shots, name), Buffer.from(shot.data, "base64"));
      }
    } catch (error) {
      failures.push(`${width}px ${route}: ${error.message}`);
      console.log(`FAIL ${width}px ${route}: ${error.message}`);
    }
  }
}

if (consoleErrors.length) {
  console.log(`console errors (${consoleErrors.length}):`);
  for (const line of [...new Set(consoleErrors)].slice(0, 8)) console.log("  ", line);
}
if (failures.length) {
  console.error(`mobile smoke failed: ${failures.length} check(s)`);
  process.exit(1);
}
console.log(
  `mobile smoke ok: ${routes.length} routes at ${widths.map((w) => w.width).join(" and ")}px, no horizontal overflow.`
);
process.exit(0);
