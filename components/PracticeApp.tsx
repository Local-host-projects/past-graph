"use client";

import Link from "next/link";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import type { Subject, Topic, Question } from "@/lib/types";
import { ALL_SUBJECTS, NEW_SUBJECTS, SUBJECT_NAME } from "@/lib/curriculum";
import { isLocked, isMultiStep, maxTries, triesLeft } from "@/lib/attempts";
import { anchorText, kindIcon, kindLabel, type Connection, type PreviewTarget } from "@/lib/connections";
import QuestionView from "./QuestionView";
import ContentPreview from "./ContentPreview";
import StoryRunner from "./StoryRunner";
import { STORY_INDEX } from "@/lib/story-index";
import { sfx, sfxInit, isMuted } from "@/lib/sfx";

type Access = "all" | "free" | "premium";
type Mode = "paper" | "mock" | "wander" | "stories";

const YEARS = Array.from({ length: 27 }, (_, i) => 2000 + i);
const FREE_FROM = 2021;
/** Every subject in the hall, English first; Pathfinder may save any four. */
const MOCK_ORDER = [
  "english",
  ...ALL_SUBJECTS.map((s) => s.slug).filter((slug) => slug !== "english"),
];

/* The catalogue lives in two places: the `subjects` table and
   lib/curriculum.ts. Merge them so a fresh environment still shows every
   subject the product has mapped, even before its rows or papers are seeded. */
const SUBJECT_ORDER = new Map(ALL_SUBJECTS.map((s, i) => [s.slug, i]));
function mergeSubjects(rows: Subject[]): Subject[] {
  const map = new Map(rows.map((s) => [s.slug, s]));
  for (const extra of NEW_SUBJECTS) {
    if (!map.has(extra.slug)) {
      const { slug, name, blurb, color } = extra;
      map.set(slug, { slug, name, blurb, color });
    }
  }
  return [...map.values()].sort(
    (a, b) => (SUBJECT_ORDER.get(a.slug) ?? 99) - (SUBJECT_ORDER.get(b.slug) ?? 99)
  );
}

