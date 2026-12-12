"use client";

import { useEffect, useState } from "react";
import type { SimLab } from "@/lib/sim-labs";
import { sfx } from "@/lib/sfx";

/**
 * The per-board lab card. It is deliberately shared by seeded sims and local
 * labs so the challenges, the storage key and the completion chime cannot
 * drift apart. Progress is keyed by slug, which means a lab that is later
 * seeded keeps the student's ticks.
 */
export default function LabCard({ slug, lab }: { slug: string; lab: SimLab }) {
  const [done, setDone] = useState<number[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(`pg_sim_lab_${slug}`);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      if (Array.isArray(parsed)) {
        setDone(parsed.filter((n): n is number => typeof n === "number" && n >= 0 && n < lab.challenges.length));
      }
    } catch {
      /* private mode: the card still works, it just will not remember */
    }
  }, [slug, lab.challenges.length]);

  function toggleTask(index: number) {
    setDone((current) => {
      const next = current.includes(index)
        ? current.filter((n) => n !== index)
        : [...current, index];
      try { window.localStorage.setItem(`pg_sim_lab_${slug}`, JSON.stringify(next)); } catch { /* private mode */ }
      if (next.length === lab.challenges.length && current.length !== next.length) sfx("complete");
      else sfx("tick");
      return next;
    });
  }

  return (
    <div className="sim-lab">
      <div className="sim-lab-head">
        <span className="sim-lab-stamp">LAB CARD · FREE</span>
        <span className="mono text-[10.5px]" style={{ color: "var(--muted)" }}>
          {done.length}/{lab.challenges.length} seen
        </span>
      </div>
      <p className="sim-lab-brief">{lab.brief}</p>
      <ul className="sim-lab-list">
        {lab.challenges.map((challenge, index) => {
          const checked = done.includes(index);
          return (
            <li key={challenge}>
              <button
                type="button"
                className="sim-lab-task"
                data-done={checked ? "1" : "0"}
                aria-pressed={checked}
                onClick={() => toggleTask(index)}
              >
                <span className="sim-lab-box" aria-hidden="true">{checked ? "✓" : ""}</span>
                <span>{challenge}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="sim-lab-note">
        <span className="sim-lab-stamp">EXAM EYE</span>
        {lab.note}
      </p>
    </div>
  );
}
