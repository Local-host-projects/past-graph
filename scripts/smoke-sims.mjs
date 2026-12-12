#!/usr/bin/env node
/**
 * scripts/smoke-sims.mjs — dependency-free smoke test for /sims.
 *
 * Launches a local Chrome/Edge through the DevTools Protocol (Node's built-in
 * WebSocket, no Playwright), opens every lab card, scrolls it into view, pokes
 * any board canvas with real pointer events, and fails on:
 *   - a page exception or console error,
 *   - a LabBoundary fallback ("This board could not load"),
 *   - a lab card with no title.
 *
 * The canvas poke is the deterministic reproduction of the OhmSim
 * `getPointAt` crash: three pointer paths across the first canvas.
 *
 * Usage:
 *   node scripts/smoke-sims.mjs
 *   node scripts/smoke-sims.mjs --url=http://localhost:3000/sims
 *   CHROME_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe" \
 *     node scripts/smoke-sims.mjs
 *
 * Exit code 0 only when every card rendered and no page error was recorded.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};

const base = arg("url", process.env.SMOKE_URL || "http://localhost:3000/sims").replace(/\/$/, "");
const settleMs = Number(arg("settle", "900"));
const headless = arg("headed", "") === "" ? true : false;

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
if (!exe) {
  console.error("smoke: no Chrome/Edge found. Set CHROME_PATH to a Chromium binary.");
  process.exit(2);
}
/**
 * Node 22.12+ has a global WebSocket. The repo also carries `ws` (Next puts it
 * in node_modules); use that when the script runs on an older local Node.
 */
let Socket = globalThis.WebSocket;
if (typeof Socket !== "function") {
  try {
    ({ default: Socket } = await import("ws"));
  } catch {
    console.error("smoke: no WebSocket client. Use Node 22.12+ or install `ws`.");
    process.exit(2);
  }
}

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "pg-sims-smoke-"));
const port = 9300 + Math.floor(Math.random() * 500);
const browserArgs = [
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`,
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-extensions",
  "--disable-background-networking",
  "--mute-audio",
  "--window-size=1280,960",
  "--enable-unsafe-swiftshader",
  "--use-angle=swiftshader",
  ...(headless ? ["--headless=new"] : []),
  "about:blank",
];

const child = spawn(exe, browserArgs, { stdio: ["ignore", "ignore", "ignore"] });

process.on("exit", () => {
  try { child.kill(); } catch { /* already gone */ }
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const origin = `http://127.0.0.1:${port}`;
let pageWs = "";
for (let attempt = 0; attempt < 100 && !pageWs; attempt++) {
  try {
    const targets = await (await fetch(`${origin}/json/list`)).json();
    const tab = targets.find((target) => target.type === "page");
    if (tab?.webSocketDebuggerUrl) pageWs = tab.webSocketDebuggerUrl;
  } catch {
    /* browser is still booting */
  }
  if (!pageWs) await sleep(200);
}
if (!pageWs) {
  child.kill();
  throw new Error(`browser did not open a DevTools page on port ${port}`);
}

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
    return () => {
      const list = this.listeners.get(method) ?? [];
      const index = list.indexOf(fn);
      if (index >= 0) list.splice(index, 1);
    };
  }

  once(method) {
    return new Promise((resolve) => {
      const off = this.on(method, (params) => {
        off();
        resolve(params);
      });
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.delete(id)) reject(new Error(`${method} timed out`));
      }, 30000);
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

const problems = [];
const record = (kind, text) => {
  const clean = String(text ?? "").split("\n")[0].slice(0, 300);
  if (!clean) return;
  if (/favicon\.ico/i.test(clean)) return;
  problems.push(`${kind}: ${clean}`);
};

page.on("Runtime.exceptionThrown", (event) => {
  const d = event.exceptionDetails;
  record("exception", d?.exception?.description ?? d?.text ?? "unknown exception");
});
page.on("Runtime.consoleAPICalled", (event) => {
  if (event.type !== "error") return;
  const text = (event.args ?? [])
    .map((item) => item.value ?? item.description ?? item.unserializableValue ?? "")
    .join(" ");
  record("console.error", text);
});
page.on("Log.entryAdded", (event) => {
  if (event.entry?.level !== "error") return;
  record("log.error", `${event.entry.text}${event.entry.url ? ` (${event.entry.url})` : ""}`);
});
page.on("Page.javascriptDialogOpening", (event) => record("dialog", event.message));

