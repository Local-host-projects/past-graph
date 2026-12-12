"use client";

import { useEffect, useState } from "react";
import type { FeatureVideo } from "@/lib/features";

type FeaturePayload = {
  flags?: Record<string, boolean>;
  videos?: FeatureVideo[];
};

let cache: Promise<FeaturePayload> | null = null;

export function loadFeatures(): Promise<FeaturePayload> {
  if (!cache) {
    cache = fetch("/api/features", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { flags: {}, videos: [] }))
      .then((data) => data as FeaturePayload)
      .catch(() => ({ flags: {}, videos: [] }));
  }
  return cache;
}

export function useFeatureFlags() {
  const [flags, setFlags] = useState<Record<string, boolean> | null>(null);
  useEffect(() => {
    let alive = true;
    void loadFeatures().then((payload) => {
      if (alive) setFlags(payload.flags ?? {});
    });
    return () => {
      alive = false;
    };
  }, []);
  return flags;
}

export function useFeatureVideos() {
  const [state, setState] = useState<{ videos: FeatureVideo[]; loaded: boolean }>({
    videos: [],
    loaded: false,
  });
  useEffect(() => {
    let alive = true;
    void loadFeatures().then((payload) => {
      if (alive) setState({ videos: payload.videos ?? [], loaded: true });
    });
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
