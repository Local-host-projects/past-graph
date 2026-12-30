/**
 * /api/backlog — the activity ledger and the premium monthly recap.
 *
 * POST  { events: ActivityEvent[] }  append up to 20 coarse events
 * GET   ?view=recap                   current month + previous five months
 * GET   (empty)                       small recent summary for the account page
 *
 * Rows live in `events` with kind = "activity" and a JSON ref, alongside the
 * collaboration records. The attempt table remains the source of truth for
 * graded answers; the backlog adds steps, time, opens and outcomes.
 */
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { hasPremiumAccess } from "@/lib/entitlements";
import { AI_MODEL, aiReady, geminiGenerate, rateLimit } from "@/lib/ai";
import type {
  ActivityEvent,
  BacklogDay,
  BacklogMonth,
  BacklogRecap,
  BacklogSubject,
  BacklogSubjectTrend,
  BacklogWrapped,
} from "@/lib/backlog";

export const dynamic = "force-dynamic";

type Row = { ref: string; created_at: string };
type Attempt = { question_id: string; correct: boolean; created_at: string };
type QMeta = { id: string; subject_slug: string; topic_slug: string };

const ALLOWED = new Set(["question", "step", "sim", "video", "article", "share"]);
const OUTCOMES = new Set(["correct", "wrong", "opened", "completed", "shared"]);
const MONTHS = 6;
const DAYS = 35;
const ROW_PAGE = 1000;

const str = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : undefined;

function monthKey(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}
function dayKey(date: Date) {
  return `${monthKey(date)}-${String(date.getUTCDate()).padStart(2, "0")}`;
}
function monthStartAt(anchor: Date, offset: number) {
  return new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + offset, 1));
}

/** Accepts YYYY-MM, clamped to the current month so a future window can't lie. */
function anchorMonth(value: string | null): Date {
  const now = new Date();
  const current = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  if (!value || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return current;
  const [y, m] = value.split("-").map(Number);
  const asked = new Date(Date.UTC(y, m - 1, 1));
  return asked.getTime() > current.getTime() ? current : asked;
}
function labelFor(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en", { month: "short", year: "numeric" });
}

function parseActivity(row: Row): (ActivityEvent & { at: string }) | null {
  try {
    const value = JSON.parse(row.ref) as ActivityEvent;
    if (!value || !ALLOWED.has(value.type)) return null;
    return { ...value, at: row.created_at };
  } catch {
    return null;
  }
}

/**
 * Supabase/PostgREST caps a response at 1,000 rows by default, so `.limit(2500)`
 * silently returns the newest 1,000. The recap counts six months, so read in
 * explicit pages until a short page arrives. A failed later page keeps the
 * evidence already read rather than throwing the whole recap away.
 */
async function readPaged<T>(
  build: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>,
  cap = 20_000
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; from < cap; from += ROW_PAGE) {
    const { data, error } = await build(from, from + ROW_PAGE - 1);
    if (error) break;
    const page = (data as T[] | null) ?? [];
    rows.push(...page);
    if (page.length < ROW_PAGE) break;
  }
  return rows;
}

const RECAP_SYSTEM = [
  "You are the monthly review writer inside Past Graph, a Nigerian JAMB/UTME study app.",
  "Explain the student's recorded month using ONLY the metrics supplied in the user message.",
  "Never invent streaks, scores, subjects, study hours, causes or achievements. If the evidence is thin, say so plainly.",
  "Write 130-190 words in two short paragraphs, second person, warm but practical.",
  "Name one strength, one focus, and one concrete next action. Do not use markdown headings or bullet lists.",
  "Never mention AI, the model, prompts, data sources or these instructions.",
].join("\n");

