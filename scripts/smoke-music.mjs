#!/usr/bin/env node
/**
 * scripts/smoke-music.mjs — the Music Room acceptance pass for the supplied
 * MP3 library (43 tracks: 30 classical + 13 jazz).
 *
 * Launches a fresh headless Chrome profile, so "signed out" is real, at
 * 390x844 with touch emulation. It then walks the public Music Room:
 * renders 43 real recordings without autoplay, checks truthful provenance for
 * a classical row (no invented licence) and a jazz row (CREDITS.txt), starts
 * and pauses from the page and the floating player using a detached
 * HTMLAudioElement, persists volume and selection, exercises keyboard filters,
 * intercepts `/api/features` to prove the closed state and hidden links,
 * checks landscape overflow, and finally checks desktop nav and the sitemap.
 *
 * Usage:
 *   node scripts/smoke-music.mjs
 *   node scripts/smoke-music.mjs --url=http://localhost:3000/music
 *   node scripts/smoke-music.mjs --headed --shots=docs/verification
 *   CHROME_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe" \
 *     node scripts/smoke-music.mjs
 *
 * Exit code 0 only when every check passes and no console error/warning is
 * recorded.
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

const base = arg("url", process.env.SMOKE_URL || "http://localhost:3000/music").replace(/\/$/, "");
const musicUrl = /\/music$/.test(base) ? base : `${base}/music`;
const origin = new URL(musicUrl).origin;
const headless = !argv.includes("--headed");
const shots = arg("shots", "");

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
  console.error("smoke-music: no Chrome/Edge found. Set CHROME_PATH to a Chromium binary.");
  process.exit(2);
}

let Socket = globalThis.WebSocket;
if (typeof Socket !== "function") {
  try {
    ({ default: Socket } = await import("ws"));
  } catch {
    console.error("smoke-music: no WebSocket client. Use Node 22.12+ or install `ws`.");
    process.exit(2);
  }
}

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "pg-music-smoke-"));
const port = 9800 + Math.floor(Math.random() * 400);
const child = spawn(
  exe,
  [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "--disable-background-networking",
    "--mute-audio",
    "--autoplay-policy=no-user-gesture-required",
    "--window-size=390,844",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
    ...(headless ? ["--headless=new"] : []),
    "about:blank",
  ],
  { stdio: ["ignore", "ignore", "ignore"] }
);

process.on("exit", () => {
  try {
    if (process.platform === "win32") {
      spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      child.kill("SIGKILL");
    }
  } catch {
    /* already gone */
  }
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let pageWs = "";
for (let attempt = 0; attempt < 100 && !pageWs; attempt++) {
  try {
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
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
  if (/Third-party cookie/i.test(clean)) return;
  problems.push(`${kind}: ${clean}`);
};
const pass = (label) => console.log(`  ok  ${label}`);

page.on("Runtime.exceptionThrown", (event) => {
  const d = event.exceptionDetails;
  record("exception", d?.exception?.description ?? d?.text ?? "unknown exception");
});
page.on("Runtime.consoleAPICalled", (event) => {
  if (event.type !== "error" && event.type !== "warning") return;
  const text = (event.args ?? [])
    .map((item) => item.value ?? item.description ?? item.unserializableValue ?? "")
    .join(" ");
  record(`console.${event.type}`, text);
});
page.on("Log.entryAdded", (event) => {
  if (event.entry?.level !== "error" && event.entry?.level !== "warning") return;
  record(`log.${event.entry.level}`, `${event.entry.text}${event.entry.url ? ` (${event.entry.url})` : ""}`);
});
page.on("Page.javascriptDialogOpening", (event) => record("dialog", event.message));

await page.send("Page.enable");
await page.send("Runtime.enable");
await page.send("Log.enable");
await page.send("Page.addScriptToEvaluateOnNewDocument", {
  source: `
    window.__pgAudioContexts = 0;
    window.__pgAudios = [];
    try {
      const NativeContext = window.AudioContext;
      if (NativeContext) {
        function CountedAudioContext(...args) {
          window.__pgAudioContexts += 1;
          return new NativeContext(...args);
        }
        CountedAudioContext.prototype = NativeContext.prototype;
        window.AudioContext = CountedAudioContext;
      }
    } catch { /* counting is best-effort */ }
    try {
      const NativeAudio = window.Audio;
      if (NativeAudio) {
        function TrackedAudio(...args) {
          const el = new NativeAudio(...args);
          window.__pgAudios.push(el);
          return el;
        }
        TrackedAudio.prototype = NativeAudio.prototype;
        window.Audio = TrackedAudio;
      }
    } catch { /* tracking is best-effort */ }
  `,
});

async function metrics(width, height, mobile) {
  await page.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
    screenWidth: width,
    screenHeight: height,
  });
  await page.send("Emulation.setTouchEmulationEnabled", { enabled: mobile });
  await sleep(350);
}

