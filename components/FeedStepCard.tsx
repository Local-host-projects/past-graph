"use client";

import type { ReactNode } from "react";

/**
 * Feed-native interactive slide wrapper.
 *
 * The card keeps its authored, readable size on every screen. When a card is
 * taller than one snap viewport it scrolls naturally inside `.reel-body` —
 * it is never scaled down to fit extra content. Shrinking text to 7–11px on
 * phones was harder to read than scrolling a few pixels.
 */
export default function FeedStepCard({
  children,
  bare = false,
}: {
  children: ReactNode;
  /** No card chrome — wraps a self-contained slip (e.g. a QuestionView). */
  bare?: boolean;
}) {
  return (
    <div className="feed-step-frame" data-scaled="0">
      <div className={`feed-step-card${bare ? " feed-step-card-bare" : ""}`}>{children}</div>
    </div>
  );
}
