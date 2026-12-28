import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { tryCreateAdminClient } from "@/utils/supabase/admin";
import {
  COLLAB_V2_ANSWER_KIND,
  isShareV2Token,
  type CollabV2Answer,
} from "@/lib/collab-v2";
import { loadAnswers, loadShare } from "@/lib/collab-v2-server";

export const dynamic = "force-dynamic";

function text(value: unknown, max = 600) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isShareV2Token(token)) {
    return NextResponse.json({ error: "This study-set link is not valid." }, { status: 404 });
  }
  const body = await req.json().catch(() => null);
  const admin = tryCreateAdminClient();
  if (!admin) return NextResponse.json({ error: "Sharing needs the server service key (SUPABASE_SERVICE_ROLE_KEY), which this deployment has not been given yet." }, { status: 503 });
  const found = await loadShare(admin, token);
  if (!found) return NextResponse.json({ error: "This study set has expired or is not valid." }, { status: 404 });
  const { share } = found;
  if (share.status === "closed") {
    return NextResponse.json({ error: "This study set is closed. The owner is no longer collecting answers." }, { status: 410 });
  }

  const anchorId = text(body?.anchorId, 16);
  const questionId = text(body?.questionId, 60);
  const picked = text(body?.picked, 12);
  const name = text(body?.name, 40);
  if (!anchorId || !questionId || !picked) {
    return NextResponse.json({ error: "Choose an answer before sending." }, { status: 400 });
  }
  const anchor = share.anchors.find((entry) => entry.id === anchorId);
  if (!anchor || !anchor.questionIds.includes(questionId)) {
    return NextResponse.json({ error: "That question is not part of this passage or moment." }, { status: 400 });
  }
  if (!name || name.length < 2) {
    return NextResponse.json({ error: "Add a name so the owner knows who answered." }, { status: 400 });
  }
  const suppliedKey = text(body?.respondentKey, 64);
  const respondentKey = /^[a-zA-Z0-9_-]{8,64}$/.test(suppliedKey) ? suppliedKey : crypto.randomUUID().replace(/-/g, "");

  const { data: question } = await admin
    .from("questions")
    .select("id,answer,explanation,options,is_free")
    .eq("id", questionId)
    .maybeSingle();
  if (!question) return NextResponse.json({ error: "That question no longer exists." }, { status: 404 });
  if (question.is_free === false) {
    return NextResponse.json({ error: "That question is not on the free shelf." }, { status: 403 });
  }
  const options = Array.isArray(question.options) ? question.options : [];
  if (!options.some((option: { label?: string }) => option.label === picked)) {
    return NextResponse.json({ error: "Pick one of the answer options." }, { status: 400 });
  }

  const user = await createClient()
    .then((sb) => sb.auth.getUser())
    .then(({ data }) => data.user ?? null)
    .catch(() => null);

  const previous = (await loadAnswers(admin, token)).filter(
    (answer) => answer.respondentKey === respondentKey && answer.anchorId === anchorId && answer.questionId === questionId
  );
  const answer: CollabV2Answer = {
    version: 2,
    token,
    anchorId,
    questionId,
    picked,
    correct: picked === question.answer,
    name,
    respondentKey,
    userId: user?.id ?? null,
    revision: previous.length + 1,
    createdAt: new Date().toISOString(),
  };

  const { error } = await admin.from("events").insert({
    user_id: user?.id ?? null,
    kind: COLLAB_V2_ANSWER_KIND,
    ref: JSON.stringify(answer),
  });
  if (error) {
    console.error("collab v2 answer failed", error);
    return NextResponse.json({ error: "The answer could not be saved. Try again." }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    correct: answer.correct,
    answer: question.answer,
    explanation: question.explanation ?? "",
    respondentKey,
    revision: answer.revision,
  });
}