async function navigate(url) {
  const loaded = page.once("Page.loadEventFired");
  await page.send("Page.navigate", { url });
  await Promise.race([loaded, sleep(20000)]);
  await sleep(900);
}

async function waitFor(expression, label, timeout = 20000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    try {
      if (await page.eval(expression)) return;
    } catch {
      /* page is between documents */
    }
    await sleep(140);
  }
  throw new Error(`timed out waiting for ${label}`);
}

function check(ok, label, detail = "") {
  if (ok) pass(label);
  else problems.push(`${label}${detail ? ` — ${detail}` : ""}`);
  return ok;
}

function screenshot(name) {
  if (!shots) return;
  try {
    fs.mkdirSync(path.resolve(shots), { recursive: true });
    return page.send("Page.captureScreenshot", { format: "png", fromSurface: true }).then((result) => {
      fs.writeFileSync(path.resolve(shots, name), Buffer.from(result.data, "base64"));
    });
  } catch {
    /* a missing screenshot should not fail the functional pass */
  }
}

await metrics(390, 844, true);

/* ------------------------------------------------------------------ */
/* M1 — signed-out render, counts, no autoplay                         */
/* ------------------------------------------------------------------ */
console.log("M1 — signed-out render and no autoplay");
const html = await (await fetch(musicUrl)).text();
const ssrRows = (html.match(/class="music-row"/g) ?? []).length;
check(ssrRows >= 43, "fresh signed-out HTML contains 43 track rows", `found ${ssrRows}`);

await navigate(musicUrl);
await waitFor("document.querySelectorAll('.music-row').length >= 43", "the 43-track library");
await sleep(500);

const first = await page.eval(`(() => ({
  rows: document.querySelectorAll('.music-row').length,
  badges: [...document.querySelectorAll('.music-head-badges span')].map((s) => s.textContent.trim()),
  playing: document.querySelectorAll('.music-row[data-playing="1"]').length,
  kicker: document.querySelector('.music-now .music-kicker')?.textContent.trim() ?? '',
  play: document.querySelector('.music-play')?.textContent.replace(/\\s+/g, ' ').trim() ?? '',
  media: document.querySelectorAll('audio, iframe').length,
  audios: window.__pgAudios.length,
  contexts: window.__pgAudioContexts,
  pill: !!document.querySelector('.study-amb'),
  overflow: document.documentElement.scrollWidth - window.innerWidth,
}))()`);
check(first.rows === 43, "43 track rows rendered", String(first.rows));
check(
  first.badges.length === 3 &&
    first.badges[0] === "43 recordings" &&
    first.badges[1] === "30 classical" &&
    first.badges[2] === "13 jazz",
  "badges show 43 recordings / 30 classical / 13 jazz",
  first.badges.join(" · ")
);
check(first.playing === 0 && /Play/.test(first.play) && first.kicker === "SELECTED", "nothing plays until Play", `${first.kicker} / ${first.play}`);
check(first.media === 0 && first.audios === 0, "no audio element created on mount", `${first.media} DOM / ${first.audios} Audio()`);
check(first.contexts === 0, "no AudioContext created on mount", String(first.contexts));
check(first.pill === false, "no ambience pill before the learner starts audio");
check(first.overflow <= 1, "no horizontal overflow at 390x844", String(first.overflow));

