/**
 * /api/attempt — record a single answer, server-side.
 *
 * The browser used to write straight into `attempts` with whatever session
 * the JS client could see; the session lives in httpOnly cookies now, so
 * clients stopped persisting. This route reads the server session instead,
 * computes `correct` from the question row (the server owns the answer, the
 * client never asserts it), and inserts. Anonymous users get ok:false, local
 * state stays.
 */
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

/**
 * GET /api/attempt?ids=q1,q2,… — the paper sheet's memory.
 * Same server-session logic as the feed's prefill: the browser client
 * can't read the httpOnly cookies, so it asks here for "what did I pick
 * on these questions last time". Anonymous → empty map, local state only.
 */
export async function GET(req: NextRequest) {
  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth?.user) return NextResponse.json({ map: {} });

  const ids = String(req.nextUrl.searchParams.get("ids") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 200);
  if (!ids.length) return NextResponse.json({ map: {} });

  const { data } = await sb
    .from("attempts")
    .select("question_id,picked,correct")
    .in("question_id", ids)
    .eq("user_id", auth.user.id)
    .order("created_at");
  /* rows are oldest → newest: the latest pick is what the sheet shows, and
     the count is how many tries that question has already spent. */
  const map: Record<string, { letter: string; correct: boolean; tries: number }> = {};
  for (const r of (data as Array<{ question_id: string; picked: string | null; correct: boolean }>) ?? []) {
    map[r.question_id] = {
      letter: r.picked ?? "",
      correct: Boolean(r.correct),
      tries: (map[r.question_id]?.tries ?? 0) + 1,
    };
  }
  return NextResponse.json({ map });
}

export async function POST(req: NextRequest) {
  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth?.user) return NextResponse.json({ ok: false, reason: "anon" });

  let questionId = "";
  let picked = "";
  try {
    const body = (await req.json()) as { question_id?: string; picked?: string };
    questionId = String(body?.question_id ?? "").trim();
    picked = String(body?.picked ?? "").trim().toUpperCase();
  } catch {
    return NextResponse.json({ ok: false, reason: "bad-body" });
  }
  if (!questionId) return NextResponse.json({ ok: false, reason: "bad-body" });

  const { data: q } = await sb
    .from("questions")
    .select("answer,kind,steps,subject_slug,topic_slug")
    .eq("id", questionId)
    .maybeSingle();
  if (!q?.answer) return NextResponse.json({ ok: false, reason: "no-question" });

  /* server-side attempt cap: one pick for singles, two for multi-step
     builders. Beat My Path never posts here — it is deliberately exempt. */
  const steps = Array.isArray(q.steps) ? q.steps : [];
  const allowed = q.kind === "multi" && steps.length > 1 ? 2 : 1;
  const { count } = await sb
    .from("attempts")
    .select("id", { count: "exact", head: true })
    .eq("user_id", auth.user.id)
    .eq("question_id", questionId);
  if ((count ?? 0) >= allowed) {
    return NextResponse.json({ ok: false, reason: "locked" });
  }

  /* kind-aware grading: single/multi take one letter A–D; annotation blanks
     take a comma-joined token arrangement ("B,A,D,C") compared in order. */
  let correct: boolean;
  if (q.kind === "blanks") {
    const arrangement = picked.split(",").map((s) => s.trim()).filter(Boolean);
    if (!arrangement.length || arrangement.length > 12 || arrangement.some((s) => !/^[A-Z]$/.test(s))) {
      return NextResponse.json({ ok: false, reason: "bad-body" });
    }
    picked = arrangement.join(",");
    correct = picked === String(q.answer).trim().toUpperCase().replace(/\s/g, "");
  } else {
    if (!/^[A-D]$/.test(picked)) return NextResponse.json({ ok: false, reason: "bad-body" });
    correct = String(q.answer).trim().toUpperCase() === picked;
  }
  const { error } = await sb
    .from("attempts")
    .insert({ user_id: auth.user.id, question_id: questionId, picked, correct });
  if (error) return NextResponse.json({ ok: false, reason: error.message }, { status: 200 });

  /* the Backlog keeps the surrounding activity, not just the graded row:
     the recap can show which subject moved and when, without re-deriving it */
  void sb
    .from("events")
    .insert({
      user_id: auth.user.id,
      kind: "activity",
      ref: JSON.stringify({
        type: "question",
        ref: questionId,
        subject: (q as { subject_slug?: string }).subject_slug,
        topic: (q as { topic_slug?: string }).topic_slug,
        outcome: correct ? "correct" : "wrong",
        at: new Date().toISOString(),
      }),
    })
    .then(({ error: eventError }) => {
      if (eventError) console.error("backlog attempt event failed", eventError.message);
    });

  return NextResponse.json({ ok: true, correct });
}
