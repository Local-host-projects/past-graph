/**
 * /api/clubs/group — the topic club room.
 *
 * One URL (`?group=<subject>--<topic>`) backs the whole group: thread
 * messages with attachments and replies, tagged questions, solve attempts,
 * the race leaderboard and the shared whiteboard. Everything is stored
 * append-style in the existing `events` ledger under
 * `club_group:<slug>:<kind>` so the room ships on the current schema.
 *
 * GET  reads the room (viewing works signed out; answers appear only after
 *      the signed-in reader has attempted that question).
 * POST actions: message | tag | untag | solve | board
 */
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { safeDisplayName } from "@/lib/collab";
import { rateLimit } from "@/lib/ai";
import {
  cleanAttachment,
  parseGroupSlug,
  type ClubAttachment,
  type ClubBoardStroke,
  type ClubGroupData,
  type ClubLeader,
  type ClubMessage,
  type ClubQuestion,
  type ClubSolveResult,
  type ClubTag,
} from "@/lib/clubs";
import {
  findClubGroup,
  getQuestionAnswers,
  getQuestionRecord,
  getQuestionsByIds,
  getTopicQuestions,
} from "@/lib/clubs-server";

export const dynamic = "force-dynamic";

type EventRow = { id: number | string; user_id: string | null; ref: string | null; created_at: string };

const MAX_BODY = 600;

