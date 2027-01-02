"use client";

import { useEffect, useState } from "react";
import type { Story } from "@/lib/story-engine/types";
import StoryPlayer from "./StoryPlayer";

type Props = {
  storyId: string;
};

/** Full branching story player, loaded by id from /api/stories/[id]. */
export default function StoryRunner({ storyId }: Props) {
  const [story, setStory] = useState<Story | null>(null);
  const [error, setError] = useState("");
  const [score, setScore] = useState<{ right: number; total: number } | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    let dead = false;
    setStory(null);
    setError("");
    setScore(null);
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
      <div className="slip p-6 pl-8" role="alert">
        <p className="mono text-[11px] tracking-[0.14em]" style={{ color: "var(--zest-deep)" }}>
          STORY DID NOT OPEN
        </p>
        <p className="text-[15px] mt-1.5">{error}</p>
      </div>
    );
  }

  if (!story) {
    return (
      <div className="story-player story-player-loading" role="status">
        <p className="story-loading">Setting the stage…</p>
      </div>
    );
  }

  return (
    <div className="story-runner">
      <StoryPlayer
        story={story}
        mode="story"
        className="story-player-full"
        onFinish={(result) => setScore(result)}
      />
      <p className="story-runner-note" role="status">
        {score
          ? `Story complete — ${score.right}/${score.total} right on the first try. Tap “Play again” to revisit.`
          : "Tap the stage to skip narration; choose an answer card to move the story."}
      </p>
    </div>
  );
}
