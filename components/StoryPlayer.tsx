"use client";

import { useEffect, useRef, useState } from "react";
import type { Story } from "@/lib/story-engine/types";

type StoryPlayerProps = {
  story: Story;
  /** "story" plays the full branching narrative; "feed" asks one choice node. */
  mode?: "story" | "feed";
  /** Feed mode: which choice node to ask. */
  nodeId?: string;
  onChoice?: (correct: boolean, nodeId: string, choiceIndex: number) => void;
  onFinish?: (result: { right: number; total: number }) => void;
  onNext?: () => void;
  className?: string;
  /** Changing this key restarts the player. */
  restartKey?: string | number;
};

/**
 * React wrapper around the bundled animated story engine. The engine is
 * imported lazily in the browser because it needs WebGL and a live canvas.
 */
export default function StoryPlayer({
  story,
  mode = "story",
  nodeId,
  onChoice,
  onFinish,
  onNext,
  className = "",
}: StoryPlayerProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onChoice, onFinish, onNext });
  callbacks.current = { onChoice, onFinish, onNext };
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let dead = false;
    let player: { destroy?: () => void } | null = null;
    setReady(false);
    setError("");
    (async () => {
      try {
        const mod = await import("@/lib/story-engine/player.js");
        if (dead || !hostRef.current) return;
        hostRef.current.replaceChildren();
        player = mod.createStoryPlayer(hostRef.current, story, {
          mode,
          nodeId,
          onChoice: (correct: boolean, id: string, index: number) =>
            callbacks.current.onChoice?.(correct, id, index),
          onFinish: (result: { right: number; total: number }) =>
            callbacks.current.onFinish?.(result),
          onNext: () => callbacks.current.onNext?.(),
        });
        setReady(true);
      } catch (err) {
        if (!dead) {
          setError(err instanceof Error ? err.message : "This story could not start.");
        }
      }
    })();
    return () => {
      dead = true;
      try {
        player?.destroy?.();
      } catch {
        /* the player was already gone */
      }
    };
  }, [story, mode, nodeId]);

  if (error) {
    return (
      <div className={`story-fallback card ${className}`} role="alert">
        <p className="mono text-[10.5px] tracking-[0.14em]" style={{ color: "var(--zest-deep)" }}>
          STORY · FALLBACK QUESTION
        </p>
        <p className="text-[15px] font-semibold mt-1.5">{story.title}</p>
        {Object.entries(story.nodes)
          .filter(([, node]) => node.choices)
          .slice(0, 1)
          .map(([id, node]) => (
            <div key={id} className="mt-3 text-[13.5px] leading-relaxed">
              <p>{node.ask ?? node.say}</p>
              <ul className="mt-2 grid gap-1.5">
                {(node.choices ?? []).map((choice) => (
                  <li key={choice.label} className={choice.correct ? "font-semibold" : "muted"}>
                    {choice.label} — {choice.why}
                  </li>
                ))}
              </ul>
            </div>
          ))}
      </div>
    );
  }

  return (
    <div className={`story-player ${className}`} data-ready={ready ? "1" : "0"}>
      <div ref={hostRef} className="story-host" />
      {!ready && (
        <p className="story-loading" role="status">
          Setting the stage for “{story.title}”…
        </p>
      )}
    </div>
  );
}