function kindFor(slug: string, kind: "msg" | "tag" | "solve" | "board") {
  return `club_group:${slug}:${kind}`;
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function parseRef(ref: unknown): Record<string, unknown> | null {
  if (typeof ref !== "string") return null;
  try {
    const v = JSON.parse(ref);
    return v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function normalizeStroke(raw: unknown): { color: string; width: number; points: number[][] } | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown>;
  if (!Array.isArray(s.points)) return null;
  const points: number[][] = [];
  for (const p of s.points.slice(0, 600)) {
    if (!Array.isArray(p) || p.length < 2) continue;
    const x = Number(p[0]);
    const y = Number(p[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    points.push([Math.round(Math.max(0, Math.min(1, x)) * 10000) / 10000, Math.round(Math.max(0, Math.min(1, y)) * 10000) / 10000]);
  }
  if (points.length < 2) return null;
  const color = typeof s.color === "string" && /^#[0-9a-fA-F]{6}$/.test(s.color) ? s.color : "#201a11";
  const w = Number(s.width);
  const width = Number.isFinite(w) ? Math.max(1, Math.min(24, Math.round(w * 10) / 10)) : 3;
  return { color, width, points };
}

function publicQuestion(r: Record<string, unknown>): ClubQuestion {
  return {
    id: String(r.id),
    subject_slug: String(r.subject_slug ?? ""),
    topic_slug: String(r.topic_slug ?? ""),
    year: Number(r.year ?? 0),
    qnum: Number(r.qnum ?? 0),
    stem: String(r.stem ?? ""),
    options: Array.isArray(r.options) ? (r.options as { label: string; text: string }[]) : [],
    kind: String(r.kind ?? "single"),
    difficulty: typeof r.difficulty === "number" ? r.difficulty : null,
  };
}

export async function GET(req: NextRequest) {
  const slug = text(req.nextUrl.searchParams.get("group"), 100);
  if (!parseGroupSlug(slug)) return NextResponse.json({ error: "bad_group" }, { status: 400 });
  const group = await findClubGroup(slug);
  if (!group) return NextResponse.json({ error: "unknown_group" }, { status: 404 });

  let uid: string | null = null;
  let me = "";
  try {
    const sb = await createClient();
    const { data: auth } = await sb.auth.getUser();
    if (auth?.user) {
      uid = auth.user.id;
      me = safeDisplayName(auth.user.email, "Student");
    }
  } catch {
    /* anonymous viewing still works */
  }

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    return NextResponse.json({ error: "clubs_unavailable" }, { status: 503 });
  }

  const select = "id,user_id,ref,created_at";
  const [mRes, tRes, sRes, bRes, topicQuestions] = await Promise.all([
    admin
      .from("events")
      .select(select)
      .eq("kind", kindFor(slug, "msg"))
      .order("created_at", { ascending: false })
      .limit(250),
    admin
      .from("events")
      .select(select)
      .eq("kind", kindFor(slug, "tag"))
      .order("created_at", { ascending: true })
      .limit(400),
    admin
      .from("events")
      .select(select)
      .eq("kind", kindFor(slug, "solve"))
      .order("created_at", { ascending: true })
      .limit(500),
    admin
      .from("events")
      .select(select)
      .eq("kind", kindFor(slug, "board"))
      .order("created_at", { ascending: false })
      .limit(600),
    getTopicQuestions(group.subject, group.topic, 24),
  ]);

  if (mRes.error) return NextResponse.json({ error: "clubs_unavailable" }, { status: 503 });

  /* ---------- messages ---------- */
  const msgRows = ((mRes.data as EventRow[]) ?? []).slice().reverse();
  const messages: ClubMessage[] = [];
  for (const row of msgRows) {
    const ref = parseRef(row.ref);
    if (!ref || ref.group !== slug || typeof ref.body !== "string") continue;
    const body = ref.body.slice(0, MAX_BODY);
    const attachments: ClubAttachment[] = [];
    if (Array.isArray(ref.attachments)) {
      for (const raw of ref.attachments.slice(0, 4)) {
        const a = cleanAttachment(raw);
        if (a) attachments.push(a);
      }
    }
    if (!body && !attachments.length) continue;
    messages.push({
      id: String(row.id),
      userId: row.user_id,
      name: typeof ref.name === "string" && ref.name ? ref.name.slice(0, 60) : "Student",
      body,
      at: typeof ref.at === "string" ? ref.at : row.created_at,
      mine: Boolean(uid && row.user_id === uid),
      parentId: typeof ref.parentId === "string" && ref.parentId ? ref.parentId.slice(0, 30) : undefined,
      attachments,
    });
  }

  /* ---------- tagged questions ---------- */
  const tagMap = new Map<string, ClubTag>();
  for (const row of (tRes.data as EventRow[]) ?? []) {
    const ref = parseRef(row.ref);
    if (!ref || ref.group !== slug || typeof ref.questionId !== "string") continue;
    tagMap.set(ref.questionId, {
      questionId: ref.questionId,
      by: typeof ref.name === "string" && ref.name ? ref.name.slice(0, 60) : "Student",
      at: typeof ref.at === "string" ? ref.at : row.created_at,
      mine: Boolean(uid && row.user_id === uid),
    });
  }
  const tags = [...tagMap.values()];

  /* ---------- solves and leaders ---------- */
  const leaderMap = new Map<
    string,
    { userId: string; name: string; correctSet: Set<string>; attempts: number; lastAt: string }
  >();
  const solvedByQuestion = new Map<string, Set<string>>();
  const myAttempts = new Map<string, { picked: string; correct: boolean }>();
  for (const row of (sRes.data as EventRow[]) ?? []) {
    const ref = parseRef(row.ref);
    if (!ref || ref.group !== slug || typeof ref.questionId !== "string" || !row.user_id) continue;
    const correct = Boolean(ref.correct);
    const picked = typeof ref.picked === "string" ? ref.picked.slice(0, 4) : "";
    const name = typeof ref.name === "string" && ref.name ? ref.name.slice(0, 60) : "Student";
    const at = typeof ref.at === "string" ? ref.at : row.created_at;
    let lead = leaderMap.get(row.user_id);
    if (!lead) {
      lead = { userId: row.user_id, name, correctSet: new Set<string>(), attempts: 0, lastAt: at };
      leaderMap.set(row.user_id, lead);
    }
    lead.attempts += 1;
    lead.lastAt = at;
    if (correct && !lead.correctSet.has(ref.questionId)) lead.correctSet.add(ref.questionId);
    if (correct) {
      if (!solvedByQuestion.has(ref.questionId)) solvedByQuestion.set(ref.questionId, new Set());
      solvedByQuestion.get(ref.questionId)!.add(row.user_id);
    }
    if (uid && row.user_id === uid) myAttempts.set(ref.questionId, { picked, correct });
  }

  const leaders: ClubLeader[] = [...leaderMap.values()]
    .map((l) => ({
      userId: l.userId,
      name: l.name,
      correct: l.correctSet.size,
      attempts: l.attempts,
      lastAt: l.lastAt,
      mine: Boolean(uid && l.userId === uid),
    }))
    .sort((a, b) => b.correct - a.correct || a.attempts - b.attempts || a.lastAt.localeCompare(b.lastAt))
    .slice(0, 20);

  const solveCounts: Record<string, number> = {};
  for (const [qid, set] of solvedByQuestion) solveCounts[qid] = set.size;

  const mySolves: Record<string, ClubSolveResult> = {};
  if (uid && myAttempts.size) {
    const correctIds = [...myAttempts.entries()].filter(([, a]) => a.correct).map(([qid]) => qid);
    const answers = correctIds.length ? await getQuestionAnswers(correctIds) : {};
    for (const [qid, attempt] of myAttempts) {
      const a = attempt.correct ? answers[qid] : undefined;
      // Wrong attempts stay unresolved until the reader finds the right option.
      mySolves[qid] = {
        questionId: qid,
        picked: attempt.picked,
        correct: attempt.correct,
        answer: a?.answer ?? "",
        explanation: a?.explanation ?? "",
      };
    }
  }

  /* ---------- question feed: tagged first, then the topic ---------- */
  const taggedInFeed = topicQuestions.filter((q) => tagMap.has(q.id));
  const restOfTopic = topicQuestions.filter((q) => !tagMap.has(q.id));
  const extraIds = tags.map((t) => t.questionId).filter((id) => !topicQuestions.some((q) => q.id === id));
  const extraQuestions = extraIds.length ? await getQuestionsByIds(extraIds) : [];
  const seenQ = new Set<string>();
  const questions: ClubQuestion[] = [];
  for (const q of [...taggedInFeed, ...extraQuestions, ...restOfTopic]) {
    if (seenQ.has(q.id)) continue;
    seenQ.add(q.id);
    questions.push(publicQuestion(q as unknown as Record<string, unknown>));
  }

  /* ---------- whiteboard ---------- */
  let board: ClubBoardStroke[] = [];
  for (const row of ((bRes.data as EventRow[]) ?? []).slice().reverse()) {
    const ref = parseRef(row.ref);
    if (!ref || ref.group !== slug) continue;
    if (ref.clear) {
      board = [];
      continue;
    }
    const stroke = normalizeStroke(ref.stroke);
    if (!stroke) continue;
    board.push({
      id: String(row.id),
      name: typeof ref.name === "string" && ref.name ? ref.name.slice(0, 60) : "Student",
      color: stroke.color,
      width: stroke.width,
      points: stroke.points,
      at: typeof ref.at === "string" ? ref.at : row.created_at,
    });
  }

  const payload: ClubGroupData = {
    ok: true,
    group,
    signedIn: Boolean(uid),
    me,
    messages,
    tags,
    questions,
    mySolves,
    leaders,
    solveCounts,
    board,
  };
  return NextResponse.json(payload);
}

export async function POST(req: NextRequest) {
  const rawText = await req.text().catch(() => "");
  if (!rawText || rawText.length > 120_000) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  let src: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== "object") throw new Error("bad");
    src = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const slug = text(src.group, 100);
  if (!parseGroupSlug(slug)) return NextResponse.json({ error: "bad_group" }, { status: 400 });
  const group = await findClubGroup(slug);
  if (!group) return NextResponse.json({ error: "unknown_group" }, { status: 404 });

  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  const user = auth?.user;
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  const uid = user.id;
  const name = safeDisplayName(user.email, "Student");

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    return NextResponse.json({ error: "clubs_unavailable" }, { status: 503 });
  }

  const action = text(src.action, 20);
  const now = new Date().toISOString();

  if (action === "message") {
    if (!rateLimit(`club-msg:${uid}`, 12, 60_000)) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }
    const body = text(src.body, MAX_BODY);
    const parentId = text(src.parentId, 30);
    const attachments: ClubAttachment[] = [];
    if (Array.isArray(src.attachments)) {
      for (const raw of src.attachments.slice(0, 4)) {
        const a = cleanAttachment(raw);
        if (!a) continue;
        if (a.kind === "question") {
          const q = await getQuestionRecord(a.questionId);
          if (!q) continue;
          attachments.push({ kind: "question", questionId: q.id, stem: q.stem.slice(0, 260) });
        } else {
          attachments.push(a);
        }
      }
    }
    if (!body && !attachments.length) return NextResponse.json({ error: "empty" }, { status: 400 });

    const { data, error } = await admin
      .from("events")
      .insert({
        user_id: uid,
        kind: kindFor(slug, "msg"),
        ref: JSON.stringify({
          group: slug,
          body,
          name,
          at: now,
          parentId: parentId || undefined,
          attachments,
        }),
      })
      .select("id")
      .single();
    if (error || !data) return NextResponse.json({ error: "clubs_unavailable" }, { status: 503 });
    const message: ClubMessage = {
      id: String((data as { id: number | string }).id),
      userId: uid,
      name,
      body,
      at: now,
      mine: true,
      parentId: parentId || undefined,
      attachments,
    };
    return NextResponse.json({ ok: true, message });
  }

  if (action === "tag") {
    if (!rateLimit(`club-tag:${uid}`, 30, 60_000)) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }
    const questionId = text(src.questionId, 80);
    const q = await getQuestionRecord(questionId);
    if (!q) return NextResponse.json({ error: "unknown_question" }, { status: 404 });
    const { data: existing, error } = await admin
      .from("events")
      .select("id,ref")
      .eq("kind", kindFor(slug, "tag"))
      .limit(400);
    if (error) return NextResponse.json({ error: "clubs_unavailable" }, { status: 503 });
    const already = ((existing as EventRow[]) ?? []).some((row) => {
      const ref = parseRef(row.ref);
      return ref && ref.group === slug && ref.questionId === questionId;
    });
    if (!already) {
      const { error: insErr } = await admin.from("events").insert({
        user_id: uid,
        kind: kindFor(slug, "tag"),
        ref: JSON.stringify({ group: slug, questionId, name, at: now }),
      });
      if (insErr) return NextResponse.json({ error: "clubs_unavailable" }, { status: 503 });
    }
    const tag: ClubTag = { questionId, by: name, at: now, mine: true };
    // Never echo the answer key in the tag response — public fields only.
    const question = publicQuestion(q as unknown as Record<string, unknown>);
    return NextResponse.json({ ok: true, tag, question });
  }

  if (action === "untag") {
    if (!rateLimit(`club-tag:${uid}`, 30, 60_000)) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }
    const questionId = text(src.questionId, 80);
    const { data: rows, error } = await admin
      .from("events")
      .select("id,ref")
      .eq("kind", kindFor(slug, "tag"))
      .limit(400);
    if (error) return NextResponse.json({ error: "clubs_unavailable" }, { status: 503 });
    const ids = ((rows as EventRow[]) ?? [])
      .filter((row) => {
        const ref = parseRef(row.ref);
        return ref && ref.group === slug && ref.questionId === questionId;
      })
      .map((row) => row.id);
    if (ids.length) {
      const { error: delErr } = await admin.from("events").delete().in("id", ids);
      if (delErr) return NextResponse.json({ error: "clubs_unavailable" }, { status: 503 });
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "solve") {
    if (!rateLimit(`club-solve:${uid}`, 40, 60_000)) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }
    const questionId = text(src.questionId, 80);
    const picked = text(src.picked, 4).toUpperCase();
    const q = await getQuestionRecord(questionId);
    if (!q) return NextResponse.json({ error: "unknown_question" }, { status: 404 });
    if (q.options.length && !q.options.some((o) => String(o.label).toUpperCase() === picked)) {
      return NextResponse.json({ error: "bad_pick" }, { status: 400 });
    }
    const answer = q.answer.trim().toUpperCase();

    // First correct solve is the one that counts; a wrong attempt can retry.
    const { data: mineRows, error: mineErr } = await admin
      .from("events")
      .select("id,ref")
      .eq("kind", kindFor(slug, "solve"))
      .eq("user_id", uid)
      .limit(400);
    if (mineErr) return NextResponse.json({ error: "clubs_unavailable" }, { status: 503 });
    const alreadyCorrect = ((mineRows as EventRow[]) ?? []).some((row) => {
      const ref = parseRef(row.ref);
      return ref && ref.group === slug && ref.questionId === questionId && Boolean(ref.correct);
    });
    if (alreadyCorrect) {
      const result: ClubSolveResult = {
        questionId,
        picked: answer,
        correct: true,
        answer: q.answer,
        explanation: q.explanation,
        alreadySolved: true,
      };
      return NextResponse.json({ ok: true, result });
    }

    const correct = picked === answer;
    const { error: insErr } = await admin.from("events").insert({
      user_id: uid,
      kind: kindFor(slug, "solve"),
      ref: JSON.stringify({ group: slug, questionId, picked, correct, name, at: now }),
    });
    if (insErr) return NextResponse.json({ error: "clubs_unavailable" }, { status: 503 });
    const result: ClubSolveResult = {
      questionId,
      picked,
      correct,
      answer: correct ? q.answer : "",
      explanation: correct ? q.explanation : "",
    };
    return NextResponse.json({ ok: true, result });
  }

  if (action === "board") {
    if (!rateLimit(`club-board:${uid}`, 150, 60_000)) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }
    if (src.clear === true) {
      if (!rateLimit(`club-board-clear:${uid}`, 6, 60_000)) {
        return NextResponse.json({ error: "rate_limited" }, { status: 429 });
      }
      const { error } = await admin.from("events").insert({
        user_id: uid,
        kind: kindFor(slug, "board"),
        ref: JSON.stringify({ group: slug, clear: true, at: now, name }),
      });
      if (error) return NextResponse.json({ error: "clubs_unavailable" }, { status: 503 });
      return NextResponse.json({ ok: true, cleared: true });
    }
    const stroke = normalizeStroke(src.stroke);
    if (!stroke) return NextResponse.json({ error: "bad_stroke" }, { status: 400 });
    const { data, error } = await admin
      .from("events")
      .insert({
        user_id: uid,
        kind: kindFor(slug, "board"),
        ref: JSON.stringify({ group: slug, name, at: now, stroke }),
      })
      .select("id")
      .single();
    if (error || !data) return NextResponse.json({ error: "clubs_unavailable" }, { status: 503 });
    return NextResponse.json({
      ok: true,
      stroke: {
        id: String((data as { id: number | string }).id),
        name,
        color: stroke.color,
        width: stroke.width,
        points: stroke.points,
        at: now,
      },
    });
  }

  return NextResponse.json({ error: "bad_action" }, { status: 400 });
}