await screenshot("music-mobile-2026-12-15.png");

/* ------------------------------------------------------------------ */
/* M2 — provenance, HTMLAudio playback, selection persistence          */
/* ------------------------------------------------------------------ */
console.log("M2 — provenance, playback and selection persistence");
const selected = await page.eval(`(() => {
  const row = [...document.querySelectorAll('.music-row')].find((r) => r.textContent.includes('Gymnop'));
  if (!row) return false;
  row.querySelector('.music-row-main').click();
  return true;
})()`);
check(selected, "Gymnopedie row can be selected");
await sleep(300);
await page.eval(`(() => {
  const row = [...document.querySelectorAll('.music-row')].find((r) => r.textContent.includes('Gymnop'));
  row.querySelector('.music-row-source').click();
  return true;
})()`);
await sleep(250);
const classical = await page.eval(`(() => {
  const row = [...document.querySelectorAll('.music-row')].find((r) => r.textContent.includes('Gymnop'));
  return {
    heading: document.querySelector('.music-now h2')?.textContent.trim() ?? '',
    meta: document.querySelector('.music-now-meta')?.textContent.trim() ?? '',
    licence: row.querySelector('.music-row-licence')?.textContent.replace(/\\s+/g, ' ').trim() ?? '',
  };
})()`);
check(classical.heading === "Gymnopedie No 1", "selected track is Gymnopedie No 1", classical.heading);
check(/Erik Satie/.test(classical.meta) && !/1888/.test(classical.meta), "metadata names Satie without an invented year", classical.meta);
check(
  /no licence statement/i.test(classical.licence) && /Night_Study_Audio_1/.test(classical.licence) && /ID3 title/i.test(classical.licence),
  "classical licence gap is stated plainly with filename/ID3 provenance",
  classical.licence.slice(0, 140)
);

await page.eval(`(() => {
  const row = [...document.querySelectorAll('.music-row')].find((r) => r.textContent.includes("Ain't") || r.textContent.includes('Misbehav'));
  row.querySelector('.music-row-source').click();
  return true;
})()`);
await sleep(250);
const jazz = await page.eval(`(() => {
  const row = [...document.querySelectorAll('.music-row')].find((r) => r.textContent.includes("Ain't") || r.textContent.includes('Misbehav'));
  return row.querySelector('.music-row-licence')?.textContent.replace(/\\s+/g, ' ').trim() ?? '';
})()`);
check(
  /OpenEWLD/i.test(jazz) && /public domain/i.test(jazz) && /CREDITS\.txt/.test(jazz) && /FluidR3/.test(jazz),
  "jazz provenance cites CREDITS.txt, OpenEWLD and the FluidR3 sounds",
  jazz.slice(0, 140)
);

await page.eval("document.querySelector('.music-play').click()");
await sleep(900);
const playing = await page.eval(`(() => {
  const el = window.__pgAudios[0];
  return {
    button: document.querySelector('.music-play')?.textContent.replace(/\\s+/g, ' ').trim() ?? '',
    row: document.querySelector('.music-row[data-playing="1"]')?.textContent.includes('Gymnop') ?? false,
    audios: window.__pgAudios.length,
    src: el?.src ?? '',
    paused: el?.paused,
    contexts: window.__pgAudioContexts,
    stored: localStorage.getItem('pg_ambience_track'),
  };
})()`);
check(/Pause/.test(playing.button) && playing.row, "Play produces a playing state", playing.button);
check(playing.audios === 1 && /\/music\/classical\/01-satie-gymnopedie-no-1\.mp3$/.test(playing.src) && playing.paused === false, "one HTMLAudioElement plays the local MP3", playing.src);
check(playing.contexts === 0, "playback uses audio elements, not Web Audio synthesis", String(playing.contexts));
check(playing.stored === "satie-gymnopedie-no-1", "selected track is stored locally", playing.stored ?? "missing");