await page.send("Page.enable");
await page.send("Runtime.enable");
await page.send("Log.enable");
await page.send("Emulation.setDeviceMetricsOverride", {
  width: 1280,
  height: 960,
  deviceScaleFactor: 1,
  mobile: false,
});

const loaded = page.once("Page.loadEventFired");
await page.send("Page.navigate", { url: base });
await Promise.race([loaded, sleep(30000)]);
await sleep(2500);

const title = await page.eval("document.title");
if (!/sims/i.test(title)) problems.push(`page title does not look like /sims: "${title}"`);

// Wait until every local board has mounted its card.
const localCount = (await page.eval("document.querySelectorAll('[data-lab-card]').length")) || 0;
if (localCount < 9) problems.push(`expected at least 9 local lab cards, found ${localCount}`);
if (localCount === 0) {
  // Nothing else is worth poking.
} else {
  await page.eval(`
    (async () => {
      const deadline = Date.now() + 20000;
      while (Date.now() < deadline) {
        if (document.querySelectorAll('[data-lab-card]').length >= 9) return true;
        await new Promise((r) => setTimeout(r, 200));
      }
      return false;
    })()
  `);
}

const totalCards = await page.eval(
  "document.querySelectorAll('[data-lab-card],[data-sim-card]').length"
);
console.log(`smoke: ${base} · ${totalCards} labs (${localCount} local)`);

for (let index = 0; index < totalCards; index++) {
  const card = await page.eval(`
    (() => {
      const cards = [...document.querySelectorAll('[data-lab-card],[data-sim-card]')];
      const card = cards[${index}];
      if (!card) return null;
      card.scrollIntoView({ block: "center", inline: "nearest" });
      return {
        name: card.getAttribute('data-lab-card') || card.getAttribute('data-sim-card'),
        title: (card.querySelector('h3')?.textContent || '').trim(),
        locked: /Included with Premium/.test(card.textContent || ''),
        canvas: !!card.querySelector('canvas'),
      };
    })()
  `);
  if (!card) {
    problems.push(`card ${index} disappeared while scrolling`);
    continue;
  }
  await sleep(settleMs);

  const state = await page.eval(`
    (() => {
      const cards = [...document.querySelectorAll('[data-lab-card],[data-sim-card]')];
      const card = cards[${index}];
      if (!card) return { missing: true };
      const alert = card.querySelector('[role="alert"]');
      const canvas = card.querySelector('canvas');
      if (canvas) {
        const r = canvas.getBoundingClientRect();
        if (r.width > 20 && r.height > 20) {
          for (const [px, py] of [[0.2, 0.5], [0.5, 0.5], [0.7, 0.35]]) {
            const x = r.left + r.width * px;
            const y = r.top + r.height * py;
            for (const type of ["pointerdown", "pointermove", "pointerup"]) {
              canvas.dispatchEvent(new PointerEvent(type, {
                bubbles: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse",
                buttons: type === "pointerup" ? 0 : 1,
              }));
            }
          }
        }
      }
      return {
        alert: alert ? (alert.textContent || "").trim().slice(0, 160) : "",
        canvas: !!canvas,
      };
    })()
  `);
  await sleep(450);

  const tail = await page.eval(`
    (() => {
      const cards = [...document.querySelectorAll('[data-lab-card],[data-sim-card]')];
      const card = cards[${index}];
      if (!card) return { missing: true };
      return {
        alert: card.querySelector('[role="alert"]')?.textContent?.trim().slice(0, 160) || "",
      };
    })()
  `);

  const label = card.title || card.name;
  if (!card.title) problems.push(`${card.name}: card has no title`);
  if (state.alert || tail.alert) {
    problems.push(`${label}: board fallback shown — ${state.alert || tail.alert}`);
  }
  if (state.missing) problems.push(`${label}: card disappeared after interaction`);
  console.log(
    `  ${card.locked ? "locked" : state.canvas || card.canvas ? "poke  " : "open  "} ${label}`
  );
}

// Give any late animation-frame throw a chance to surface after the last poke.
await sleep(1200);

child.kill();
try {
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 120 });
} catch {
  /* Chrome may still hold a file on Windows; a temp dir is harmless. */
}

if (problems.length) {
  console.error(`\nsmoke: FAIL — ${problems.length} problem${problems.length === 1 ? "" : "s"}`);
  for (const problem of [...new Set(problems)]) console.error(`  - ${problem}`);
  process.exit(1);
}
console.log(`\nsmoke: PASS — every lab rendered and no page error was recorded.`);
process.exit(0);
