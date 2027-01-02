"use client";

import { useEffect, useRef, useState } from "react";
import type { Story } from "@/lib/story-engine/types";
import StoryPlayer from "./StoryPlayer";

type Props = {
  storyId: string;
  nodeId?: string;
  onComplete?: (score: number, log: string) => void;
};

/** Feed-native story slide: one choice from an animated story, in place. */
export default function StorySlide({ storyId, nodeId, onComplete }: Props) {
  const [story, setStory] = useState<Story | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<"idle" | "correct" | "wrong" | "done">("idle");
  const attempts = useRef(0);

  useEffect(() => {
    const ctrl = new AbortController();
    let dead = false;
    setStory(null);
    setError("");
    setStatus("idle");
    attempts.current = 0;
    fetch(`/api/stories/${encodeURIComponent(storyId)}`, { signal: ctrl.signal })
      .then(async (res) => {
        const data = (await res.json()) as { story?: Story; error?: string };
        if (!res.ok || !data.story) throw new Error(data.error ?? "This story could not be loaded.");
        if (!dead) setStory(data.story);
      })
      .catch((err) => {
        if (dead || ctrl.signal.aborted) return;
        setError(err instanceof Error ? err.message : "This story could not be loaded.");
      });
    return () => {
      dead = true;
      ctrl.abort();
    };
  }, [storyId]);

  if (error) {
    return (
      <div className="story-slide story-slide-error" role="alert">
        <p className="mono text-[10px] tracking-[0.14em]" style={{ color: "var(--zest-deep)" }}>
          ANIMATED STORY
        </p>
        <p className="text-[14px] mt-1.5">{error}</p>
      </div>
    );
  }

  if (!story) {
    return (
      <div className="story-slide story-slide-loading" role="status">
        <p className="mono text-[10px] tracking-[0.14em]" style={{ color: "var(--zest-deep)" }}>
          ANIMATED STORY
        </p>
        <p className="text-[14px] mt-1.5">Setting the stage…</p>
      </div>
    );
  }

  return (
    <div className="story-slide">
      <header className="story-slide-head">
        <span className="story-slide-subject">{story.subject}</span>
        <span className="mono text-[10px] tracking-[0.1em] muted">ANIMATED STORY</span>
      </header>
      <StoryPlayer
        story={story}
        mode="feed"
        nodeId={nodeId}
        onChoice={(correct) => {
          if (correct) {
            setStatus("correct");
          } else {
            attempts.current += 1;
            setStatus("wrong");
          }
        }}
        onNext={() => {
          setStatus("done");
          onComplete?.(attempts.current === 0 ? 100 : attempts.current === 1 ? 70 : 45, `story:${story.id}`);
        }}
      />
      <p className="story-slide-note" role="status">
        {story.topic}
        {status === "correct"
          ? " · correct — tap Continue to finish."
          : status === "wrong"
            ? " · read the feedback and try again."
            : status === "done"
              ? " · story complete."
              : ""}
      </p>
    </div>
  );
}