await navigate(musicUrl);
await waitFor("document.querySelectorAll('.music-row').length >= 43", "the library after reload");
const reloaded = await page.eval(`(() => ({
  heading: document.querySelector('.music-now h2')?.textContent.trim() ?? '',
  playing: document.querySelectorAll('.music-row[data-playing="1"]').length,
  audios: window.__pgAudios.length,
}))()`);
check(reloaded.heading === "Gymnopedie No 1", "selected track survives reload", reloaded.heading);
check(reloaded.playing === 0 && reloaded.audios === 0, "reload does not resume or load audio", `${reloaded.playing} playing / ${reloaded.audios} Audio()`);

/* ------------------------------------------------------------------ */
/* M3 — page and floating player stay in sync                          */
/* ------------------------------------------------------------------ */
console.log("M3 — page and floating player");
await page.eval("document.querySelector('.music-play').click()");
await waitFor("!!document.querySelector('.study-amb')", "the floating player");
await sleep(300);
check(true, "starting from the page shows the floating player");

await page.eval("document.querySelector('.music-play').click()");
await sleep(400);
const paused = await page.eval(`(() => ({
  page: document.querySelector('.music-play')?.textContent.replace(/\\s+/g, ' ').trim() ?? '',
  pill: !!document.querySelector('.study-amb'),
  paused: document.querySelector('.study-amb')?.getAttribute('data-paused') ?? '',
  text: document.querySelector('.study-amb')?.textContent.replace(/\\s+/g, ' ').trim() ?? '',
  audios: window.__pgAudios.length,
  elPaused: window.__pgAudios[0]?.paused,
}))()`);
check(/Play/.test(paused.page) && paused.pill && paused.paused === "1" && /paused/i.test(paused.text), "pausing from the page leaves a paused mini-player", paused.text.slice(0, 90));
check(paused.audios === 1 && paused.elPaused === true, "pause reuses the same single audio element", `${paused.audios} / paused=${paused.elPaused}`);

await page.eval("document.querySelector('.amb-play').click()");
await sleep(400);
const resumed = await page.eval(`(() => ({
  page: document.querySelector('.music-play')?.textContent.replace(/\\s+/g, ' ').trim() ?? '',
  playing: document.querySelectorAll('.music-row[data-playing="1"]').length,
  audios: window.__pgAudios.length,
}))()`);
check(/Pause/.test(resumed.page) && resumed.playing === 1, "playing from the mini-player updates the page", resumed.page);
check(resumed.audios === 1, "still one audio element after mini-player play", String(resumed.audios));

await page.eval("document.querySelector('.amb-play').click()");
await sleep(400);
const stopped = await page.eval(`(() => ({
  page: document.querySelector('.music-play')?.textContent.replace(/\\s+/g, ' ').trim() ?? '',
  playing: document.querySelectorAll('.music-row[data-playing="1"]').length,
}))()`);
check(/Play/.test(stopped.page) && stopped.playing === 0, "pausing from the mini-player updates the page", stopped.page);

/* ------------------------------------------------------------------ */
/* M4 — volume persistence and mini-player reflection                  */
/* ------------------------------------------------------------------ */
console.log("M4 — volume persistence");
await page.eval(`(() => {
  const slider = document.querySelector('.music-volume input');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(slider, '0.35');
  slider.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
})()`);
await sleep(300);
await page.eval("document.querySelector('button.amb-mix')?.click()");
await sleep(300);
const volume = await page.eval(`(() => ({
  stored: localStorage.getItem('pg_ambience_volume'),
  page: document.querySelector('.music-volume input')?.value ?? '',
  pill: document.querySelector('input[aria-label="Ambience volume"]')?.value ?? '',
}))()`);
check(volume.stored === "0.35" && volume.page === "0.35", "volume is stored and reflected on the page", `${volume.stored} / ${volume.page}`);
check(volume.pill === "0.35", "floating player reflects the same volume", volume.pill || "no pill slider");

await navigate(musicUrl);
await waitFor("document.querySelectorAll('.music-row').length >= 43", "the library after volume reload");
const volumeReloaded = await page.eval(`(() => ({
  stored: localStorage.getItem('pg_ambience_volume'),
  page: document.querySelector('.music-volume input')?.value ?? '',
}))()`);
check(volumeReloaded.stored === "0.35" && volumeReloaded.page === "0.35", "volume survives reload", `${volumeReloaded.stored} / ${volumeReloaded.page}`);

