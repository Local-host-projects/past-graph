"use client";

import Link from "next/link";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import type { ComboRow } from "@/lib/types";
import { comboSubjectNames, comboToSlugs, subjectSlugFromName } from "@/lib/subjects";
import AdvisorChat from "./AdvisorChat";
import { sfx } from "@/lib/sfx";

export default function PathfinderApp() {
  const supabase = useMemo(() => createClient(), []);
  const [rows, setRows] = useState<ComboRow[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [savedCombo, setSavedCombo] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("jamb_combos").select("*").order("course");
      setRows((data as ComboRow[]) ?? []);
      setLoading(false);
    })();
  }, [supabase]);

  const needle = q.trim().toLowerCase();
  const matches = needle
    ? rows.filter((r) =>
        `${r.career} ${r.course} ${r.master_key} ${r.jamb_subjects.join(" ")} ${r.notes}`
          .toLowerCase()
          .includes(needle)
      )
    : rows.slice(0, 6);

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-10">
      <h1 className="display text-[34px] sm:text-[44px]">Pathfinder</h1>
      <p className="muted mt-1.5 text-[15px] max-w-[65ch]">
        Find the UTME subjects that actually open your course — plus the O&apos;level caveat and the mistake that
        voids results. The final authority is always the JAMB brochure; this is the map before you register.
      </p>

      <input
        autoFocus
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Medicine, Law, Engineering, Accounting, Computer Science…"
        className="mt-6 w-full rounded-2xl border border-[var(--hairline)] bg-white px-5 py-4 text-[17px] outline-none focus:border-[var(--accent)] transition-colors"
      />

      {loading ? (
        <p className="muted text-[14px] mt-8">Loading combinations…</p>
      ) : (
        <div className="mt-7 grid gap-4">
          {matches.map((r) => {
            const combo = comboToSlugs(r.jamb_subjects);
            const mockNames = comboSubjectNames(combo.mock);
            return (
              <div key={r.id} className="card p-5 sm:p-6 rise">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h2 className="text-[19px] font-semibold tracking-tight">{r.course}</h2>
                  <span className="chip">{r.career}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="chip" style={{ background: "var(--ink)", color: "#fff" }}>English (compulsory)</span>
                  {r.jamb_subjects.map((s) => {
                    const known = Boolean(subjectSlugFromName(s));
                    return (
                      <span
                        key={s}
                        className="chip"
                        title={known ? "Mapped to a subject in the hall" : "Not yet in the hall"}
                        style={
                          known
                            ? { background: "rgba(0,113,227,0.1)", color: "var(--accent)" }
                            : { background: "#fdecec", color: "#7a1f1f", borderColor: "#a33" }
                        }
                      >
                        {s}
                        {!known && " · not yet in the hall"}
                      </span>
                    );
                  })}
                </div>
                <p className="mt-3 text-[14px] leading-relaxed"><strong className="font-semibold">Master key:</strong> {r.master_key}</p>
                <p className="mt-1 text-[14px] leading-relaxed muted"><strong className="font-semibold text-[var(--ink)]">O&apos;level:</strong> {r.olevel_note}</p>
                {r.notes && <p className="mt-2 text-[13px] muted leading-relaxed">{r.notes}</p>}
                {combo.unmapped.length > 0 && (
                  <p className="mt-2 text-[12.5px] leading-relaxed" style={{ color: "#7a1f1f" }} role="status">
                    <strong>Not yet in the hall:</strong> {combo.unmapped.join(", ")}. The mock will use only the
                    subjects Past Graph can open; nothing is silently dropped from this card.
                  </p>
                )}
                <p className="mt-2 text-[11.5px] muted leading-relaxed">
                  {r.source_url ? (
                    <>
                      Source:{" "}
                      <a href={r.source_url} target="_blank" rel="noreferrer" className="underline">
                        {r.source_year ?? "JAMB brochure"}
                      </a>
                      {r.checked_at ? ` · checked ${r.checked_at}` : ""}
                    </>
                  ) : (
                    <>Source not recorded in this database yet. Verify these subjects against the current JAMB brochure before registering.</>
                  )}
                </p>
                <div className="mt-4 flex items-center gap-2.5 flex-wrap">
                  <button
                    className={`btn !py-2 !px-4 !text-[13px] ${savedCombo === r.id ? "btn-leaf" : "btn-secondary"}`}
                    disabled={combo.mock.length < 2}
                    onClick={() => {
                      try { window.localStorage.setItem("pg_combo", JSON.stringify(combo.mock)); } catch { /* private mode */ }
                      setSavedCombo(r.id);
                      sfx("tick");
                    }}
                  >
                    {savedCombo === r.id ? "Mock combo set ✓" : "Use this combo in Mock"}
                  </button>
                  <Link href="/practice?mode=mock" className="text-[12.5px] muted hover:underline">open Year mock →</Link>
                </div>
                <p className="text-[12.5px] muted mt-1.5">
                  Mock opens with <strong className="text-[var(--ink)]">{mockNames.join(" + ") || "no mapped subject"}</strong>
                  {combo.all.length > 4
                    ? ` — the combination lists ${combo.all.length} mapped subjects; the hall opens four.`
                    : " — English first, four subjects max, scored over 400."}
                </p>
                {combo.mock.length < 2 && (
                  <p className="text-[12.5px] mt-1.5" style={{ color: "#7a1f1f" }} role="status">
                    This combination does not map to two subjects yet, so there is no mock to save. Add its names to
                    the subject registry before relying on it.
                  </p>
                )}
                {savedCombo === r.id && (
                  <p className="text-[12.5px] muted mt-1.5">
                    Saved. Year mock will use {mockNames.join(" + ") || "no mapped subject"}.
                  </p>
                )}
              </div>
            );
          })}
          {!matches.length && (
            <p className="muted text-[14px]">No combination found for “{q}”. Try a broader course name like “science”, “law” or “engineering”.</p>
          )}
        </div>
      )}

      <AdvisorChat />
    </div>
  );
}
