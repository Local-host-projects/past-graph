"use client";

import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * Feed-native interactive slide wrapper.
 *
 * Every interactive slide (trail, role-play, live 3D reaction) must fit
 * completely inside one snap viewport: the prompt, options, captions and
 * outcome all visible, nothing hidden under the fold. CSS does the primary
 * compaction; this wrapper measures the real available height inside the
 * `.reel-section` (after the top chip and bottom rail/caption bands) and
 * scales the card down only when authored content still needs a little more
 * room. Nothing is clipped: the whole card stays visible and legible.
 */
export default function FeedStepCard({
  children,
  bare = false,
}: {
  children: ReactNode;
  /** No card chrome — wraps a self-contained slip (e.g. a QuestionView). */
  bare?: boolean;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ scale: number; height: number | null }>({ scale: 1, height: null });

  const measure = useCallback(() => {
    const frame = frameRef.current;
    const card = cardRef.current;
    if (!frame || !card) return;
    const section = frame.closest(".reel-section") as HTMLElement | null;
    if (!section) return;

    const cs = window.getComputedStyle(section);
    const padTop = parseFloat(cs.paddingTop) || 0;
    const padBottom = parseFloat(cs.paddingBottom) || 0;
    /* `.reel-body` carries 2px of padding on each side and no other chrome. */
    const available = Math.max(120, section.clientHeight - padTop - padBottom - 4);
    /* offsetHeight is the layout height and ignores any CSS transform. */
    const natural = card.offsetHeight;
    if (!natural || !Number.isFinite(natural)) return;

    const scale = natural > available ? Math.max(0.35, available / natural) : 1;
    const height = scale < 0.995 ? Math.ceil(natural * scale) : null;
    setFit((prev) => {
      if (Math.abs(prev.scale - scale) < 0.002 && prev.height === height) return prev;
      return { scale, height };
    });
  }, []);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const card = cardRef.current;
    if (!frame || !card) return;
    const section = frame.closest(".reel-section") as HTMLElement | null;

    let raf = 0;
    const schedule = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        measure();
      });
    };

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    if (ro) {
      if (section) ro.observe(section);
      ro.observe(card);
    }
    const mo =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(schedule)
        : null;
    /* Answers, wrong-move notes, closed <details> and 3D fallbacks all mutate
       the card's height without changing the section. */
    if (mo) mo.observe(card, { childList: true, subtree: true, attributes: true, attributeFilter: ["open", "class", "data-done"] });

    window.addEventListener("resize", schedule);
    window.addEventListener("orientationchange", schedule);
    schedule();
    /* Fonts arriving can add a line; re-measure once ready. */
    if (typeof document !== "undefined" && "fonts" in document) {
      void document.fonts.ready.then(schedule).catch(() => {});
    }

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      ro?.disconnect();
      mo?.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("orientationchange", schedule);
    };
  }, [measure]);

  const style =
    fit.height != null
      ? ({
          height: `${fit.height}px`,
          "--feed-fit-scale": String(fit.scale),
        } as CSSProperties)
      : undefined;

  return (
    <div className="feed-step-frame" ref={frameRef} style={style} data-scaled={fit.scale < 0.995 ? "1" : "0"}>
      <div
        className={`feed-step-card${bare ? " feed-step-card-bare" : ""}`}
        ref={cardRef}
        style={fit.scale < 0.995 ? { transform: `scale(${fit.scale})`, transformOrigin: "top center" } : undefined}
      >
        {children}
      </div>
    </div>
  );
}
