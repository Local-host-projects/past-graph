"use client";

/**
 * One celebration, used for earned moments only: finishing a construction,
 * closing a ledger, passing a bill. It draws a short paper-and-ink confetti
 * burst on a throwaway canvas, then removes itself. No dependency, no sound
 * (callers own the audio), and nothing at all when the reader prefers reduced
 * motion.
 */

type CelebrateOptions = {
  /** number of pieces; keep it modest for a study surface */
  count?: number;
  /** optional burst centre in viewport pixels */
  origin?: { x: number; y: number };
  /** quieter palette for small wins */
  quiet?: boolean;
};

type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  spin: number;
  flutter: number;
  life: number;
  color: string;
  round: boolean;
};

const GOLD = ["#C8F55B", "#E9C46A", "#F5F0E4", "#9FBD54", "#D9A441"];
const QUIET = ["#F5F0E4", "#D8D2C4", "#B9C6A8", "#C8F55B"];

let activeCanvas: HTMLCanvasElement | null = null;
let activeFrame = 0;

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function celebrate(options: CelebrateOptions = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (prefersReducedMotion()) return;

  /* one burst at a time: a second win replaces the first cleanly */
  if (activeCanvas) {
    cancelAnimationFrame(activeFrame);
    activeCanvas.remove();
    activeCanvas = null;
  }

  const count = Math.max(12, Math.min(140, options.count ?? 72));
  const colors = options.quiet ? QUIET : GOLD;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const width = window.innerWidth;
  const height = window.innerHeight;

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = [
    "position:fixed",
    "inset:0",
    "width:100%",
    "height:100%",
    "pointer-events:none",
    "z-index:9999",
  ].join(";");
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  document.body.appendChild(canvas);
  activeCanvas = canvas;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    activeCanvas = null;
    return;
  }
  ctx.scale(dpr, dpr);

  const origin = options.origin ?? { x: width / 2, y: height * 0.42 };
  const pieces: Piece[] = [];

  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.15;
    const speed = 5.2 + Math.random() * 8.4;
    const size = 4 + Math.random() * 7;
    pieces.push({
      x: origin.x + (Math.random() - 0.5) * 54,
      y: origin.y + (Math.random() - 0.5) * 22,
      vx: Math.cos(angle) * speed * (0.7 + Math.random() * 0.8),
      vy: Math.sin(angle) * speed,
      w: size,
      h: size * (0.45 + Math.random() * 0.9),
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.34,
      flutter: Math.random() * Math.PI * 2,
      life: 0,
      color: colors[i % colors.length],
      round: Math.random() > 0.72,
    });
  }

  const gravity = 0.26;
  const drag = 0.988;

  function frame() {
    if (!activeCanvas || !ctx) return;
    ctx.clearRect(0, 0, width, height);
    let alive = 0;

    for (const p of pieces) {
      p.life += 1;
      p.vy += gravity;
      p.vx *= drag;
      p.vy *= drag;
      p.x += p.vx + Math.sin(p.flutter + p.life * 0.09) * 0.55;
      p.y += p.vy;
      p.rot += p.spin;
      p.flutter += 0.1;

      /* settle out below the fold or after ~2.6 s */
      if (p.life > 156 || p.y > height + 30) continue;
      alive += 1;

      const alpha = p.life > 118 ? Math.max(0, 1 - (p.life - 118) / 38) : 1;
      ctx.save();
      ctx.globalAlpha = alpha * 0.95;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.w * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else {
        /* a paper strip catches the light on one edge */
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.globalAlpha = alpha * 0.28;
        ctx.fillStyle = "#201a11";
        ctx.fillRect(-p.w / 2, p.h / 2 - 1.4, p.w, 1.4);
      }
      ctx.restore();
    }

    if (alive > 0) {
      activeFrame = requestAnimationFrame(frame);
    } else {
      canvas.remove();
      activeCanvas = null;
    }
  }

  activeFrame = requestAnimationFrame(frame);
}
