"use client";

import Link from "next/link";

import { useCallback, useEffect, useRef, useState } from "react";
import { TRAIL_ITEMS } from "@/lib/step-feed-data";
import { ROLE_SCENARIOS } from "@/lib/roleplay-feed-scenarios";
import type { TrailItem } from "@/lib/step-feed";
import type { RoleScenario } from "@/lib/roleplay-feed";
import TrailSlide from "./TrailSlide";
import RoleplaySlide from "./RoleplaySlide";

type Entry =
  | { kind: "trail"; id: string; title: string; kicker: string; item: TrailItem }
  | { kind: "roleplay"; id: string; title: string; kicker: string; item: RoleScenario };

type Result = {
  score: number;
  log: string;
  title: string;
  kicker: string;
  kind: "trail" | "roleplay";
};

function trailEntry(id: string): Entry {
  const item = TRAIL_ITEMS.find((candidate) => candidate.id === id);
  if (!item) throw new Error(`Missing trail: ${id}`);
  return { kind: "trail", id: item.id, title: item.title, kicker: item.kicker, item };
}

function roleEntry(id: string): Entry {
  const item = ROLE_SCENARIOS.find((candidate) => candidate.id === id);
  if (!item) throw new Error(`Missing role-play scenario: ${id}`);
  return { kind: "roleplay", id: item.id, title: item.title, kicker: item.kicker, item };
}

/**
 * The feed order interleaves pure-trail multi-step items and branching
 * role-play worlds so each slide changes the kind of thinking required.
 * Every slide after the first is locked until the slide before it is
 * completed — no skipping, no scrolling ahead into an unfinished item.
 */
const FEED: Entry[] = [
  trailEntry("quad-complete-square"),
  roleEntry("bumper-harvest"),
  trailEntry("bill-to-law"),
  roleEntry("tax-incidence"),
  trailEntry("cash-account-posting"),
  trailEntry("essay-integrity"),
  roleEntry("veto-override"),
  trailEntry("ni-expenditure"),
  trailEntry("largest-of-three"),
];

function buildFullLog(results: Record<string, Result>, average: number, completed: number): string {
  const lines: string[] = [
    "Past Graph — Step feed path log",
    `Completed ${completed} of ${FEED.length} · average score ${average}/100`,
    "",
  ];
  FEED.forEach((entry, i) => {
    const result = results[entry.id];
    lines.push(`${i + 1}. ${entry.kicker} — ${entry.title}`);
    lines.push(`   ${result ? result.log : "not completed"}`);
  });
  return lines.join("\n");
}

