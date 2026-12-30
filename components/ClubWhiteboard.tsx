"use client";

import Link from "next/link";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ClubBoardStroke } from "@/lib/clubs";

/**
 * Shared club whiteboard. Points are stored normalised 0..1 so every screen
 * size sees the same sketch; strokes are persisted through /api/clubs/group
 * (`action: "board"`) in the existing events ledger.
 */

const COLORS = [
  { name: "Ink", value: "#201a11" },
  { name: "Zest", value: "#e14f10" },
  { name: "Blue", value: "#1658c7" },
  { name: "Green", value: "#1f7a3d" },
  { name: "Violet", value: "#6b3fa0" },
];

const WIDTHS = [
  { label: "Thin", value: 2 },
  { label: "Medium", value: 4 },
  { label: "Thick", value: 8 },
];

type Draft = { color: string; width: number; points: number[][] };
type Point = [number, number];

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

function drawStroke(ctx: CanvasRenderingContext2D, w: number, h: number, s: Draft) {
  if (!s.points.length) return;
  const lw = Math.max(1, s.width * (w / 760));
  ctx.strokeStyle = s.color;
  ctx.fillStyle = s.color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const first = s.points[0];
  if (s.points.length === 1) {
    ctx.beginPath();
    ctx.arc(first[0] * w, first[1] * h, lw / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(first[0] * w, first[1] * h);
  for (let i = 1; i < s.points.length; i++) {
    ctx.lineTo(s.points[i][0] * w, s.points[i][1] * h);
  }
  ctx.stroke();
}

function errLabel(code: string) {
  if (code === "rate_limited") return "Slow down a moment — the board is saving fast.";
  if (code === "unauthenticated") return "Sign in to draw on the board.";
  if (code === "bad_stroke") return "That stroke could not be read. Try a shorter one.";
  return "The board could not save that. Try again.";
}

export default function ClubWhiteboard({
  slug,
  strokes,
  signedIn,
  onStroke,
  onCleared,
}: {
  slug: string;
  strokes: ClubBoardStroke[];
  signedIn: boolean;
  onStroke: (stroke: ClubBoardStroke) => void;
  onCleared: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });
  const strokesRef = useRef(strokes);
  const draftRef = useRef<Draft | null>(null);
  const drawingRef = useRef<number | null>(null);
  const busyRef = useRef(false);
  const [color, setColor] = useState(COLORS[0].value);
  const [width, setWidth] = useState(WIDTHS[1].value);
  const [error, setError] = useState("");
  const [clearing, setClearing] = useState(false);
  const colorRef = useRef(color);
  const widthRef = useRef(width);
  colorRef.current = color;
  widthRef.current = width;

  const redraw = useCallback((extra?: ClubBoardStroke) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { w, h, dpr } = sizeRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx || !w || !h) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (const s of strokesRef.current) drawStroke(ctx, w, h, s);
    if (extra) drawStroke(ctx, w, h, extra);
    if (draftRef.current) drawStroke(ctx, w, h, draftRef.current);
  }, []);

  useEffect(() => {
    strokesRef.current = strokes;
    redraw();
  }, [strokes, redraw]);

  // Keep the backing store crisp on resize / rotation.
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(1, Math.round(rect.width));
      const cssH = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(2.5, Math.max(1, window.devicePixelRatio || 1));
      sizeRef.current = { w: cssW, h: cssH, dpr };
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      redraw();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [redraw]);

  function pointFrom(clientX: number, clientY: number, rect: DOMRect): Point {
    return [
      clamp01((clientX - rect.left) / rect.width),
      clamp01((clientY - rect.top) / rect.height),
    ];
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!signedIn) {
      setError("Sign in to draw on the shared board.");
      return;
    }
    if (busyRef.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    setError("");
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* older browsers */
    }
    drawingRef.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    const p = pointFrom(e.clientX, e.clientY, rect);
    draftRef.current = { color: colorRef.current, width: widthRef.current, points: [p] };
    redraw();
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (drawingRef.current !== e.pointerId || !draftRef.current) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const native = e.nativeEvent;
    const coalesced =
      typeof native.getCoalescedEvents === "function" ? native.getCoalescedEvents() : [];
    const events = coalesced.length ? coalesced : [native];
    const draft = draftRef.current;
    for (const ev of events) {
      if (draft.points.length >= 600) break;
      const [x, y] = pointFrom(ev.clientX, ev.clientY, rect);
      const last = draft.points[draft.points.length - 1];
      if (last && Math.hypot(x - last[0], y - last[1]) < 0.0012) continue;
      draft.points.push([x, y]);
    }
    redraw();
  }

  async function finishStroke(e: React.PointerEvent<HTMLCanvasElement>) {
    if (drawingRef.current !== e.pointerId) return;
    drawingRef.current = null;
    const draft = draftRef.current;
    if (!draft) return;
    if (draft.points.length === 1) {
      const [x, y] = draft.points[0];
      draft.points.push([clamp01(x + 0.001), clamp01(y + 0.001)]);
    }
    busyRef.current = true;
    try {
      const res = await fetch("/api/clubs/group", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "board",
          group: slug,
          stroke: { color: draft.color, width: draft.width, points: draft.points },
        }),
      });
      const out = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        stroke?: ClubBoardStroke;
        error?: string;
      };
      if (!res.ok || !out.ok || !out.stroke) {
        setError(errLabel(out.error ?? ""));
        draftRef.current = null;
        redraw();
        return;
      }
      draftRef.current = null;
      strokesRef.current = [...strokesRef.current, out.stroke];
      onStroke(out.stroke);
      redraw();
    } catch {
      setError(errLabel("upstream"));
      draftRef.current = null;
      redraw();
    } finally {
      busyRef.current = false;
    }
  }

  async function clearBoard() {
    if (!signedIn || clearing) return;
    const ok = window.confirm("Clear the whole whiteboard for everyone in this group?");
    if (!ok) return;
    setClearing(true);
    setError("");
    try {
      const res = await fetch("/api/clubs/group", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "board", group: slug, clear: true }),
      });
      const out = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !out.ok) {
        setError(errLabel(out.error ?? ""));
        return;
      }
      strokesRef.current = [];
      draftRef.current = null;
      onCleared();
      redraw();
    } catch {
      setError(errLabel("upstream"));
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="cg-board">
      <div className="cg-board-tools" role="toolbar" aria-label="Whiteboard tools">
        <div className="cg-board-group" role="group" aria-label="Pen colour">
          {COLORS.map((c) => (
            <button
              key={c.value}
              type="button"
              className={`cg-swatch${color === c.value ? " is-on" : ""}`}
              style={{ background: c.value }}
              aria-label={`Pen colour ${c.name}`}
              aria-pressed={color === c.value}
              title={c.name}
              onClick={() => setColor(c.value)}
            />
          ))}
        </div>
        <div className="cg-board-group" role="group" aria-label="Pen thickness">
          {WIDTHS.map((w) => (
            <button
              key={w.value}
              type="button"
              className={`cg-widthbtn${width === w.value ? " is-on" : ""}`}
              aria-pressed={width === w.value}
              onClick={() => setWidth(w.value)}
            >
              <span
                className="cg-widthdot"
                style={{ width: w.value + 4, height: w.value + 4 }}
                aria-hidden="true"
              />
              {w.label}
            </button>
          ))}
        </div>
        {signedIn && strokes.length > 0 ? (
          <button
            type="button"
            className="cg-minibtn cg-clear"
            onClick={() => void clearBoard()}
            disabled={clearing}
          >
            {clearing ? "Clearing…" : "Clear board"}
          </button>
        ) : null}
      </div>

      <div ref={wrapRef} className="cg-board-wrap">
        <canvas
          ref={canvasRef}
          className={`cg-canvas${signedIn ? "" : " is-locked"}`}
          aria-label="Shared whiteboard canvas. Draw with mouse, pen or touch."
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => void finishStroke(e)}
          onPointerCancel={(e) => void finishStroke(e)}
        />
        {!signedIn ? (
          <div className="cg-board-lock">
            <p>
              <strong>The board is read-only while signed out.</strong> Sign in to add a sketch to{" "}
              {strokes.length ? "the board." : "the empty board."}
            </p>
            <Link href="/login" className="cg-btn cg-btn-ink">
              Sign in to draw →
            </Link>
          </div>
        ) : null}
      </div>

      <p className="cg-fine">
        {signedIn
          ? "Draw with a mouse, pen or finger. Strokes save when you lift your pointer; everyone in the group sees them on the next refresh."
          : "Signed-out visitors can see every stroke. Sign in to add your own."}
      </p>
      {error ? (
        <p className="cg-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