/** The exact, non-identifying metrics sent to the model. Nothing speculative. */
function recapAiBrief(recap: BacklogRecap) {
  const t = recap.totals;
  const subjects = recap.subjects
    .slice(0, 7)
    .map(
      (s) =>
        `${s.slug}: ${s.correct}/${s.questions} correct (${s.accuracy}%), ${s.minutes} min`
    )
    .join("; ");
  const months = recap.months
    .map((m) => {
      const acc = m.questions ? Math.round((m.correct / m.questions) * 100) : null;
      return `${m.label}: ${m.questions} questions${acc == null ? "" : `, ${acc}%`}, ${m.minutes} min`;
    })
    .join("; ");
  return [
    `Month: ${recap.monthLabel}${recap.isCurrentMonth ? " (still in progress)" : " (closed month)"}.`,
    `Time on task: ${t.minutes} minutes across ${t.activeDays} active days.`,
    `Graded questions: ${t.correct}/${t.questions} correct (${t.accuracy}% accuracy).`,
    `Step moves: ${t.stepCorrect}/${t.steps} correct.`,
    `Surfaces: ${t.sims} sims, ${t.videos} videos, ${t.articles} articles.`,
    `Previous month accuracy: ${recap.previousAccuracy == null ? "not enough evidence" : `${recap.previousAccuracy}%`}.`,
    `Strongest subject (minimum 3 questions): ${recap.strongest ? `${recap.strongest.slug} at ${recap.strongest.accuracy}%` : "not enough evidence"}.`,
    `Weakest subject (minimum 3 questions): ${recap.weakest ? `${recap.weakest.slug} at ${recap.weakest.accuracy}%` : "not enough evidence"}.`,
    `Largest subject improvement: ${recap.improvement ? `${recap.improvement.subject}, ${recap.improvement.before}% to ${recap.improvement.now}%` : "none with enough evidence"}.`,
    `Subjects this month: ${subjects || "no subject-level evidence"}.`,
    `Six-month question/month series: ${months}.`,
    "If the student did very little, do not inflate it; name the smallest honest next step.",
  ].join("\n");
}

function blankMonth(month: string): BacklogMonth {
  return {
    month,
    label: labelFor(month),
    minutes: 0,
    questions: 0,
    correct: 0,
    steps: 0,
    stepCorrect: 0,
    sims: 0,
    videos: 0,
    articles: 0,
    subjects: [],
  };
}

function bumpSubject(map: Map<string, BacklogSubject>, subject: string, correct: boolean | null, minutes: number) {
  if (!subject) return;
  const s = map.get(subject) ?? { slug: subject, questions: 0, correct: 0, accuracy: 0, minutes: 0 };
  if (correct != null) {
    s.questions += 1;
    if (correct) s.correct += 1;
    s.accuracy = s.questions ? Math.round((s.correct / s.questions) * 100) : 0;
  }
  s.minutes += minutes;
  map.set(subject, s);
}

export async function POST(req: NextRequest) {
  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth?.user) return NextResponse.json({ ok: false, reason: "anon" });

  let incoming: ActivityEvent[] = [];
  try {
    const body = (await req.json()) as { events?: ActivityEvent[] };
    if (Array.isArray(body?.events)) incoming = body.events.slice(0, 20);
  } catch {
    return NextResponse.json({ ok: false, reason: "bad-body" }, { status: 400 });
  }

  const rows = incoming
    .filter((e) => e && ALLOWED.has(e.type))
    .map((e) => ({
      user_id: auth.user.id,
      kind: "activity",
      ref: JSON.stringify({
        type: e.type,
        ref: str(e.ref, 140),
        subject: str(e.subject, 40),
        topic: str(e.topic, 80),
        outcome: e.outcome && OUTCOMES.has(e.outcome) ? e.outcome : undefined,
        seconds: Number.isFinite(Number(e.seconds))
          ? Math.max(0, Math.min(3600, Math.round(Number(e.seconds))))
          : undefined,
        detail: str(e.detail, 180),
        at: new Date().toISOString(),
      }),
    }));
  if (!rows.length) return NextResponse.json({ ok: false, reason: "empty" }, { status: 400 });

  const { error } = await sb.from("events").insert(rows);
  if (error) return NextResponse.json({ ok: false, reason: error.message }, { status: 200 });
  return NextResponse.json({ ok: true, stored: rows.length });
}