function WrapSlide({
  results,
  average,
  completed,
  onRestart,
  onJump,
}: {
  results: Record<string, Result>;
  average: number;
  completed: number;
  onRestart: () => void;
  onJump: (index: number) => void;
}) {
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");
  const fullLog = buildFullLog(results, average, completed);
  const allDone = completed === FEED.length;

  async function copyLog() {
    try {
      await navigator.clipboard.writeText(fullLog);
      setCopied("copied");
    } catch {
      setCopied("failed");
    }
  }

  function downloadLog() {
    const blob = new Blob([fullLog], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "past-graph-step-feed-log.txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="steps-slide steps-wrap" aria-label="Step feed scorecard and path log">
      <div className="steps-slide-inner">
        <header className="steps-wrap-head">
          <p className="ts-kicker">
            STEP FEED <span className="ts-tag mono">SCORECARD &amp; PATH LOG</span>
          </p>
          <h2 className="steps-wrap-title">{allDone ? "Nine slides, one path log." : "Your path so far."}</h2>
          <p className="steps-wrap-lede">
            {allDone
              ? "You moved every artifact and lived through every world. Here is what you did — copy or download the log to keep it beside your notes."
              : `Complete all ${FEED.length} slides to finish the feed. You have finished ${completed}.`}
          </p>
        </header>

        <div className="steps-wrap-hero">
          <div className="steps-wrap-score">
            <span className="mono">AVERAGE SCORE</span>
            <strong data-low={average < 80 ? "1" : "0"}>
              {average}
              <em>/100</em>
            </strong>
          </div>
          <div className="steps-wrap-stat">
            <span className="mono">SLIDES COMPLETE</span>
            <strong>
              {completed}
              <em>/{FEED.length}</em>
            </strong>
          </div>
          <div className="steps-wrap-stat">
            <span className="mono">TRAILS · ROLE-PLAYS</span>
            <strong>
              6<em> · </em>3
            </strong>
          </div>
        </div>

        {!allDone && (
          <button type="button" className="btn btn-zest steps-wrap-resume" onClick={() => onJump(Math.min(completed, FEED.length - 1))}>
            Resume the feed →
          </button>
        )}

        <div className="steps-wrap-grid">
          {FEED.map((entry, i) => {
            const result = results[entry.id];
            return (
              <article key={entry.id} className="steps-wrap-card" data-done={result ? "1" : "0"}>
                <div className="steps-wrap-card-top">
                  <span className="ts-tag mono">{entry.kind === "roleplay" ? "ROLE-PLAY" : "TRAIL"}</span>
                  <span className="steps-wrap-card-score mono">
                    {result ? `${result.score}/100` : "not done"}
                  </span>
                </div>
                <p className="steps-wrap-card-kicker">{entry.kicker}</p>
                <h3>{entry.title}</h3>
                {result && <p className="steps-wrap-card-world">{result.log}</p>}
                <button type="button" className="steps-wrap-revisit" onClick={() => onJump(i)}>
                  {entry.kind === "roleplay" ? "Replay this world" : "Revisit this trail"} →
                </button>
              </article>
            );
          })}
        </div>

        <div className="steps-log-card">
          <div className="steps-log-head">
            <h3>Path log</h3>
            <div className="steps-log-actions">
              <button type="button" className="btn btn-secondary steps-log-btn" onClick={copyLog}>
                {copied === "copied" ? "Copied ✓" : "Copy log"}
              </button>
              <button type="button" className="btn btn-secondary steps-log-btn" onClick={downloadLog}>
                Download .txt
              </button>
            </div>
          </div>
          {copied === "failed" && (
            <p className="steps-log-fail" role="status">
              Clipboard is unavailable here — select the text below and copy it manually.
            </p>
          )}
          {copied === "copied" && (
            <p className="steps-log-ok" role="status">
              Path log copied to your clipboard.
            </p>
          )}
          <pre className="steps-log" tabIndex={0} aria-label="Path log text">
            {fullLog}
          </pre>
        </div>

        <div className="steps-wrap-actions">
          <button type="button" className="btn btn-leaf" onClick={onRestart}>
            ↺ Restart the feed
          </button>
          <Link className="btn btn-secondary" href="/practice">
            Practise past questions →
          </Link>
          <Link className="btn btn-secondary" href="/feed">
            Open the graph feed →
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function StepsFeedApp() {
  const [results, setResults] = useState<Record<string, Result>>({});
  const [unlocked, setUnlocked] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [runKey, setRunKey] = useState(0);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<Array<HTMLElement | null>>([]);
  const rafRef = useRef(0);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const scrollToSlide = useCallback((index: number) => {
    const scroller = scrollerRef.current;
    const target = slideRefs.current[index];
    if (!scroller || !target) return;
    const top = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
  }, []);

  function handleScroll() {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const top = scroller.getBoundingClientRect().top;
      let best = 0;
      let bestDist = Infinity;
      slideRefs.current.forEach((el, i) => {
        if (!el) return;
        const dist = Math.abs(el.getBoundingClientRect().top - top);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      });
      setActiveIndex((prev) => (prev === best ? prev : best));
    });
  }

  function handleComplete(entry: Entry, index: number, score: number, log: string) {
    setResults((prev) => {
      const existing = prev[entry.id];
      if (existing && existing.score >= score) return prev;
      return {
        ...prev,
        [entry.id]: { score, log, title: entry.title, kicker: entry.kicker, kind: entry.kind },
      };
    });
    setUnlocked((current) => Math.max(current, Math.min(FEED.length, index + 1)));
  }

  function restart() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    slideRefs.current = [];
    setResults({});
    setUnlocked(0);
    setActiveIndex(0);
    setRunKey((k) => k + 1);
  }

  const doneCount = FEED.filter((entry) => Boolean(results[entry.id])).length;
  const completedScores = FEED.map((entry) => results[entry.id]?.score).filter((s): s is number => typeof s === "number");
  const averageDone = completedScores.length
    ? Math.round(completedScores.reduce((sum, s) => sum + s, 0) / completedScores.length)
    : 0;
  const averageAll = Math.round(completedScores.reduce((sum, s) => sum + s, 0) / FEED.length);

  const visibleCount = Math.min(FEED.length, unlocked + 1);
  const visibleEntries = FEED.slice(0, visibleCount);
  const wrapUnlocked = unlocked >= FEED.length;

  const activeEntry = activeIndex < FEED.length ? FEED[activeIndex] : null;
  const activeResult = activeEntry ? results[activeEntry.id] : undefined;
  const nextEntry = activeIndex + 1 < FEED.length ? FEED[activeIndex + 1] : null;
  const hasNext = activeIndex < unlocked;
  const nextLabel =
    activeIndex + 1 >= FEED.length
      ? "See scorecard →"
      : `Next ${nextEntry?.kind === "roleplay" ? "role-play" : "trail"} →`;

  return (
    <div className="steps-page">
      <div className="steps-shell">
        <header className="steps-top">
          <div className="steps-top-lead">
            <Link href="/feed" className="steps-back" aria-label="Back to the graph feed">
              ← Feed
            </Link>
            <div className="steps-top-titles">
              <p className="steps-top-kicker mono">PAST GRAPH · STEP FEED</p>
              <h1 className="steps-top-title">One legal move at a time</h1>
            </div>
          </div>
          <div className="steps-top-meta">
            <ol className="steps-dots" aria-label="Feed progress">
              {FEED.map((entry, i) => {
                const done = Boolean(results[entry.id]);
                const reachable = i <= unlocked;
                const state = done ? "done" : reachable ? "open" : "locked";
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      className="steps-dot"
                      data-state={state}
                      data-current={i === activeIndex ? "1" : "0"}
                      disabled={!reachable}
                      onClick={() => scrollToSlide(i)}
                      aria-label={`Slide ${i + 1}: ${entry.title}${done ? " (complete)" : reachable ? " (unlocked)" : " (locked)"}`}
                      title={`${i + 1}. ${entry.title}`}
                    />
                  </li>
                );
              })}
              <li>
                <button
                  type="button"
                  className="steps-dot steps-dot-wrap"
                  data-state={wrapUnlocked ? "open" : "locked"}
                  data-current={activeIndex >= FEED.length ? "1" : "0"}
                  disabled={!wrapUnlocked}
                  onClick={() => scrollToSlide(FEED.length)}
                  aria-label={`Scorecard and path log${wrapUnlocked ? " (unlocked)" : " (locked)"}`}
                  title="Scorecard & path log"
                />
              </li>
            </ol>
            <span className="steps-count mono">
              {doneCount}/{FEED.length} done
            </span>
            {doneCount > 0 && <span className="steps-avg mono">avg {averageDone}</span>}
            <button type="button" className="steps-reset" onClick={restart}>
              Restart
            </button>
          </div>
        </header>

        <div
          className="steps-scroller"
          key={runKey}
          ref={scrollerRef}
          onScroll={handleScroll}
          tabIndex={0}
          aria-label="Step feed slides"
        >
          {visibleEntries.map((entry, index) => {
            const setRef = (el: HTMLElement | null) => {
              slideRefs.current[index] = el;
            };
            if (entry.kind === "trail") {
              return (
                <div key={entry.id} ref={setRef} className="steps-slide-wrap">
                  <TrailSlide
                    item={entry.item}
                    onComplete={(score, log) => handleComplete(entry, index, score, log)}
                  />
                </div>
              );
            }
            return (
              <div key={entry.id} ref={setRef} className="steps-slide-wrap">
                <RoleplaySlide
                  scenario={entry.item}
                  onComplete={(score, log) => handleComplete(entry, index, score, log)}
                />
              </div>
            );
          })}

          {wrapUnlocked && (
            <div
              className="steps-slide-wrap"
              ref={(el) => {
                slideRefs.current[FEED.length] = el;
              }}
            >
              <WrapSlide
                results={results}
                average={averageAll}
                completed={doneCount}
                onRestart={restart}
                onJump={scrollToSlide}
              />
            </div>
          )}
        </div>

        <footer className="steps-bar">
          {activeIndex >= FEED.length ? (
            <>
              <span className="steps-bar-note">
                {doneCount === FEED.length
                  ? `All ${FEED.length} slides complete · average ${averageAll}/100`
                  : "Scorecard & path log"}
              </span>
              <div className="steps-bar-actions">
                <button type="button" className="btn btn-secondary steps-prev" onClick={() => scrollToSlide(FEED.length - 1)}>
                  ↑ Last slide
                </button>
                <button type="button" className="btn btn-leaf steps-next" onClick={restart}>
                  ↺ Restart the feed
                </button>
              </div>
            </>
          ) : activeEntry && activeResult ? (
            <>
              <span className="steps-bar-note">
                {activeEntry.kind === "roleplay" ? "World complete" : "Trail complete"} · score {activeResult.score}/100 · next unlocked
              </span>
              <div className="steps-bar-actions">
                {activeIndex > 0 && (
                  <button type="button" className="btn btn-secondary steps-prev" onClick={() => scrollToSlide(activeIndex - 1)}>
                    ↑ Previous
                  </button>
                )}
                {hasNext && (
                  <button type="button" className="btn btn-zest steps-next" onClick={() => scrollToSlide(activeIndex + 1)}>
                    {nextLabel}
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <span className="steps-bar-note">
                <span className="steps-lock" aria-hidden="true">
                  ◆
                </span>
                Finish this {activeEntry?.kind === "roleplay" ? "world" : "trail"} to unlock the next slide
              </span>
              <div className="steps-bar-actions">
                {activeIndex > 0 && (
                  <button type="button" className="btn btn-secondary steps-prev" onClick={() => scrollToSlide(activeIndex - 1)}>
                    ↑ Previous
                  </button>
                )}
                <button type="button" className="btn btn-primary steps-next" disabled>
                  Next locked
                </button>
              </div>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