export default function PracticeApp() {
  const supabase = useMemo(() => createClient(), []);
  const params = useSearchParams();
  const boot = useMemo(() => {
    const g = (k: string) => params.get(k);
    return {
      mode: (["paper", "mock", "wander", "stories"].includes(g("mode") ?? "") ? (g("mode") as Mode) : "paper"),
      subject: g("subject"),
      year: g("year") ? Number(g("year")) : null,
      topic: g("topic") ?? "all",
      enter: g("enter") === "1",
      qid: g("q"),
      story: g("story"),
      constructive: g("constructive") === "1",
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [mode, setMode] = useState<Mode>(boot.mode);
  const [subject, setSubject] = useState<string | null>(boot.subject);
  const [storyId, setStoryId] = useState<string | null>(boot.story);
  const [storySubject, setStorySubject] = useState<string | null>(boot.subject);
  const [year, setYear] = useState<number | null>(boot.year);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [topic, setTopic] = useState<string>(boot.topic);
  /* mockChosen default: whatever Pathfinder set as the student's combo (pg_combo),
  else the classic hall four. English leads; the hall allows four, never five. */
  const readCombo = (): string[] => {
    const fallback = ["english", "mathematics", "physics", "chemistry"];
    if (typeof window === "undefined") return fallback;
    try {
      const raw = JSON.parse(window.localStorage.getItem("pg_combo") ?? "[]");
      if (!Array.isArray(raw)) return fallback;
      const valid = MOCK_ORDER.filter((s) => raw.includes(s)); // MOCK_ORDER keeps English first
      return valid.length >= 2 ? valid.slice(0, 4) : fallback;
    } catch { return fallback; }
  };
  const [mockChosen, setMockChosen] = useState<string[]>(readCombo);
  /** What Pathfinder saved, before any subject is dropped for lack of a paper. */
  const [pathfinderCombo, setPathfinderCombo] = useState<string[]>([]);
  useEffect(() => {
    try {
      const raw = JSON.parse(window.localStorage.getItem("pg_combo") ?? "[]");
      if (Array.isArray(raw)) setPathfinderCombo(raw.filter((s): s is string => typeof s === "string"));
    } catch { /* private mode / malformed value */ }
  }, []);
  const [access, setAccess] = useState<Access>("all");
  const [buildersOnly, setBuildersOnly] = useState<boolean>(boot.constructive);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [emptyNote, setEmptyNote] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const reqSeq = useRef(0);

  const [reelsOpen, setReelsOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  /** every pick persists per question — go away, come back, it's still answered.
      `{qid: {letter, correct, tries, locked}}`; builders get two attempts,
      single-step questions lock on the first pick. */
  const [picks, setPicks] = useState<Record<string, { letter: string; correct: boolean; tries: number; locked: boolean }>>({});
  const [premium, setPremium] = useState(false);
  const [user, setUser] = useState<string | null>(null);
  const [hasPaper, setHasPaper] = useState<Record<string, boolean>>({});
  /** subject → sorted years that actually hold checked questions (from /api/practice?counts=1).
      Null/absent means "not known yet": rails fall back to showing every year. */
  const [yearsBySubject, setYearsBySubject] = useState<Record<string, number[]>>({});

  /* A Pathfinder combo can name a subject whose paper is still in authoring.
     Keep the saved choice honest: drop only the subjects that cannot open,
     and fall back to two sit-able subjects rather than an empty mock. */
  useEffect(() => {
    if (!Object.keys(hasPaper).length) return;
    setMockChosen((current) => {
      const usable = current.filter((slug) => hasPaper[slug] !== false);
      if (usable.length === current.length) return current;
      if (usable.length >= 2) return usable;
      const fallback = MOCK_ORDER.filter((slug) => hasPaper[slug] !== false).slice(0, 4);
      return fallback.length >= 2 ? fallback : current;
    });
  }, [hasPaper]);

  const [connections, setConnections] = useState<Connection[]>([]);
  const [preview, setPreview] = useState<PreviewTarget | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [hintBusy, setHintBusy] = useState(false);
  const [hintNote, setHintNote] = useState<string | null>(null);

  // constructive gate: "the answer only exists once you built the picture"
  const [constructed, setConstructed] = useState<Record<string, boolean>>({});
  const constructedRef = useRef<Record<string, boolean>>({});
  /* beat-my-path: wrong picks this session, per question — the bar a friend
     must duck under. counted in the open; shared only on the sender's word. */
  const wrongRef = useRef<Record<string, number>>({});
  const markConstructed = useCallback((id: string) => {
    if (constructedRef.current[id]) return;
    constructedRef.current[id] = true;
    setConstructed((m) => ({ ...m, [id]: true }));
  }, []);
  const unmarkConstructed = useCallback((id: string) => {
    delete constructedRef.current[id];
    setConstructed((m) => {
      if (!m[id]) return m;
      const next = { ...m };
      delete next[id];
      return next;
    });
    setPicks((m) => {
      if (!m[id]) return m;
      const next = { ...m };
      delete next[id];
      return next;
    });
  }, []);

  const reelRef = useRef<HTMLDivElement>(null);
  const enteredRef = useRef(false);

  /** server route with a hard timeout; throws instead of resolving to an empty paper */
  const apiJson = useCallback(async <T,>(url: string, ms = 35000): Promise<T> => {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
      const body = (await res.json().catch(() => ({}))) as T & { error?: string };
      if (!res.ok) throw new Error(body?.error || `Request failed (${res.status})`);
      return body as T;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") throw new Error("The paper bank timed out. Check your connection and try again.");
      throw err instanceof Error ? err : new Error("The paper bank is unreachable.");
    } finally {
      window.clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    sfxInit();
    (async () => {
      let merged: Subject[] = [];
      let counts: Record<string, number> | null = null;
      try {
        const data = await apiJson<{ counts: Record<string, number>; subjects: Subject[]; yearsBySubject?: Record<string, number[]> }>("/api/practice?counts=1");
        merged = mergeSubjects(Array.isArray(data.subjects) ? data.subjects : []);
        counts = data.counts ?? {};
        if (data.yearsBySubject && typeof data.yearsBySubject === "object") setYearsBySubject(data.yearsBySubject);
      } catch {
        /* fallback keeps the catalogue readable even if the API route is cold */
        const { data } = await supabase.from("subjects").select("*").order("name");
        merged = mergeSubjects((data as Subject[]) ?? []);
        const list = await Promise.all(
          merged.map(async (s) => {
            const { count } = await supabase.from("questions").select("id", { count: "exact", head: true }).eq("subject_slug", s.slug);
            return [s.slug, count ?? 0] as const;
          })
        );
        counts = Object.fromEntries(list);
      }
      setSubjects(merged);
      setHasPaper(Object.fromEntries(merged.map((s) => [s.slug, (counts?.[s.slug] ?? 0) > 0])));
      setLoading(false);
      /* who's asking — the session lives in httpOnly cookies the browser
         client can't see, so identity and premium state both ride /api/me */
      const me = await fetch("/api/me").then((r) => r.json()).catch(() => ({ signedIn: false, premium: false }));
      if ((me as { signedIn?: boolean }).signedIn) {
        setUser(String((me as { userId?: string }).userId ?? ""));
        setPremium(Boolean((me as { premium?: boolean }).premium));
      }
    })();
  }, [supabase, apiJson]);

  /* ---------------- loaders --------------------------------------- */

  const fetchPaper = useCallback(
    async (slug: string, y: number) => {
      const data = await apiJson<{ questions: Question[] }>(
        `/api/practice?subject=${encodeURIComponent(slug)}&year=${encodeURIComponent(String(y))}`
      );
      return ((data.questions as Question[]) ?? []).slice().sort((a, b) => a.qnum - b.qnum);
    },
    [apiJson]
  );

  /** answered before? the sheet remembers — through the server, which owns
      the session; no user-state guard here because the boot sequence starts
      the paper before /api/me resolves, and the server answers anon with {}. */
  const prefill = useCallback(
    async (rows: Question[]) => {
      if (!rows.length) return;
      try {
        const res = await fetch(`/api/attempt?ids=${rows.map((r) => r.id).join(",")}`);
        const { map } = (await res.json()) as {
          map: Record<string, { letter: string; correct: boolean; tries?: number }>;
        };
        if (map && Object.keys(map).length) {
          setPicks((prev) => {
            const next = { ...prev };
            for (const row of rows) {
              if (next[row.id]) continue; // local state is newer than the sheet
              const m = map[row.id];
              if (!m) continue;
              const tries = Math.max(1, m.tries ?? 1);
              next[row.id] = {
                letter: m.letter,
                correct: m.correct,
                tries,
                locked: isLocked(row, tries, m.correct),
              };
            }
            return next;
          });
        }
      } catch {
        /* offline / anon — the sheet stays local */
      }
    },
    []
  );

  /** subject → one year → the full paper, straight into the hall. */
  const startPaper = useCallback(
    async (slug: string, y: number, opts?: { open?: boolean; jumpId?: string | null }) => {
      const seq = ++reqSeq.current;
      setMode("paper");
      setSubject(slug);
      setYear(y);
      setIdx(0);
      setEmptyNote(null);
      setLoadError(null);
      setLoading(true);
      try {
        const rows = await fetchPaper(slug, y);
        if (seq !== reqSeq.current) return;
        setQuestions(rows);
        void prefill(rows);
        setLoading(false);
        if (!rows.length) {
          setEmptyNote(`No paper for ${slug} · ${y}. This subject may only live in the graph for now — try Surf inside Wander.`);
          return;
        }
        if (opts?.open) {
          setReelsOpen(true);
          const i = opts.jumpId ? rows.findIndex((r) => r.id === opts.jumpId) : -1;
          const start = i >= 0 ? i : 0;
          setIdx(start);
          requestAnimationFrame(() => scrollTo(start));
        }
      } catch (err) {
        if (seq !== reqSeq.current) return;
        setLoading(false);
        setReelsOpen(false);
        setLoadError(err instanceof Error ? err.message : "Could not open this paper. Try again.");
      }
    },
    [fetchPaper, prefill]
  );

  /** a full mock: one year, several subjects, exam-style blocks. */
  const startMock = useCallback(
    async (chosen: string[], y: number, opts?: { open?: boolean; jumpId?: string | null }) => {
      const seq = ++reqSeq.current;
      setMode("mock");
      setSubject(null);
      setYear(y);
      setIdx(0);
      setEmptyNote(null);
      setLoadError(null);
      setLoading(true);
      try {
        const data = await apiJson<{ questions: Question[] }>(
          `/api/practice?mock=1&year=${encodeURIComponent(String(y))}&subjects=${encodeURIComponent(chosen.join(","))}`
        );
        if (seq !== reqSeq.current) return;
        const rows = (data.questions as Question[]) ?? [];
        // exam-hall honesty: subject block by subject block, qnum ascending inside each.
        const session: Question[] = [];
        for (const slug of chosen) {
          session.push(...rows.filter((r) => r.subject_slug === slug).sort((a, b) => a.qnum - b.qnum));
        }
        setQuestions(session);
        void prefill(session);
        setLoading(false);
        if (!session.length) {
          setEmptyNote("No papers found for that mock yet — pick another year or subject.");
          return;
        }
        if (opts?.open) {
          setReelsOpen(true);
          const i = opts.jumpId ? session.findIndex((r) => r.id === opts.jumpId) : -1;
          const start = i >= 0 ? i : 0;
          setIdx(start);
          requestAnimationFrame(() => scrollTo(start));
        }
      } catch (err) {
        if (seq !== reqSeq.current) return;
        setLoading(false);
        setReelsOpen(false);
        setLoadError(err instanceof Error ? err.message : "Could not assemble this mock. Try again.");
      }
    },
    [apiJson, prefill]
  );

  /** wander by topic across years (or constructive builders only). */
  const pickSubject = useCallback(
    async (slug: string, preTopic?: string) => {
      const seq = ++reqSeq.current;
      setMode("wander");
      setSubject(slug);
      const t = preTopic ?? "all";
      setTopic(t);
      setIdx(0);
      setReelsOpen(false);
      setEmptyNote(null);
      setLoadError(null);
      setLoading(true);
      try {
        const data = await apiJson<{ topics: Topic[]; questions: Question[] }>(
          `/api/practice?wander=1&subject=${encodeURIComponent(slug)}`
        );
        if (seq !== reqSeq.current) return;
        setTopics(data.topics ?? []);
        const rows = data.questions ?? [];
        setQuestions(rows);
        void prefill(rows);
        setLoading(false);
      } catch (err) {
        if (seq !== reqSeq.current) return;
        setLoading(false);
        setLoadError(err instanceof Error ? err.message : "Could not load this subject. Try again.");
      }
    },
    [apiJson, prefill]
  );

  /* boot from deep links (the feed deep-links into an exact paper/question) */
  useEffect(() => {
    if (!boot.subject || enteredRef.current) return;
    if (boot.mode === "wander") {
      enteredRef.current = true;
      if (boot.constructive) setBuildersOnly(true);
      pickSubject(boot.subject, boot.topic).then(() => {
        if (boot.enter) {
          setReelsOpen(true);
          requestAnimationFrame(() => scrollTo(0));
        }
      });
    } else if (boot.year) {
      enteredRef.current = true;
      if (boot.mode === "mock") {
        startMock(readCombo(), boot.year, { open: boot.enter, jumpId: boot.qid });
      } else {
        startPaper(boot.subject, boot.year, { open: boot.enter, jumpId: boot.qid });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjects.length > 0]);

  /* ---------------- the wander stream ------------------------------ */

  const wanderStream = useMemo(() => {
    let list = questions;
    if (topic !== "all") list = list.filter((q) => q.topic_slug === topic);
    if (buildersOnly) list = list.filter((q) => q.kind === "multi" && (q.steps?.length ?? 0) > 1);
    if (access === "free") list = list.filter((q) => q.is_free);
    if (access === "premium") list = list.filter((q) => !q.is_free);
    return list;
  }, [questions, topic, buildersOnly, access]);

  /* ---------------- active session --------------------------------- */

  const session = useMemo(() => {
    if (mode === "wander") return wanderStream;
    return questions;
  }, [mode, wanderStream, questions]);

  const q = session[Math.min(idx, Math.max(session.length - 1, 0))];

  useEffect(() => {
    if (!q) return;
    setHint(null);
    setHintNote(null);
    let dead = false;
    (async () => {
      try {
        const res = await fetch(`/api/connections?kind=question&id=${encodeURIComponent(q.id)}`);
        const data = (await res.json()) as { connections?: Connection[] };
        if (!dead) setConnections(data.connections ?? []);
      } catch {
        if (!dead) setConnections([]);
      }
    })();
    return () => {
      dead = true;
    };
  }, [q?.id, q?.topic_slug]);

  async function askHint() {
    if (!q || hintBusy) return;
    setHintBusy(true);
    setHintNote(null);
    try {
      const res = await fetch("/api/ai/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question_id: q.id }),
      });
      const data = (await res.json()) as { hint?: string; error?: string };
      if (data.hint) setHint(data.hint);
      else if (data.error === "no_key") setHintNote("Hints wake up when the Gemini key is added.");
      else if (data.error === "unauthenticated") setHintNote("Sign in to use hints.");
      else if (data.error === "rate_limited") setHintNote("Take a breath — try another hint in a few minutes.");
      else setHintNote("No hint right now — try again.");
    } catch {
      setHintNote("No hint right now — try again.");
    } finally {
      setHintBusy(false);
    }
  }

  const onPick = useCallback(
    async (qq: Question, letter: string) => {
      if (!q || qq.id !== q.id) return;
      const prev = picks[qq.id];
      if (prev?.locked) return; // no retries once the question is spent
      if (prev && maxTries(qq) <= 1) return; // single-step: one sheet, one pick
      /* keyboard A–D can't commit a multi-slot blanks arrangement — the word bank owns that */
      if (qq.kind === "blanks" && qq.answer.includes(",") && !letter.includes(",")) {
        setHintNote("Fill every blank from the word bank, then lock in.");
        return;
      }
      const needsBuild = qq.kind === "multi" && (qq.steps?.length ?? 0) > 1;
      if (needsBuild && !constructedRef.current[qq.id]) {
        setHintNote("Build every step first — the choices appear when the construction is complete.");
        return;
      }
      const truth = qq.answer.trim().toUpperCase().replace(/\s/g, "");
      const correct = letter.trim().toUpperCase().replace(/\s/g, "") === truth;
      const tries = (prev?.tries ?? 0) + 1;
      const locked = isLocked(qq, tries, correct);
      if (!correct) wrongRef.current[qq.id] = (wrongRef.current[qq.id] ?? 0) + 1;
      setPicks((m) => ({ ...m, [qq.id]: { letter, correct, tries, locked } }));
      if (!correct && !locked) {
        const left = triesLeft(qq, tries);
        setHintNote(`Not quite — ${left} ${left === 1 ? "try" : "tries"} left. Read the construction again.`);
      } else {
        setHintNote(null);
      }
      sfx(correct ? "correct" : "wrong");
      /* the server owns the record: it re-computes `correct` from the
         question row, so the client never asserts its own mark */
      void fetch("/api/attempt", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question_id: qq.id, picked: letter }),
      }).catch(() => {});
    },
    [picks, q]
  );

  /* ---- beat my path: the WhatsApp challenge, zero DB ---------------- */
  function shareBeat(qq: Question) {
    const w = wrongRef.current[qq.id] ?? 0;
    const url = `${window.location.origin}/beat?q=${qq.id}&w=${w}`;
    const text =
      w === 0
        ? `I cleared this Past Graph path without a single wrong pick. Think you can match it? ${url}`
        : `I cleared this Past Graph path with ${w} wrong pick${w === 1 ? "" : "s"}. Think you can beat me? ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    sfx("tick");
  }

  /* ---- reels: the scroll-snap full-screen player ------------------- */

  useEffect(() => {
    const el = reelRef.current;
    if (!reelsOpen || !el || !session.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && e.intersectionRatio > 0.55) {
            const i = Number((e.target as HTMLElement).dataset.i);
            if (!Number.isNaN(i)) {
              setIdx((prev) => {
                if (prev !== i && !isMuted()) sfx("tick");
                return i;
              });
            }
          }
        }
      },
      { root: el, threshold: [0.55] }
    );
    el.querySelectorAll<HTMLElement>(".reel-section").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [reelsOpen, session.length, subject, topic, access, mode, year, buildersOnly]);

  const scrollTo = useCallback(
    (i: number) => {
      const el = reelRef.current?.querySelector<HTMLElement>(`[data-i="${i}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    []
  );

  const openReels = () => {
    if (!session.length) return;
    setReelsOpen(true);
    requestAnimationFrame(() => scrollTo(idx));
  };

  useEffect(() => {
    if (!reelsOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setReelsOpen(false); return; }
      const i = idx;
      if (e.key === "n" || e.key === "N" || e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        if (i < session.length - 1) setIdx(i + 1), scrollTo(i + 1), sfx("tick");
      } else if (e.key === "p" || e.key === "P" || e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        if (i > 0) setIdx(i - 1), scrollTo(i - 1), sfx("tick");
      } else if (["a", "b", "c", "d"].includes(e.key.toLowerCase()) && q) {
        onPick(q, e.key.toUpperCase());
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reelsOpen, idx, session.length, onPick, scrollTo, q]);

  const activeSubject = subjects.find((s) => s.slug === subject);
  const paperFree = Boolean(year && year >= FREE_FROM);
  const paperLocked = Boolean(year && !paperFree && !premium);
  const mockFree = Boolean(year && year >= FREE_FROM);
  const mockLocked = Boolean(year && !mockFree && !premium);

  const sessionLabel =
    mode === "mock"
      ? `MOCK ${year ?? ""} · ${mockChosen.length} SUBJECTS`
      : mode === "wander"
        ? (topic === "all" ? `${activeSubject?.name ?? ""} · ALL TOPICS` : topics.find((t) => t.slug === topic)?.name ?? topic)
        : `${year ?? ""} · ${activeSubject?.name ?? subject ?? ""} · PAPER`;

  /* mock anatomy: contiguous subject blocks, then the JAMB-style /400 score —
     each subject out of 100, the whole hall out of 400. */
  const mockBlocks = useMemo(() => {
    const blocks: { subject: string; start: number; count: number }[] = [];
    questions.forEach((qq, i) => {
      const last = blocks[blocks.length - 1];
      if (last && last.subject === qq.subject_slug) last.count += 1;
      else blocks.push({ subject: qq.subject_slug, start: i, count: 1 });
    });
    return blocks;
  }, [questions]);

  const mockScore = useMemo(() => {
    if (!mockBlocks.length) return null;
    let total = 0;
    const detail = mockBlocks.map((b) => {
      const slice = questions.slice(b.start, b.start + b.count);
      const answered = slice.filter((r) => picks[r.id]).length;
      const correct = slice.filter((r) => picks[r.id]?.correct).length;
      const pts = Math.round((correct / Math.max(1, b.count)) * 100);
      total += pts;
      return { subject: b.subject, answered, count: b.count, pts };
    });
    return { total, detail };
  }, [questions, picks, mockBlocks]);

  /* ---- entry screen ------------------------------------------------- */

  const tabChips = (
    <div className="flex flex-wrap gap-2">
      {([
        ["paper", "One paper", "subject → year → full paper"],
        ["mock", "Year mock", "one year, four subjects, like the hall"],
        ["wander", "Wander", "a topic deep-pool, builders included"],
        ["stories", "Stories", "animated choices across the syllabus"],
      ] as [Mode, string, string][]).map(([m, label, blurb]) => (
        <button
          key={m}
          onClick={() => { setMode(m); sfx("tick"); }}
          className={`btn !py-2 !px-4 !text-[14px] text-left ${mode === m ? "btn-primary" : "btn-secondary"}`}
        >
          <span className="block font-semibold">{label}</span>
          <span className="block mono text-[10.5px] opacity-75">{blurb}</span>
        </button>
      ))}
    </div>
  );

  const yearRail = (onYear: (y: number) => void, selected: number | null, extra?: (y: number) => string | null, available?: number[] | null) => {
    const list = available ? YEARS.filter((y) => available.includes(y)) : YEARS;
    if (!list.length) return null;
    return (
    <div className="flex flex-wrap gap-1.5 mt-6">
      {list.map((y) => {
        const free = y >= FREE_FROM;
        const tag = extra?.(y) ?? null;
        return (
          <button
            key={y}
            onClick={() => { setYear(y); setLoadError(null); setEmptyNote(null); onYear(y); }}
            className={`mono text-[12px] font-semibold px-3 py-1.5 rounded-full transition-transform hover:-translate-y-0.5 ${selected === y ? "shadow-sm" : ""}`}
            style={
              selected === y
                ? { background: "var(--ink)", color: "var(--paper)", border: "1.5px solid var(--ink)" }
                : y >= FREE_FROM
                  ? { background: "var(--leaf)", border: "1.5px solid var(--line)", color: "var(--ink)" }
                  : { border: "1.5px dashed var(--line)", color: "var(--ink)", background: "transparent" }
            }
            aria-pressed={selected === y}
          >
            {y}{tag ? ` · ${tag}` : ""}
          </button>
        );
      })}
    </div>
  );
  };

  /** years with papers for a subject (null = unknown yet → show all) */
  const paperYearsFor = (slug: string | null): number[] | null => {
    if (!slug) return null;
    const ys = yearsBySubject[slug];
    return Array.isArray(ys) ? ys : null;
  };
  const latestPaperYear = (slug: string | null): number | null => {
    const ys = paperYearsFor(slug);
    return ys && ys.length ? ys[ys.length - 1] : null;
  };
  /** mock rail: a year is offered only if at least one chosen subject has questions in it */
  const mockYears: number[] | null = (() => {
    if (!Object.keys(yearsBySubject).length) return null;
    if (!mockChosen.some((s) => yearsBySubject[s])) return null;
    return [...new Set(mockChosen.flatMap((s) => yearsBySubject[s] ?? []))].sort((a, b) => a - b);
  })();

  const subjectChips = (onPick: (slug: string) => void, activeSlug: string | null) => (
    <div className="flex flex-wrap gap-2">
      {subjects.map((s) => {
        const soon = hasPaper[s.slug] === false;
        return (
          <button
            key={s.slug}
            onClick={() => onPick(s.slug)}
            className={`btn !py-2 !px-4 !text-[14px] ${activeSlug === s.slug ? "btn-primary" : "btn-secondary"}`}
            aria-label={soon ? `${s.name} — papers coming soon` : s.name}
          >
            {s.name}
            {soon && (
              <span className="mono text-[9.5px] tracking-[0.1em] uppercase opacity-60 ml-1.5">
                soon
              </span>
            )}
          </button>
        );
      })}
      {!subjects.length && !loading && (
        <p className="muted text-[14px]">No subjects yet — run the seed SQL in your Supabase project (see supabase/seed.sql).</p>
      )}
    </div>
  );

  const storySubjects = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of STORY_INDEX) counts.set(s.subject_slug, (counts.get(s.subject_slug) ?? 0) + 1);
    return [...counts.entries()].map(([slug, count]) => ({
      slug,
      count,
      name:
        subjects.find((s) => s.slug === slug)?.name ??
        SUBJECT_NAME[slug] ??
        STORY_INDEX.find((s) => s.subject_slug === slug)?.subject ??
        slug,
    }));
  }, [subjects]);
  const visibleStories = storySubject
    ? STORY_INDEX.filter((s) => s.subject_slug === storySubject)
    : STORY_INDEX;
  const activeStory = storyId ? STORY_INDEX.find((s) => s.id === storyId) ?? null : null;

  const lockCard = (
    <div className="slip p-6 pl-8 text-left max-w-xl">
      <div className="barcode" style={{ maxWidth: 240 }} aria-hidden="true" />
      <p className="mono text-[11px] tracking-[0.14em] mt-3" style={{ color: "var(--muted)" }}>
        NO. {year}-000 — THE ARCHIVE
      </p>
      <p className="display text-[24px] mt-2">{year} is in the archive.</p>
      <p className="muted text-[14.5px] mt-1.5 leading-relaxed">
        Years 2000–2020 live behind Past Graph Premium — ₦1,500 for a three-month term,
        or ₦3,000 for the whole six-month UTME season. 2021–2026 stay free forever.
      </p>
      <div className="mt-5 flex gap-2 flex-wrap">
        <Link href="/pricing" className="btn btn-zest" onClick={() => sfx("lock")}>Unlock from ₦1,500</Link>
      </div>
    </div>
  );

  const constructiveNote = (count: number) => (
    <span className="mono text-[12.5px] muted">
      {count > 0 ? `${count} constructive question${count === 1 ? "" : "s"} in this pool` : "no constructive questions here — the builders live in other topics"}
    </span>
  );

  const entry = (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10">
      <h1 className="display text-[40px] sm:text-[52px]">Practice</h1>
      <p className="muted mt-2 text-[15.5px] max-w-[62ch] leading-relaxed">
        Pick a subject, pick a year, and the set opens full-screen, one question per swipe — the way the
        exam keeps your eyes on one thing. 2021–2026 free; the archive starts at ₦1,500.
      </p>

      <div className="mt-6">{tabChips}</div>

      {/* ---- one paper ---- */}
      {mode === "paper" && (
        <div className="mt-8">
          {subjectChips((slug) => {
            setSubject(slug); setQuestions([]); setEmptyNote(null); setLoadError(null);
            const avail = yearsBySubject[slug];
            setYear((cur) => (cur && (!avail || avail.includes(cur)) ? cur : null));
          }, subject)}
          {subject && (
            hasPaper[subject] === false ? (
              <div className="slip p-6 pl-8 mt-7 max-w-2xl">
                <p className="mono text-[11px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>
                  CURRICULUM · PAPER BANK IN AUTHORING
                </p>
                <p className="display text-[26px] mt-2">
                  {activeSubject?.name} is mapped. The papers aren&apos;t here yet.
                </p>
                <p className="muted text-[14.5px] mt-2 leading-relaxed">
                  Its syllabus and topics are seeded into the graph, but no past-paper questions
                  have been authored and checked for this subject. We won&apos;t put invented
                  questions behind a 30-question stamp.
                </p>
                <p className="mono text-[12px] mt-3" style={{ color: "var(--muted)" }}>
                  READY TO SIT: {subjects.filter((s) => hasPaper[s.slug]).map((s) => s.name).join(" · ") || "loading the bank"}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-secondary !py-2.5"
                    onClick={() => subject && pickSubject(subject)}
                  >
                    Explore the mapped topics →
                  </button>
                </div>
              </div>
            ) : (
            <>
              {activeSubject && <p className="muted text-[13.5px] mt-3 max-w-[58ch]">{activeSubject.blurb}</p>}
              {yearRail((y) => { /* select-only; starting happens on the card */ }, year, undefined, paperYearsFor(subject))}
              {activeSubject && paperYearsFor(subject) && paperYearsFor(subject)!.length > 0 && paperYearsFor(subject)!.length < YEARS.length && (
                <p className="muted text-[12.5px] mt-2.5">
                  Practice {paperYearsFor(subject)!.length === 1 ? "set" : "sets"} in the bank for {activeSubject.name}:{" "}
                  <span className="mono font-semibold">{paperYearsFor(subject)!.join(", ")}</span>. Other years are still in authoring.
                </p>
              )}
              {activeSubject && (
                <p className="muted text-[12.5px] mt-2.5">
                  Back-filled years and the 2026 set are original Past Graph practice questions
                  (2026 is prepared for the 2027 UTME cycle), not recovered JAMB papers. We never
                  invent an official paper to hide a gap.
                </p>
              )}
              <p className="muted text-[13px] mt-2.5">
                <span className="inline-block w-3 h-3 rounded-full align-[-1px] mr-1.5" style={{ background: "var(--leaf)", border: "1.5px solid var(--line)" }} />
               	lime = free · dashed outline = the paid archive
              </p>
              {loading ? (
                <div className="card p-8 mt-6 text-center muted text-[14px]">Pulling the paper…</div>
              ) : loadError ? (
                <div className="slip p-6 pl-8 mt-7 max-w-xl" role="alert">
                  <p className="mono text-[11px] tracking-[0.14em]" style={{ color: "var(--zest-deep)" }}>PAPER DID NOT OPEN</p>
                  <p className="display text-[24px] mt-1.5">The paper bank didn&apos;t answer.</p>
                  <p className="muted text-[14px] mt-1.5 leading-relaxed">{loadError}</p>
                  <div className="mt-4 flex gap-2 flex-wrap">
                    <button
                      type="button"
                      className="btn btn-primary !py-2.5 !px-5"
                      onClick={() => subject && year && startPaper(subject, year, { open: true })}
                    >
                      Try again →
                    </button>
                  </div>
                </div>
              ) : emptyNote ? (
                <div className="slip p-6 pl-8 mt-7 max-w-xl" role="status">
                  <p className="mono text-[11px] tracking-[0.14em]" style={{ color: "var(--zest-deep)" }}>NO PAPER FOR {year}</p>
                  <p className="display text-[24px] mt-1.5">{activeSubject?.name ?? subject} has no practice questions for {year} yet.</p>
                  <p className="muted text-[14px] mt-1.5 leading-relaxed">{emptyNote}</p>
                  <div className="mt-4 flex gap-2 flex-wrap">
                    <button
                      type="button"
                      className="btn btn-primary !py-2.5 !px-5"
                      onClick={() => subject && pickSubject(subject)}
                    >
                      Practise {activeSubject?.name ?? "this subject"} by topic →
                    </button>
                    {subject && latestPaperYear(subject) && latestPaperYear(subject) !== year && (
                      <button
                        type="button"
                        className="btn btn-secondary !py-2.5 !px-5"
                        onClick={() => subject && startPaper(subject, latestPaperYear(subject)!, { open: true })}
                      >
                        Sit the {latestPaperYear(subject)} paper →
                      </button>
                    )}
                  </div>
                </div>
              ) : year ? (
                paperLocked ? (
                  <div className="mt-7">{lockCard}</div>
                ) : (
                  <div className="slip p-6 pl-8 mt-7 max-w-xl">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="mono text-[11px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>PAST GRAPH — PAPER</p>
                        <p className="mono text-[15px] font-semibold mt-1">NO&nbsp;{year}-FULL</p>
                      </div>
                      <span className="sticker sticker-zest" style={{ transform: "rotate(3deg)" }}>FULL PAPER</span>
                    </div>
                    <div className="grid grid-cols-3 gap-x-2 gap-y-3 mt-5">
                      {[
                        ["SUBJECT", activeSubject?.name ?? subject ?? ""],
                        ["YEAR", String(year)],
                        ["PAPER", "Objective"],
                        ["FORMAT", "Full-screen · snap"],
                        ["KEYS", "A–D + N/P"],
                        ["STATUS", paperFree ? "Free" : premium ? "Unlocked" : "Archive"],
                      ].map(([k, v]) => (
                        <div key={k}>
                          <p className="mono text-[9.5px] tracking-[0.12em]" style={{ color: "var(--muted)" }}>{k}</p>
                          <p className="mono text-[13.5px] font-semibold mt-0.5">{v}</p>
                        </div>
                      ))}
                    </div>
                    <hr className="tear" />
                    <div className="mt-4 flex items-center gap-3 flex-wrap">
                      <button
                        className="btn btn-primary text-[15.5px] px-6 py-3"
                        onClick={() => subject && startPaper(subject, year, { open: true })}
                      >
                        Sit this paper →
                      </button>
                      <button className="btn btn-secondary !py-3" onClick={() => { if (session.length) setReelsOpen(true); else if (subject && year) startPaper(subject, year, { open: true }); }}>
                        Pick up where I left
                      </button>
                    </div>
                  </div>
                )
              ) : (
                <p className="muted text-[14px] mt-7">Choose a year above — each set opens full-screen. Back-filled years and 2026 carry 30 authored practice questions.</p>
              )}
            </>
            )
          )}
        </div>
      )}

      {/* ---- year mock ---- */}
      {mode === "mock" && (
        <div className="mt-8">
          <p className="mono text-[11px] tracking-[0.12em] mb-2" style={{ color: "var(--muted)" }}>SUBJECTS IN THIS MOCK</p>
          <div className="flex flex-wrap gap-2">
            {MOCK_ORDER.filter((s) => subjects.some((x) => x.slug === s) && hasPaper[s] !== false).map((slug) => {
              const on = mockChosen.includes(slug);
              return (
                <button
                  key={slug}
                  onClick={() => {
                    sfx("tick");
                    setMockChosen((c) => {
                      if (on) return c.filter((x) => x !== slug);
                      if (c.length >= 4) return c; // the hall allows four subjects, never five
                      return [...c, slug].sort((a, b) => MOCK_ORDER.indexOf(a) - MOCK_ORDER.indexOf(b));
                    });
                  }}
                  className={`btn !py-2 !px-4 !text-[14px] ${on ? "btn-primary" : "btn-secondary"}`}
                  aria-pressed={on}
                >
                  {subjects.find((s) => s.slug === slug)?.name ?? slug}
                  <span className="mono text-[11px] ml-1.5 opacity-70">{on ? "✓" : "+"}</span>
                </button>
              );
            })}
          </div>
          <p className="mono text-[11px] tracking-[0.12em] mt-5 mb-2" style={{ color: "var(--muted)" }}>YEAR</p>
          {yearRail(() => {}, year, undefined, mockYears)}
          <p className="muted text-[13px] mt-2.5">The same year across your chosen subjects — 30 × {mockChosen.length} = {30 * mockChosen.length} questions, subject block by block.</p>
          {(() => {
            const unavailable = pathfinderCombo.filter((slug) => hasPaper[slug] === false);
            if (!pathfinderCombo.length || !unavailable.length) return null;
            return (
              <p className="text-[12.5px] muted mt-2 leading-relaxed" role="status">
                Your saved Pathfinder combination also listed{" "}
                <strong className="text-[var(--ink)]">{unavailable.map((slug) => SUBJECT_NAME[slug] ?? slug).join(", ")}</strong>.{" "}
                {unavailable.length === 1 ? "That paper is" : "Those papers are"} still in authoring, so this mock can only
                use the subjects above. Nothing was dropped without this notice.
              </p>
            );
          })()}
          {loading ? (
            <div className="card p-8 mt-6 text-center muted text-[14px]">Assembling the mock…</div>
          ) : loadError ? (
            <div className="slip p-6 pl-8 mt-7 max-w-xl" role="alert">
              <p className="display text-[22px]">The mock didn&apos;t open.</p>
              <p className="muted text-[14px] mt-1.5 leading-relaxed">{loadError}</p>
              <button type="button" className="btn btn-primary !py-2.5 !px-5 mt-4" onClick={() => year && startMock(mockChosen, year, { open: true })}>
                Try again →
              </button>
            </div>
          ) : emptyNote ? (
            <div className="card p-6 mt-6 text-[14px]">{emptyNote}</div>
          ) : year ? (
            mockLocked ? (
              <div className="mt-7">{lockCard}</div>
            ) : (
              <div className="slip p-6 pl-8 mt-7 max-w-xl">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="mono text-[11px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>PAST GRAPH — MOCK</p>
                    <p className="mono text-[15px] font-semibold mt-1">NO&nbsp;{year}-MOCK-{String(mockChosen.length).padStart(2, "0")}</p>
                  </div>
                  <span className="sticker sticker-zest" style={{ transform: "rotate(-3deg)" }}>{30 * mockChosen.length} QUESTIONS</span>
                </div>
                <div className="grid grid-cols-3 gap-x-2 gap-y-3 mt-5">
                  {[
                    ["YEAR", String(year)],
                    ["SUBJECTS", mockChosen.map((s) => subjects.find((x) => x.slug === s)?.name ?? s).join(", ")],
                    ["TOTAL", String(30 * mockChosen.length)],
                    ["ORDER", "subject blocks"],
                    ["KEYS", "A–D + N/P"],
                    ["STATUS", mockFree ? "Free" : premium ? "Unlocked" : "Archive"],
                  ].map(([k, v]) => (
                    <div key={k} className={k === "SUBJECTS" ? "col-span-3" : ""}>
                      <p className="mono text-[9.5px] tracking-[0.12em]" style={{ color: "var(--muted)" }}>{k}</p>
                      <p className="mono text-[12.5px] font-semibold mt-0.5">{v}</p>
                    </div>
                  ))}
                </div>
                <hr className="tear" />
                <div className="mt-4">
                  <button className="btn btn-primary text-[15.5px] px-6 py-3" onClick={() => startMock(mockChosen, year, { open: true })}>
                    Sit the mock →
                  </button>
                </div>
              </div>
            )
          ) : (
            <p className="muted text-[14px] mt-7">Choose a year — the mock stitches your subjects the way the hall does.</p>
          )}
        </div>
      )}

      {/* ---- wander ---- */}
      {mode === "wander" && (
        <div className="mt-8">
          {subjectChips((slug) => pickSubject(slug), subject)}
          {subject && (
            <>
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <select
                  className="rounded-full px-4 py-2 text-[13.5px] cursor-pointer"
                  style={{ border: "1.5px solid var(--line)", background: "var(--card-bg)", color: "var(--ink)" }}
                  value={topic}
                  onChange={(e) => { setTopic(e.target.value); setIdx(0); }}
                >
                  <option value="all">Entire subject</option>
                  {topics.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
                </select>
                <button
                  onClick={() => { setBuildersOnly(!buildersOnly); setIdx(0); }}
                  className={`btn !py-1.5 !px-4 !text-[13px] ${buildersOnly ? "btn-leaf" : "btn-secondary"}`}
                  aria-pressed={buildersOnly}
                >
                  Builders only{buildersOnly ? " ✓" : ""}
                </button>
                <div className="flex gap-1.5">
                  {(["all", "free", "premium"] as Access[]).map((a) => (
                    <button
                      key={a}
                      onClick={() => { setAccess(a); setIdx(0); }}
                      className={`btn !py-1.5 !px-4 !text-[13px] ${access === a ? "btn-primary" : "btn-secondary"}`}
                    >
                      {a === "all" ? "All" : a === "free" ? "Free years" : "Archive"}
                    </button>
                  ))}
                </div>
                <span className="mono text-[12.5px] muted ml-auto">
                  {session.length ? `${session.length} questions in this pool` : "0 questions"}
                </span>
              </div>
              {buildersOnly && topic !== "all" && (
                <div className="mt-2.5">{constructiveNote(session.length)}</div>
              )}

              {loading ? (
                <div className="card p-8 mt-6 text-center muted text-[14px]">Loading the pool…</div>
              ) : loadError ? (
                <div className="slip p-6 pl-8 mt-7 max-w-xl" role="alert">
                  <p className="display text-[22px]">The pool didn&apos;t load.</p>
                  <p className="muted text-[14px] mt-1.5 leading-relaxed">{loadError}</p>
                  <button type="button" className="btn btn-primary !py-2.5 !px-5 mt-4" onClick={() => subject && pickSubject(subject, topic)}>
                    Try again →
                  </button>
                </div>
              ) : emptyNote ? (
                <div className="card p-6 mt-6 text-[14px]">{emptyNote}</div>
              ) : subject && hasPaper[subject] === false ? (
                <div className="card p-8 mt-6 text-center">
                  <p className="text-[17px] font-semibold">Syllabus mapped, questions in authoring</p>
                  <p className="muted text-[14px] mt-1 max-w-[54ch] mx-auto">
                    {topics.length} topic{topics.length === 1 ? "" : "s"} for {activeSubject?.name ?? subject} live in the graph,
                    but its past-paper bank has no checked questions yet. Pick a ready subject to practise today —
                    nothing is invented to fill the gap.
                  </p>
                </div>
              ) : !session.length ? (
                <div className="card p-8 mt-6 text-center">
                  <p className="text-[17px] font-semibold">
                    {buildersOnly ? "No constructive questions in this pool" : "Nothing here yet"}
                  </p>
                  <p className="muted text-[14px] mt-1">
                    {buildersOnly
                      ? "Builders are the multi-step questions where you construct the answer. Try another topic, or turn the builder filter off."
                      : "Try another topic, or switch the filter back to All."}
                  </p>
                </div>
              ) : (
                <div className="mt-8">
                  <button className="btn btn-zest text-[16px] px-7 py-3.5" onClick={openReels}>
                    Enter the stream
                  </button>
                  <p className="muted text-[13.5px] mt-3 max-w-[64ch] leading-relaxed">
                    In the stream: swipe or scroll between questions, tap an option to answer — or use keys
                    <span className="inline-flex mx-1.5 gap-1">
                      {["A", "B", "C", "D", "N", "P"].map((k) => (
                        <kbd
                          key={k}
                          className="mono text-[11px] font-semibold"
                          style={{ border: "1.5px solid var(--line)", borderRadius: 8, background: "var(--card-bg)", padding: "1px 6px" }}
                        >
                          {k}
                        </kbd>
                      ))}
                    </span>
                    — the same keys the exam hall itself gives you.
                  </p>
                  <div className="mt-7 grid sm:grid-cols-3 gap-3.5 max-w-3xl">
                    {(session[0] ? [session[0], session[1] ?? session[0], session[2] ?? session[0]] : []).map((preview, i) => (
                      <button
                        key={preview.id}
                        className="card-flat p-4 text-left hover:-translate-y-0.5 transition-transform"
                        onClick={openReels}
                      >
                        <span className="mono text-[11px] px-2 py-1 rounded-full" style={{ background: "var(--paper-2)" }}>
                          {preview.year} · Q{String(preview.qnum).padStart(2, "0")}
                          {preview.kind === "multi" && (preview.steps?.length ?? 0) > 1 ? " · builder" : ""}
                        </span>
                        <span className="block mt-2.5 text-[13.5px] leading-snug line-clamp-3">{preview.stem.slice(0, 120)}…</span>
                        <span className="block mt-2.5 text-[12px] font-semibold" style={{ color: "var(--zest-deep)" }}>Open in the stream</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ---- animated stories ---- */}
      {mode === "stories" && (
        <div className="mt-8">
          {activeStory ? (
            <div className="story-view">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  className="btn btn-secondary !py-2 !px-4 !text-[13.5px]"
                  onClick={() => {
                    setStoryId(null);
                    sfx("tick");
                  }}
                >
                  ← All stories
                </button>
                <span className="mono text-[10.5px] tracking-[0.12em] px-2.5 py-1 rounded-full" style={{ background: "var(--paper-2)" }}>
                  {activeStory.subject.toUpperCase()}
                </span>
                <span className="mono text-[11.5px] muted">{activeStory.topic} · {activeStory.questionCount} decisions</span>
              </div>
              <h2 className="display text-[28px] sm:text-[34px] mt-4">{activeStory.title}</h2>
              <div className="mt-4">
                <StoryRunner storyId={activeStory.id} />
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStorySubject(null);
                    setStoryId(null);
                    sfx("tick");
                  }}
                  className={`btn !py-2 !px-4 !text-[14px] ${storySubject ? "btn-secondary" : "btn-primary"}`}
                >
                  All stories
                  <span className="mono text-[11px] ml-1.5 opacity-70">{STORY_INDEX.length}</span>
                </button>
                {storySubjects.map((s) => (
                  <button
                    key={s.slug}
                    type="button"
                    onClick={() => {
                      setStorySubject(s.slug);
                      setStoryId(null);
                      sfx("tick");
                    }}
                    className={`btn !py-2 !px-4 !text-[14px] ${storySubject === s.slug ? "btn-primary" : "btn-secondary"}`}
                  >
                    {s.name}
                    <span className="mono text-[11px] ml-1.5 opacity-70">{s.count}</span>
                  </button>
                ))}
              </div>
              <p className="muted text-[13.5px] mt-4 max-w-[64ch] leading-relaxed">
                Authored animated stories across all 14 subjects. Every story moves scene by scene,
                asks two decision points and rewinds so you can repair a wrong turn.
              </p>
              <div className="story-grid mt-6">
                {visibleStories.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="story-card card text-left hover:-translate-y-0.5 transition-transform"
                    onClick={() => {
                      setStoryId(s.id);
                      setStorySubject(s.subject_slug);
                      sfx("open");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    <span className="mono text-[10px] tracking-[0.12em] uppercase muted">{s.subject}</span>
                    <strong className="display text-[19px] leading-snug block mt-1.5">{s.title}</strong>
                    <span className="block text-[12.5px] muted mt-1.5">{s.topic}</span>
                    <span className="block text-[12px] font-semibold mt-3" style={{ color: "var(--zest-deep)" }}>
                      Play the story · {s.questionCount} choices →
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <ContentPreview target={preview} onClose={() => setPreview(null)} context="Connected to this question" />
    </div>
  );

  /* ---- reels overlay ------------------------------------------------ */
  const reels = (
    <div className="reels" role="region" aria-label="Question stream">
      {/* floating chrome */}
      <div className="reel-chip-top">
        <button
          className="btn glass-ink !py-2 !px-4 !text-[13px]"
          style={{ border: "1.5px solid var(--card-bg)" }}
          onClick={() => { setReelsOpen(false); sfx("tick"); }}
        >
          ✕ Exit
        </button>
        <span className="mono chip chip-soft" style={{ cursor: "default" }}>
          {sessionLabel} {session.length ? `· ${Math.min(idx + 1, session.length)}/${session.length}` : ""}
        </span>
        {mode === "mock" && mockScore && (
          <span className="mono chip" style={{ cursor: "default", background: "var(--zest)", color: "var(--ink)" }}>
            Σ {mockScore.total}/400
          </span>
        )}
      </div>

      {/* progress rail */}
      <div className="reel-rail" aria-hidden="true">
        {session.slice(0, 90).map((_: Question, i: number) => (
          <button
            key={i}
            className="reel-dot"
            data-on={i === idx ? "1" : "0"}
            aria-label={`Go to question ${i + 1}`}
            onClick={() => { setIdx(i); scrollTo(i); }}
          />
        ))}
      </div>

      {/* mock: switch between subject blocks from the bottom of the hall */}
      {mode === "mock" && mockScore && (
        <div className="mock-panel" role="tablist" aria-label="Mock subject blocks">
          {mockScore.detail.map((d, k) => {
            const b = mockBlocks[k];
            if (!b) return null;
            const active = idx >= b.start && idx < b.start + b.count;
            return (
              <button
                key={d.subject}
                className="mock-chip"
                data-on={active ? "1" : "0"}
                onClick={() => { setIdx(b.start); scrollTo(b.start); sfx("tick"); }}
              >
                <span className="font-semibold">{subjects.find((s) => s.slug === d.subject)?.name ?? d.subject}</span>
                <span className="mono">{d.answered}/{d.count} · {d.pts}</span>
              </button>
            );
          })}
          <span className="mock-chip mono" data-total="1">Σ {mockScore.total}/400</span>
        </div>
      )}

      <div ref={reelRef} className="reels-scroller">
        {session.map((qq, i) => {
          const thisLocked = !qq.is_free && !premium;
          return (
            <section key={qq.id} className="reel-section" data-i={i}>
              <div className="reel-body">
                {thisLocked ? (
                  <div className="slip p-7 pl-9 text-center w-full max-w-lg">
                    <div className="barcode mx-auto" style={{ maxWidth: 260 }} aria-hidden="true" />
                    <p className="mono text-[11px] tracking-[0.14em] mt-3" style={{ color: "var(--muted)" }}>
                      NO. {qq.subject_slug.toUpperCase()}-{qq.year}-{String(qq.qnum).padStart(3, "0")} — ARCHIVE
                    </p>
                    <p className="display text-[22px] mt-2">This one is in the archive</p>
                    <p className="muted text-[14.5px] mt-1.5 leading-relaxed">
                      Questions from 2000–2020 live behind Past Graph Premium — from ₦1,500 for
                      a three-month term, Pathfinder included.
                    </p>
                    <div className="mt-5 flex gap-2 justify-center flex-wrap">
                      <Link href="/pricing" className="btn btn-zest" onClick={() => sfx("lock")}>See Premium</Link>
                      <button
                        className="btn btn-secondary"
                        onClick={() => { const n = Math.min(i + 1, session.length - 1); setIdx(n); scrollTo(n); }}
                      >
                        Skip ahead
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <QuestionView
                      q={qq}
                      answered={Boolean(picks[qq.id])}
                      picked={picks[qq.id]?.letter ?? null}
                      locked={picks[qq.id]?.locked ?? false}
                      tries={picks[qq.id]?.tries ?? 0}
                      onPick={onPick}
                      onConstructed={markConstructed}
                      onRestart={unmarkConstructed}
                      constructed={Boolean(constructed[qq.id])}
                      showSubject={mode === "mock"}
                    />
                    {!picks[qq.id]?.locked && i === idx && (
                      <div className="w-full max-w-lg">
                        {!hint ? (
                          <div className="flex items-center gap-2.5">
                            <button
                              className="chip chip-soft !py-1.5"
                              disabled={hintBusy}
                              onClick={askHint}
                              style={{ cursor: hintBusy ? "wait" : "pointer" }}
                            >
                              {hintBusy ? "Thinking…" : "Hint"}
                            </button>
                            <span className="text-[11.5px] muted">a nudge, never the answer</span>
                          </div>
                        ) : (
                          <div className="card-flat p-4">
                            <span className="mono text-[10px] tracking-[0.14em] font-semibold" style={{ color: "var(--zest-deep)" }}>HINT</span>
                            <span className="block text-[14px] leading-relaxed mt-1">{hint}</span>
                          </div>
                        )}
                        {hintNote && <p className="text-[12px] muted mt-1.5">{hintNote}</p>}
                      </div>
                    )}
                    {Boolean(picks[qq.id]?.locked) && i === idx && (
                      <>
                        {isMultiStep(qq) && (
                          <button
                            className="card-flat p-3.5 text-left w-full max-w-lg hover:-translate-y-0.5 transition-transform"
                            onClick={() => shareBeat(qq)}
                          >
                            <span className="block text-[13px] font-semibold">⚡ Beat my path</span>
                            <span className="block text-[11.5px] muted mt-0.5">
                              Send this question to a friend on WhatsApp — they replay it and try to beat your{" "}
                              {wrongRef.current[qq.id] ?? 0} wrong pick{(wrongRef.current[qq.id] ?? 0) === 1 ? "" : "s"}.
                            </span>
                          </button>
                        )}
                        <div className="w-full max-w-lg">
                          <p className="mono text-[10.5px] tracking-[0.14em] mb-2" style={{ color: "var(--muted)" }}>
                            CONNECTED TO THIS PATH
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {connections
                              .filter((c) => c.target.kind !== "question")
                              .slice(0, 4)
                              .map((c) => (
                                <button
                                  key={c.id}
                                  className="card-flat p-3.5 text-left hover:-translate-y-0.5 transition-transform"
                                  onClick={() => { sfx("open"); setPreview(c.target); }}
                                >
                                  <span className="flex items-start gap-1.5 text-[12.5px] font-semibold leading-snug">
                                    <span className="shrink-0" aria-hidden="true">{kindIcon(c.target.kind)}</span>
                                    <span className="min-w-0">{c.label}</span>
                                  </span>
                                  <span className="block text-[10.5px] muted mt-1 mono">
                                    {kindLabel(c.target.kind)} · {anchorText(c.target.anchor)}
                                  </span>
                                </button>
                              ))}
                          </div>
                          {!connections.length && (
                            <p className="text-[12px] muted leading-relaxed">
                              This path is still growing — the video, brief and board links appear here as the graph fills in.
                            </p>
                          )}
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <ContentPreview target={preview} onClose={() => setPreview(null)} context="Connected to this question" />
    </div>
  );

  return reelsOpen ? reels : entry;
}
