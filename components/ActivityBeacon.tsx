"use client";

import { useEffect, useRef } from "react";
import { recordActivity, type ActivityType } from "@/lib/backlog";

/**
 * One mounted surface inside a lesson. Records the open and the visible time
 * when it unmounts or the page is hidden. Nothing runs for signed-out
 * visitors: the endpoint answers anon and the UI never waits on it.
 */
export default function ActivityBeacon({
  type,
  refId,
  subject,
  topic,
  active = true,
}: {
  type: ActivityType;
  refId: string;
  subject?: string;
  topic?: string;
  active?: boolean;
}) {
  const opened = useRef(false);

  useEffect(() => {
    if (!active || !refId) return;
    if (!opened.current) {
      opened.current = true;
      recordActivity({ type, ref: refId, subject, topic, outcome: "opened" });
    }

    let seconds = 0;
    let last = Date.now();
    let running = document.visibilityState === "visible";

    const tick = () => {
      const now = Date.now();
      if (running) seconds += (now - last) / 1000;
      last = now;
    };
    const onVisibility = () => {
      tick();
      running = document.visibilityState === "visible";
    };
    const flush = () => {
      tick();
      if (seconds >= 5) {
        recordActivity({
          type,
          ref: refId,
          subject,
          topic,
          outcome: "completed",
          seconds: Math.round(seconds),
        });
      }
      seconds = 0;
    };

    const timer = window.setInterval(tick, 5000);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [active, type, refId, subject, topic]);

  return null;
}
