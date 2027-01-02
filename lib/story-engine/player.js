// Browser player for Past Graph animated stories, adapted from the supplied
// engine's main.js. It draws the Three.js scene and 2D captions/cards onto a
// single canvas and owns its animation loop, so React can mount/unmount it.
import { createStage } from './core/stage.js';
import { PRE, narration, validate } from './core/story.js';
import * as lib from './library/index.js';

/**
 * Mount a story player into `host`.
 *
 * options.mode     "story" | "feed"
 * options.nodeId   feed mode: which choice node to ask (default: first one)
 * options.voice    optional pre-recorded narration timings (future voice layer)
 * options.onChoice (correct, nodeId, choiceIndex) => void
 * options.onFinish ({ right, total }) => void      story mode, on end slip
 * options.onNext   () => void                     feed mode, after a right answer
 */
export function createStoryPlayer(host, story, options = {}) {
  const errors = validate(story, lib, options.voice || {});
  if (errors.length) throw new Error(errors.join('\n'));

  const stage = createStage();
  const mode = options.mode === 'feed' ? 'feed' : 'story';
  const canvas = stage.canvas;
  canvas.className = 'story-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    `${story.title} — animated ${story.subject} story. Use the on-screen answer cards.`
  );
  host.appendChild(canvas);

  let raf = 0;
  let destroyed = false;
  let S = null;
  let hit = { rects: [] };
  let right = 0;
  let total = 0;
  let finished = false;

  const startStory = () => {
    finished = false;
    right = 0;
    total = 0;
    go(story.start, []);
  };

  function go(node, history, extra = {}) {
    S = {
      node,
      history,
      t0: performance.now(),
      narr: narration(story, node, options.voice || {}),
      off: [],
      picked: null,
      tapT: null,
      rewindAt: null,
      ...extra,
    };
  }

  // Feed mode: replay the right path up to the requested choice node.
  function startFeed() {
    let target = options.nodeId;
    if (!target || !story.nodes[target]) {
      target = Object.keys(story.nodes).find((k) => story.nodes[k].choices) || story.start;
    }
    const h = [];
    let c = story.start;
    const seen = new Set();
    while (c !== target && !seen.has(c)) {
      seen.add(c);
      h.push(c);
      const n = story.nodes[c];
      if (!n) break;
      c = n.choices ? n.choices.find((x) => x.correct).goto : n.next;
    }
    S = {
      node: target,
      history: h,
      t0: performance.now(),
      narr: { words: [], dur: 0 },
      off: [],
      picked: null,
      tapT: null,
      rewindAt: null,
    };
  }

  const elapsed = () => (performance.now() - S.t0) / 1000;
  const narrationFor = (node) => narration(story, node, options.voice || {});

  function loop() {
    if (destroyed || !S) return;
    const n = story.nodes[S.node];
    if (!n) return;
    let t = elapsed();
    const v = {
      story,
      history: S.history,
      node: S.node,
      t,
      narr: S.narr,
      timing: narrationFor(S.node),
      clock: performance.now() / 1000,
    };

    if (mode === 'feed') {
      const items = n.choices.map((c) => c.label);
      v.title = story.title;
      v.t = 30;
      const picked = S.picked;
      const correct = picked == null ? null : Boolean(n.choices[picked].correct);
      v.cards = {
        items,
        inT: 0,
        tap: picked ?? undefined,
        tapT: 0,
        resT: 0,
        live: true,
        lift: 130,
        off: [],
        result: picked == null ? null : correct ? 'ok' : 'no',
      };
      v.note = picked == null ? n.ask : n.choices[picked].why;
      v.button = picked == null ? null : correct ? 'Continue' : 'Try again';
    } else if (n.choices) {
      const ready = PRE + S.narr.dur;
      if (t >= ready - 0.3) {
        v.cards = {
          items: n.choices.map((c) => c.label),
          inT: ready - 0.3,
          tap: S.picked ?? undefined,
          tapT: S.tapT,
          off: S.off,
          live: true,
        };
      }
      if (S.picked != null && t > S.tapT + 0.7) {
        const c = n.choices[S.picked];
        go(c.goto, [...S.history, S.node], {
          from: S.node,
          pick: S.picked,
          off: S.off,
        });
        raf = requestAnimationFrame(loop);
        return;
      }
    } else {
      const done = t > PRE + S.narr.dur + 0.5;
      if (S.from) {
        const c = story.nodes[S.from].choices;
        v.cards = {
          items: c.map((x) => x.label),
          inT: -9,
          tap: S.pick,
          tapT: -9,
          off: S.off,
          result: c[S.pick].correct ? 'ok' : 'no',
          resT: PRE + S.narr.dur * 0.55,
          live: true,
        };
      }
      if (n.rewind) {
        if (S.rewindAt != null) {
          const p = (t - S.rewindAt) / 1.1;
          if (p >= 1) {
            const ask = S.from;
            const back = S.history.slice(0, S.history.lastIndexOf(ask));
            go(ask, back, {
              off: [...S.off, S.pick],
              narr: { words: [], dur: 0 },
            });
            raf = requestAnimationFrame(loop);
            return;
          }
          v.t = S.rewindAt * (1 - p * 0.85);
          v.rewind = p;
        } else if (done) {
          v.cards = undefined;
          v.note = story.nodes[S.from].choices[S.pick].why;
          v.button = '↺ Rewind and try again';
        }
      } else if (n.end) {
        if (done) {
          v.endAt = PRE + S.narr.dur + 0.5;
          if (t > v.endAt + 1.2) {
            v.button = `Play again — ${right}/${total} first try`;
            if (!finished) {
              finished = true;
              options.onFinish?.({ right, total });
            }
          }
        }
      } else if (done) {
        go(n.next, [...S.history, S.node]);
        raf = requestAnimationFrame(loop);
        return;
      }
    }

    hit = stage.render(v);
    raf = requestAnimationFrame(loop);
  }

  function pointFromEvent(ev) {
    const r = canvas.getBoundingClientRect();
    const k = Math.min(r.width / 1080, r.height / 1920);
    return {
      x: (ev.clientX - r.left - (r.width - 1080 * k) / 2) / k,
      y: (ev.clientY - r.top - (r.height - 1920 * k) / 2) / k,
    };
  }

  function onPointerDown(ev) {
    if (!S) return;
    const { x, y } = pointFromEvent(ev);
    const inside = (b) => b && x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3];
    const n = story.nodes[S.node];
    const t = elapsed();

    if (inside(hit.button)) {
      if (mode === 'feed') {
        if (S.picked != null) {
          if (n.choices[S.picked].correct) {
            options.onNext?.();
          } else {
            S.picked = null;
            S.tapT = null;
          }
        }
        return;
      }
      if (n.rewind) S.rewindAt = t;
      else if (n.end) startStory();
      return;
    }

    const i = hit.rects.findIndex(inside);
    if (mode === 'feed') {
      if (i >= 0 && S.picked == null) {
        S.picked = i;
        options.onChoice?.(Boolean(n.choices[i].correct), S.node, i);
      }
      return;
    }
    if (n.choices && i >= 0 && S.picked == null && !S.off.includes(i)) {
      S.picked = i;
      S.tapT = t;
      if (!S.off.length) {
        total += 1;
        if (n.choices[i].correct) right += 1;
      }
      options.onChoice?.(Boolean(n.choices[i].correct), S.node, i);
      return;
    }
    // Tap during narration to skip it.
    if (t < PRE + S.narr.dur) S.t0 -= (PRE + S.narr.dur - t) * 1000;
  }

  canvas.addEventListener('pointerdown', onPointerDown);

  if (mode === 'feed') startFeed();
  else startStory();
  raf = requestAnimationFrame(loop);

  return {
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', onPointerDown);
      try {
        stage.R.dispose();
      } catch {
        /* already gone */
      }
      try {
        canvas.remove();
      } catch {
        /* already detached */
      }
    },
    restart() {
      if (mode === 'feed') startFeed();
      else startStory();
    },
  };
}