/* ------------------------------------------------------------------ */
/* M6 — mobile layout                                                 */
/* ------------------------------------------------------------------ */
console.log("M6 — 390x844 layout");
await page.eval("document.querySelector('.music-row').scrollIntoView({ block: 'center' })");
// The global stylesheet uses smooth scrolling; wait for the row to settle.
for (let i = 0; i < 30; i++) {
  const top = await page.eval("document.querySelector('.music-row').getBoundingClientRect().top");
  if (top >= 0 && top < 844 - 64) break;
  await sleep(100);
}
await sleep(250);
const mobile = await page.eval(`(() => {
  const row = document.querySelector('.music-row');
  const rect = row.getBoundingClientRect();
  const at = document.elementFromPoint(rect.left + 20, rect.top + rect.height / 2);
  const play = row.querySelector('.music-row-play')?.getBoundingClientRect();
  const filter = document.querySelector('.music-filter')?.getBoundingClientRect();
  return {
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    rowTop: rect.top,
    rowVisible: rect.top >= 0 && rect.bottom <= window.innerHeight,
    hitRow: row.contains(at) || row === at,
    playHeight: play?.height ?? 0,
    filterHeight: filter?.height ?? 0,
    padBottom: getComputedStyle(document.querySelector('.music-room')).paddingBottom,
    tabs: !!document.querySelector('.mobile-tabs'),
    heading: document.querySelector('.music-head h1')?.textContent.trim() ?? '',
    now: !!document.querySelector('.music-now'),
    filters: !!document.querySelector('.music-filters'),
  };
})()`);
check(mobile.heading === "Forty-three recordings for deep work." && mobile.now && mobile.filters, "header, now-playing and filters are reachable", mobile.heading);
check(mobile.overflow <= 1, "no horizontal overflow at 390x844", String(mobile.overflow));
check(mobile.rowVisible && mobile.hitRow, "first track row is visible and not covered", `top ${Math.round(mobile.rowTop)}`);
check(mobile.playHeight >= 40 && mobile.filterHeight >= 36, "track and filter controls keep usable heights", `${mobile.playHeight}/${mobile.filterHeight}`);
check(mobile.tabs && parseFloat(mobile.padBottom) >= 80, "mobile tabs exist and the list has bottom clearance", `${mobile.padBottom}`);

/* ------------------------------------------------------------------ */
/* M7 — keyboard, names and live region                                */
/* ------------------------------------------------------------------ */
console.log("M7 — keyboard and announcements");
const keyboard = await page.eval(`(() => {
  const classical = [...document.querySelectorAll('.music-filter')].find((b) => b.textContent.includes('Classical'));
  classical.focus();
  return document.activeElement === classical;
})()`);
check(keyboard, "a category filter can receive keyboard focus");
await page.send("Input.dispatchKeyEvent", {
  type: "keyDown",
  key: " ",
  code: "Space",
  windowsVirtualKeyCode: 32,
  nativeVirtualKeyCode: 32,
});
await page.send("Input.dispatchKeyEvent", {
  type: "keyUp",
  key: " ",
  code: "Space",
  windowsVirtualKeyCode: 32,
  nativeVirtualKeyCode: 32,
});
await sleep(500);
const filtered = await page.eval(`(() => ({
  pressed: [...document.querySelectorAll('.music-filter')].find((b) => b.textContent.includes('Classical'))?.getAttribute('aria-pressed'),
  rows: document.querySelectorAll('.music-row').length,
  groupLabels: [...document.querySelectorAll('.music-filters [role="group"]')].map((g) => g.getAttribute('aria-label')),
  live: document.querySelector('.music-status')?.getAttribute('aria-live') ?? '',
  playName: document.querySelector('.music-play')?.getAttribute('aria-label') ?? '',
  rowButtons: [...document.querySelectorAll('.music-row')].every((r) => r.querySelectorAll('button').length === 3),
}))()`);
check(filtered.pressed === "true" && filtered.rows === 30, "Space selects the Classical filter", `${filtered.pressed} / ${filtered.rows} rows`);
check(filtered.groupLabels.includes("Categories") && filtered.groupLabels.includes("Moods"), "filter groups are announced", filtered.groupLabels.join(" · "));
check(filtered.live === "polite", "status text is a polite live region", filtered.live);
check(/^(Play|Pause) Gymnopedie No 1$/.test(filtered.playName), "play/pause has a track-specific name", filtered.playName);
check(filtered.rowButtons, "every row exposes select, play and source buttons");

