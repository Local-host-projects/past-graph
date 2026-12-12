"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import type { Sim } from "@/lib/types";
import SimView from "./Sim";
import LocalLabs from "./LocalLabs";
import { isPremiumSim } from "@/lib/premium-content";
import { localLabsFor } from "@/lib/local-labs";

export default function SimsLab() {
  const supabase = useMemo(() => createClient(), []);
  const [sims, setSims] = useState<Sim[]>([]);
  const [loading, setLoading] = useState(true);
  const [premium, setPremium] = useState(false);

  useEffect(() => {
    (async () => {
      const [{ data }, me] = await Promise.all([
        supabase.from("sims").select("*").order("title"),
        fetch("/api/me").then((r) => r.json()).catch(() => ({ premium: false })),
      ]);
      setSims((data as Sim[]) ?? []);
      setPremium(Boolean((me as { premium?: boolean }).premium));
      setLoading(false);
    })();
  }, [supabase]);

  /* `/sims#slug` from a connection preview: land on that board. */
  useEffect(() => {
    if (loading) return;
    const slug = window.location.hash.replace(/^#/, "");
    if (!slug) return;
    const el = document.getElementById(slug);
    if (!el) return;
    const t = window.setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "center" }), 140);
    return () => window.clearTimeout(t);
  }, [loading]);

  const free = useMemo(() => sims.filter((s) => !isPremiumSim(s.slug)), [sims]);
  const paid = useMemo(() => sims.filter((s) => isPremiumSim(s.slug)), [sims]);

  function shelf(list: Sim[], title: string, locked: boolean) {
    if (!list.length) return null;
    return (
      <section className="mt-8">
        <div className="flex items-baseline gap-3 flex-wrap">
          <h2 className="display text-[22px]">{title}</h2>
          <span className="chip !py-1 !px-3 text-[11.5px]">{list.length} {list.length === 1 ? "model" : "models"}</span>
          {locked && <span className="chip chip-leaf !py-1 !px-3 text-[11.5px]">🔓 Included with Premium</span>}
        </div>
        <div className="mt-4 grid md:grid-cols-2 gap-5">
          {list.map((s) => (
            <div key={s.slug} id={s.slug} className="relative scroll-mt-24">
              <SimView sim={s} locked={locked} topicSlug={s.topic_slug} />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8">
      <h1 className="display text-[34px] sm:text-[44px]">Sims lab</h1>
      <p className="muted mt-1.5 text-[15px] max-w-[65ch]">
        Grab them. Every model here answers to your hand — aim the cannon, stretch the wave, drag the resistor.
        These same boards open beside questions and timestamped videos.
      </p>
      {loading ? (
        <p className="muted text-[14px] mt-10">Loading…</p>
      ) : (
        <>
          {shelf(free, "Free — start here", false)}
          <LocalLabs
            title="Visual maths — new boards"
            note="These boards are built in code while the sims table's kind check is widened. They are free, direct-manipulation and already carry their lab cards."
            labs={localLabsFor("maths")}
          />
          {shelf(paid, "Premium — advanced models", !premium)}
          <LocalLabs
            title="More local labs"
            note="Science, government, economics and accounting boards from the same lab. Same rule: grab the object, not a play button."
            labs={[...localLabsFor("science"), ...localLabsFor("civic")]}
          />
        </>
      )}
    </div>
  );
}