export async function GET(req: NextRequest) {
  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth?.user) return NextResponse.json({ signedIn: false, premium: false, locked: false });

  const uid = auth.user.id;
  const { data: profile } = await sb
    .from("profiles")
    .select("is_premium,premium_until")
    .eq("id", uid)
    .maybeSingle();
  const premium = hasPremiumAccess(profile, auth.user);

  const view = req.nextUrl.searchParams.get("view");
  const recap = view === "recap" || view === "progress";
  if (recap && !premium) {
    return NextResponse.json({
      signedIn: true,
      premium: false,
      locked: true,
      recap: null,
    });
  }

  const anchor = anchorMonth(req.nextUrl.searchParams.get("month"));
  const from = monthStartAt(anchor, -(MONTHS - 1));
  const fromIso = from.toISOString();

  const [attempts, eventRows] = await Promise.all([
    readPaged<Attempt>((from, to) =>
      sb
        .from("attempts")
        .select("question_id,correct,created_at")
        .eq("user_id", uid)
        .gte("created_at", fromIso)
        .order("created_at", { ascending: false })
        .range(from, to)
    ),
    readPaged<Row>((from, to) =>
      sb
        .from("events")
        .select("ref,created_at")
        .eq("user_id", uid)
        .eq("kind", "activity")
        .gte("created_at", fromIso)
        .order("created_at", { ascending: false })
        .range(from, to)
    ),
  ]);

  const activity = eventRows
    .map(parseActivity)
    .filter((e): e is ActivityEvent & { at: string } => Boolean(e));

  /* question metadata for subject/topic attribution. Chunk the id list so a
     heavy six-month history does not build a URL longer than PostgREST allows. */
  const qids = [...new Set(attempts.map((a) => a.question_id))];
  const qMeta = new Map<string, QMeta>();
  for (let i = 0; i < qids.length; i += 200) {
    const { data: qData } = await sb
      .from("questions")
      .select("id,subject_slug,topic_slug")
      .in("id", qids.slice(i, i + 200));
    for (const q of (qData as QMeta[]) ?? []) qMeta.set(q.id, q);
  }

  const months: BacklogMonth[] = [];
  const monthMap = new Map<string, BacklogMonth>();
  const subjectMaps = new Map<string, Map<string, BacklogSubject>>();
  const activeByMonth = new Map<string, Set<string>>();
  for (let i = MONTHS - 1; i >= 0; i--) {
    const start = monthStartAt(anchor, -i);
    const month = `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, "0")}`;
    const row = blankMonth(month);
    months.push(row);
    monthMap.set(month, row);
    subjectMaps.set(month, new Map());
    activeByMonth.set(month, new Set());
  }
  const subjectMapFor = (month: string) => subjectMaps.get(month) ?? new Map<string, BacklogSubject>();

  const days: BacklogDay[] = [];
  const dayMap = new Map<string, BacklogDay>();
  for (let i = DAYS - 1; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    const date = dayKey(d);
    const row: BacklogDay = {
      date,
      minutes: 0,
      questions: 0,
      correct: 0,
      steps: 0,
      stepCorrect: 0,
      sims: 0,
      videos: 0,
      articles: 0,
    };
    days.push(row);
    dayMap.set(date, row);
  }

  const current = months[months.length - 1];

  for (const a of attempts) {
    const q = qMeta.get(a.question_id);
    if (!q) continue;
    const at = new Date(a.created_at);
    const month = monthMap.get(monthKey(at));
    if (month) {
      month.questions += 1;
      if (a.correct) month.correct += 1;
      bumpSubject(subjectMapFor(month.month), q.subject_slug, a.correct, 0);
      activeByMonth.get(month.month)?.add(dayKey(at));
    }
    const day = dayMap.get(dayKey(at));
    if (day) {
      day.questions += 1;
      if (a.correct) day.correct += 1;
    }
  }

  for (const e of activity) {
    const at = new Date(e.at);
    const month = monthMap.get(monthKey(at));
    const day = dayMap.get(dayKey(at));
    const minutes = Math.max(0, (e.seconds ?? 0) / 60);
    if (month) {
      month.minutes += minutes;
      if (e.type === "step") {
        month.steps += 1;
        if (e.outcome === "correct") month.stepCorrect += 1;
      }
      if (e.type === "sim") month.sims += 1;
      if (e.type === "video") month.videos += 1;
      if (e.type === "article") month.articles += 1;
      if (e.subject) bumpSubject(subjectMapFor(month.month), e.subject, null, minutes);
      activeByMonth.get(month.month)?.add(dayKey(at));
    }
    if (day) {
      day.minutes += minutes;
      if (e.type === "step") {
        day.steps += 1;
        if (e.outcome === "correct") day.stepCorrect += 1;
      }
      if (e.type === "sim") day.sims += 1;
      if (e.type === "video") day.videos += 1;
      if (e.type === "article") day.articles += 1;
    }
  }

  for (const month of months) {
    month.minutes = Math.round(month.minutes);
    month.label = labelFor(month.month);
    month.subjects = [...subjectMapFor(month.month).values()]
      .map((s) => ({ ...s, minutes: Math.round(s.minutes) }))
      .filter((s) => s.questions > 0 || s.minutes > 0)
      .sort((a, b) => b.questions - a.questions || b.minutes - a.minutes);
  }

  const currentSubjects = subjectMaps.get(current.month) ?? new Map<string, BacklogSubject>();
  const previousMonth = months[months.length - 2];
  const lastSubjects = previousMonth
    ? subjectMaps.get(previousMonth.month) ?? new Map<string, BacklogSubject>()
    : new Map<string, BacklogSubject>();

  const subjects = [...currentSubjects.values()]
    .map((s) => ({ ...s, minutes: Math.round(s.minutes) }))
    .filter((s) => s.questions > 0 || s.minutes > 0)
    .sort((a, b) => b.questions - a.questions);
  const rankable = subjects.filter((s) => s.questions >= 3);
  const strongest = rankable.length
    ? [...rankable].sort((a, b) => b.accuracy - a.accuracy)[0]
    : undefined;
  const weakest = rankable.length
    ? [...rankable].sort((a, b) => a.accuracy - b.accuracy)[0]
    : undefined;

  /* subject-level improvement: current month vs the month before, only where
     both sides have enough evidence to say anything honest. */
  let improvement: BacklogRecap["improvement"];
  if (months.length >= 2 && lastSubjects.size) {
    let best: { subject: string; delta: number; before: number; now: number } | undefined;
    for (const s of currentSubjects.values()) {
      const before = lastSubjects.get(s.slug);
      if (!before || before.questions < 2 || s.questions < 2) continue;
      const delta = s.accuracy - before.accuracy;
      if (delta > 0 && (!best || delta > best.delta)) {
        best = { subject: s.slug, delta, before: before.accuracy, now: s.accuracy };
      }
    }
    improvement = best;
  }

  const totalMinutes = current.minutes;
  const accuracy = current.questions ? Math.round((current.correct / current.questions) * 100) : 0;
  const previousAccuracy = months.length >= 2 && months[months.length - 2].questions
    ? Math.round((months[months.length - 2].correct / months[months.length - 2].questions) * 100)
    : undefined;

  /* REQ-037 — a completed month, not a rolling "last 30 days" trick. The
     account page surfaces this after the month closes; every number is the
     same ledger the full recap reads. */
  const completed = months.length >= 2 ? months[months.length - 2] : null;
  const beforeCompleted = months.length >= 3 ? months[months.length - 3] : null;
  const completedSubjects = completed
    ? [...(subjectMaps.get(completed.month) ?? new Map<string, BacklogSubject>()).values()]
        .map((s) => ({ ...s, minutes: Math.round(s.minutes) }))
        .filter((s) => s.questions >= 2)
        .sort((a, b) => b.questions - a.questions)
    : [];
  const wrappedTop = completedSubjects.length
    ? [...completedSubjects].sort((a, b) => b.accuracy - a.accuracy || b.questions - a.questions)[0]
    : undefined;
  const completedAccuracy = completed?.questions
    ? Math.round((completed.correct / completed.questions) * 100)
    : 0;
  const priorCompletedAccuracy = beforeCompleted?.questions
    ? Math.round((beforeCompleted.correct / beforeCompleted.questions) * 100)
    : null;
  const today = new Date();
  const wrappedFresh =
    Boolean(completed) &&
    today.getUTCDate() <= 7 &&
    completed!.month === monthKey(monthStartAt(today, -1));
  const wrapped: BacklogWrapped | null = completed
    ? {
        month: completed.month,
        monthLabel: completed.label,
        fresh: wrappedFresh,
        premium,
        totals: {
          minutes: completed.minutes,
          questions: completed.questions,
          correct: completed.correct,
          accuracy: completedAccuracy,
          steps: completed.steps,
          stepCorrect: completed.stepCorrect,
          sims: completed.sims,
          videos: completed.videos,
          articles: completed.articles,
          activeDays: activeByMonth.get(completed.month)?.size ?? 0,
        },
        topSubject: wrappedTop,
        delta:
          priorCompletedAccuracy != null && completed.questions >= 3
            ? completedAccuracy - priorCompletedAccuracy
            : null,
        /* The account CTA opens the current month's recap; the card itself
           still reports the completed ledger it describes. */
        href: "/recap",
      }
    : null;

  /* Every subject that appeared anywhere in the six months gets a real
     trajectory. A month without graded work is null, not invented as 0%. */
  const subjectSlugs = new Set<string>();
  for (const month of months) for (const s of month.subjects) subjectSlugs.add(s.slug);
  const subjectTrends: BacklogSubjectTrend[] = [...subjectSlugs]
    .map((slug) => {
      const points = months.map((month) => {
        const s = month.subjects.find((x) => x.slug === slug);
        return {
          month: month.month,
          questions: s?.questions ?? 0,
          correct: s?.correct ?? 0,
          accuracy: s && s.questions ? Math.round((s.correct / s.questions) * 100) : null,
          minutes: s?.minutes ?? 0,
        };
      });
      const now = points[points.length - 1];
      const before = points[points.length - 2];
      const delta =
        now.accuracy != null && before.accuracy != null && now.questions >= 2 && before.questions >= 2
          ? now.accuracy - before.accuracy
          : null;
      const questions = points.reduce((sum, p) => sum + p.questions, 0);
      const correct = points.reduce((sum, p) => sum + p.correct, 0);
      const minutes = points.reduce((sum, p) => sum + p.minutes, 0);
      return {
        slug,
        questions,
        correct,
        accuracy: questions ? Math.round((correct / questions) * 100) : 0,
        minutes,
        delta,
        prior: before.accuracy,
        points,
      };
    })
    .sort((a, b) => b.questions - a.questions || b.minutes - a.minutes);

  /* The JAMB window is April. If April is inside these six months it is
     marked on the graph; otherwise the whole slice is post-exam. */
  const currentYear = Number(current.month.slice(0, 4));
  const examMonth = current.month >= `${currentYear}-04` ? `${currentYear}-04` : `${String(currentYear - 1)}-04`;
  const exam = {
    month: examMonth,
    label: labelFor(examMonth),
    inRange: months.some((m) => m.month === examMonth),
    postExamMonths: months.filter((m) => m.month >= examMonth).length,
  };

  const now = new Date();
  const justClosed =
    current.month === monthKey(monthStartAt(now, -1)) && now.getUTCDate() <= 7;

  const recapData: BacklogRecap = {
    premium,
    month: current.month,
    monthLabel: current.label,
    isCurrentMonth: current.month === monthKey(now),
    justClosed,
    totals: {
      minutes: totalMinutes,
      questions: current.questions,
      correct: current.correct,
      accuracy,
      steps: current.steps,
      stepCorrect: current.stepCorrect,
      sims: current.sims,
      videos: current.videos,
      articles: current.articles,
      activeDays: activeByMonth.get(current.month)?.size ?? 0,
    },
    subjects,
    months,
    days,
    strongest,
    weakest,
    improvement,
    previousAccuracy,
    subjectTrends,
    exam,
    recent: activity.slice(0, 12).map(({ at, ...e }) => e),
    generatedAt: new Date().toISOString(),
  };

  /* On-demand AI review. The page only asks for it when the student presses
     the button, so opening a recap does not spend a model call. The prompt
     contains the same aggregate numbers the page already shows. */
  recapData.aiReady = aiReady();
  if (recap && req.nextUrl.searchParams.get("ai") === "1") {
    if (!recapData.aiReady) {
      recapData.aiError = "no_key";
    } else if (!rateLimit(`recap-ai:${uid}`, 4, 10 * 60_000)) {
      recapData.aiError = "rate_limited";
    } else {
      try {
        const text = await geminiGenerate(
          RECAP_SYSTEM,
          [{ role: "user", parts: [{ text: recapAiBrief(recapData) }] }],
          { temperature: 0.5, maxOutputTokens: 480 }
        );
        recapData.ai = {
          text: text.trim(),
          model: AI_MODEL,
          generatedAt: new Date().toISOString(),
        };
      } catch (err) {
        recapData.aiError = (err as { code?: string }).code ?? "upstream";
      }
    }
  }

  return NextResponse.json({
    signedIn: true,
    premium,
    locked: false,
    recap: recap ? recapData : null,
    wrapped,
    summary: recap ? null : {
      today: days[days.length - 1],
      week: days.slice(-7),
      month: current,
      subjects,
      recent: recapData.recent,
    },
  });
}