/* ------------------------------------------------------------------ */
/* M5 — flag off; links disappear and audio cannot start               */
/* ------------------------------------------------------------------ */
console.log("M5 — ambience flag off");
let offMode = false;
page.on("Fetch.requestPaused", (params) => {
  if (offMode) {
    const body = Buffer.from(JSON.stringify({ flags: { ambience: false }, videos: [] })).toString("base64");
    page
      .send("Fetch.fulfillRequest", {
        requestId: params.requestId,
        responseCode: 200,
        responseHeaders: [
          { name: "Content-Type", value: "application/json" },
          { name: "Cache-Control", value: "no-store" },
        ],
        body,
      })
      .catch(() => {});
  } else {
    page.send("Fetch.continueRequest", { requestId: params.requestId }).catch(() => {});
  }
});
await page.send("Fetch.enable", {
  patterns: [{ urlPattern: "*api/features*", requestStage: "Request" }],
});
offMode = true;
await navigate(musicUrl);
await waitFor("!!document.querySelector('.music-off')", "the feature-off notice");
await sleep(700);
const off = await page.eval(`(() => ({
  notice: document.querySelector('.music-off')?.textContent.replace(/\\s+/g, ' ').trim() ?? '',
  rows: document.querySelectorAll('.music-row').length,
  contexts: window.__pgAudioContexts,
  audios: window.__pgAudios.length,
  pill: !!document.querySelector('.study-amb, .study-amb-offer'),
  topLinks: [...document.querySelectorAll('a[aria-label="Open the Music Room"], nav a[href="/music"]')].length,
  footer: document.querySelectorAll('footer a[href="/music"]').length,
}))()`);
check(/Music is switched off for now/i.test(off.notice), "closed notice explains the owner switch", off.notice.slice(0, 90));
check(off.rows === 0, "no playable rows in the closed state", String(off.rows));
check(off.contexts === 0 && off.audios === 0, "no audio engine is created while closed", `${off.contexts} contexts / ${off.audios} audios`);
check(off.pill === false, "the floating offer is gone", "pill present");
check(off.topLinks === 0, "top and mobile Music links are hidden", `${off.topLinks} left`);
check(off.footer === 0, "footer Music link is hidden", `${off.footer} left`);

await page.eval(`(() => {
  const more = [...document.querySelectorAll('.mobile-tab')].find((b) => b.textContent.includes('More'));
  more?.click();
  return !!more;
})()`);
await sleep(350);
const offMore = await page.eval(`(() => ({
  sheet: !!document.querySelector('.mobile-more-sheet'),
  music: document.querySelectorAll('.mobile-more-sheet a[href="/music"]').length,
}))()`);
check(offMore.sheet && offMore.music === 0, "mobile More sheet omits the Music Room", `${offMore.music} link(s)`);
await page.eval("document.querySelector('button[aria-label=\"Close menu\"]')?.click()");

offMode = false;
await page.send("Fetch.disable");
await navigate(musicUrl);
await waitFor("document.querySelectorAll('.music-row').length >= 43", "the library after the flag is restored");
const restored = await page.eval(`(() => ({
  footer: document.querySelectorAll('footer a[href="/music"]').length,
  top: document.querySelectorAll('nav a[href="/music"]').length,
  heading: document.querySelector('.music-head h1')?.textContent.trim() ?? '',
}))()`);
check(restored.footer === 1 && restored.top >= 1, "Music links return when the flag is restored", `${restored.top} top / ${restored.footer} footer`);

