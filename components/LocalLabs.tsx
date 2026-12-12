"use client";

import { lazy, Suspense } from "react";
import type { LocalLab } from "@/lib/local-labs";
import LabCard from "./LabCard";
import LabBoundary from "./LabBoundary";

const MODELS = {
  pythagoras: lazy(() => import("./sims/PythagorasSim")),
  log: lazy(() => import("./sims/LogSim")),
  revolution: lazy(() => import("./sims/RevolutionSim")),
  titration: lazy(() => import("./sims/TitrationSim")),
  contour: lazy(() => import("./sims/ContourSim")),
  "bill-to-law": lazy(() => import("./sims/BillToLawSim")),
  "committee-room": lazy(() => import("./sims/CommitteeRoomSim")),
  "policy-room": lazy(() => import("./sims/PolicyRoomSim")),
  ledger: lazy(() => import("./sims/LedgerSim")),
} as const;

export default function LocalLabs({
  labs,
  title,
  note,
}: {
  labs: LocalLab[];
  title: string;
  note?: string;
}) {
  if (!labs.length) return null;

  return (
    <section className="mt-8">
      <div className="flex items-baseline gap-3 flex-wrap">
        <h2 className="display text-[22px]">{title}</h2>
        <span className="chip !py-1 !px-3 text-[11.5px]">
          {labs.length} {labs.length === 1 ? "board" : "boards"}
        </span>
        <span className="chip chip-leaf !py-1 !px-3 text-[11.5px]">Free</span>
      </div>
      {note && <p className="muted mt-1.5 text-[13px] max-w-[68ch]">{note}</p>}
      <div className="mt-4 grid md:grid-cols-2 gap-5">
        {labs.map((lab) => {
          const Model = MODELS[lab.kind];
          return (
            <div key={lab.slug} id={lab.slug} data-lab-card={lab.slug} className="relative scroll-mt-24">
              <article className="card p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="text-[15px] font-semibold tracking-tight">{lab.title}</h3>
                  <span className="chip !py-1 !px-2.5 text-[10.5px] whitespace-nowrap">local build</span>
                </div>
                <p className="text-[12.5px] muted leading-relaxed">{lab.blurb}</p>
                <div className="mt-3">
                  <Suspense
                    fallback={<div className="rounded-xl" style={{ height: 300, background: "var(--bg-2)" }} aria-label="Loading model" />}
                  >
                    <LabBoundary name={lab.title}>
                      <Model />
                    </LabBoundary>
                  </Suspense>
                </div>
                <p className="text-[12.5px] muted mt-3 leading-relaxed">{lab.hint}</p>
                <LabCard slug={lab.slug} lab={lab.lab} />
                <p className="mono text-[10.5px] mt-2" style={{ color: "var(--muted)" }}>
                  {lab.subject} · {lab.topic}
                </p>
              </article>
            </div>
          );
        })}
      </div>
    </section>
  );
}