/* ------------------------------------------------------------------ */
/* M10 — navigation reachability                                      */
/* ------------------------------------------------------------------ */
console.log("M10 — navigation reachability");
const mobilePill = await page.eval(`(() => {
  const pill = document.querySelector('a.pill-link[aria-label="Open the Music Room"]');
  if (!pill) return false;
  return getComputedStyle(pill).display !== 'none';
})()`);
check(mobilePill, "mobile top-pill Music link is visible");
await page.eval(`(() => {
  [...document.querySelectorAll('.mobile-tab')].find((b) => b.textContent.includes('More'))?.click();
  return true;
})()`);
await sleep(350);
const mobileMore = await page.eval(`(() => ({
  sheet: !!document.querySelector('.mobile-more-sheet'),
  music: document.querySelector('.mobile-more-sheet a[href="/music"]')?.textContent.replace(/\\s+/g, ' ').trim() ?? '',
}))()`);
check(mobileMore.sheet && /Music room/.test(mobileMore.music), "mobile More sheet reaches the Music Room", mobileMore.music.slice(0, 70));
await page.eval("document.querySelector('button[aria-label=\"Close menu\"]')?.click()");

await metrics(1280, 900, false);
await navigate(musicUrl);
await waitFor("document.querySelectorAll('.music-row').length >= 43", "the desktop library");
const desktop = await page.eval(`(() => {
  const links = [...document.querySelectorAll('nav a[href="/music"]')].filter((a) => getComputedStyle(a).display !== "none");
  const footer = [...document.querySelectorAll('footer a[href="/music"]')].filter((a) => getComputedStyle(a).display !== "none");
  return {
    top: links.map((a) => a.textContent.trim()),
    footer: footer.length,
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    columns: getComputedStyle(document.querySelector('.music-now')).gridTemplateColumns,
  };
})()`);
check(desktop.top.includes("Music"), "desktop nav shows Music without an overflow menu", desktop.top.join(" · "));
check(desktop.footer >= 1, "desktop footer shows Music", String(desktop.footer));
check(desktop.overflow <= 1, "desktop layout does not overflow", String(desktop.overflow));
await screenshot("music-desktop-2026-12-15.png");

/* ------------------------------------------------------------------ */
/* M9 — sitemap and real local MP3 assets                              */
/* ------------------------------------------------------------------ */
console.log("M9 — sitemap and local MP3 files");
try {
  const sitemap = await (await fetch(`${origin}/sitemap.xml`)).text();
  check(sitemap.includes("/music"), "sitemap lists /music");
} catch (error) {
  check(false, "sitemap is reachable", String(error));
}
try {
  const credits = await (await fetch(`${origin}/music/CREDITS-jazz.txt`)).text();
  check(
    credits.includes("OpenEWLD") && credits.includes("public domain in the US"),
    "jazz CREDITS.txt is served beside the MP3s"
  );
  const head = await fetch(`${origin}/music/classical/01-satie-gymnopedie-no-1.mp3`, { method: "HEAD" });
  check(
    head.ok && Number(head.headers.get("content-length") ?? 0) > 100000,
    "first classical MP3 resolves with real bytes",
    `${head.status} / ${head.headers.get("content-length")}`
  );
  const jazzHead = await fetch(`${origin}/music/jazz/02-ain-t-misbehavin.mp3`, { method: "HEAD" });
  check(jazzHead.ok && Number(jazzHead.headers.get("content-length") ?? 0) > 100000, "jazz MP3 resolves with real bytes", `${jazzHead.status}`);
} catch (error) {
  check(false, "local MP3 assets are reachable", String(error));
}

/* ------------------------------------------------------------------ */
/* M8 — console and route leave                                       */
/* ------------------------------------------------------------------ */
console.log("M8 — console and route leave");
await navigate(`${origin}/practice`);
await waitFor("document.readyState === 'complete'", "practice after route leave");
await sleep(1800);

if (problems.length) {
  console.error(`\nsmoke-music: ${problems.length} problem(s)`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
} else {
  console.log("\nsmoke-music: PASS — 43 real MP3s, opt-in playback, honest provenance, no console errors or warnings");
  process.exit(0);
}
