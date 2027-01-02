import { after, NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { tryCreateAdminClient } from "@/utils/supabase/admin";
import { sendShareAnswerNotice } from "@/lib/email-notifications";
import {
  COLLAB_V2_ANSWER_KIND,
  MAX_ANSWER_TEXT,
  isShareV2Token,
  type CollabV2Answer,
  type CollabV2BasedOn,
} from "@/lib/collab-v2";
import { loadAnswers, loadShare } from "@/lib/collab-v2-server";

export const dynamic = "force-dynamic";

function text(value: unknown, max = 600) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isShareV2Token(token)) {
    return NextResponse.json({ error: "This share link is not valid." }, { status: 404 });
  }
  const body = await req.json().catch(() => null);
  const admin = tryCreateAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Sharing needs the server service key (SUPABASE_SERVICE_ROLE_KEY), which this deployment has not been given yet." },
      { status: 503 }
    );
  }
  const found = await loadShare(admin, token);
  if (!found) return NextResponse.json({ error: "This share has expired or is not valid." }, { status: 404 });
  const { share } = found;
  const user = await createClient()
    .then((sb) => sb.auth.getUser())
    .then(({ data }) => data.user ?? null)
    .catch(() => null);
  if (share.visibility === "private" && (!user || user.id !== share.owner)) {
    return NextResponse.json({ error: "This share is private. Only its owner can open it." }, { status: 404 });
  }
  if (share.status === "closed") {
    return NextResponse.json({ error: "This share is closed. The owner is no longer collecting answers." }, { status: 410 });
  }

  const anchorId = text(body?.anchorId, 16);
  const questionId = text(body?.questionId, 60);
  const picked = text(body?.picked, 12);
  const perspective = text(body?.text, MAX_ANSWER_TEXT);
  const name = text(body?.name, 40);
  if (!anchorId || !questionId) {
    return NextResponse.json({ error: "That question is missing its anchor." }, { status: 400 });
  }
  if (!picked && !perspective) {
    return NextResponse.json({ error: "Write your perspective or choose an answer option first." }, { status: 400 });
  }
  const anchor = share.anchors.find((entry) => entry.id === anchorId);
  if (!anchor || !anchor.questionIds.includes(questionId)) {
    return NextResponse.json({ error: "That question is not part of this passage or moment." }, { status: 400 });
  }
  if (!name || name.length < 2) {
    return NextResponse.json({ error: "Add a name so others know whose perspective this is." }, { status: 400 });
  }

  const { data: question } = await admin
    .from("questions")
    .select("id,options,is_free")
    .eq("id", questionId)
    .maybeSingle();
  if (!question) return NextResponse.json({ error: "That question no longer exists." }, { status: 404 });
  if (question.is_free === false) {
    return NextResponse.json({ error: "That question is not on the free shelf." }, { status: 403 });
  }
  if (picked) {
    const options = Array.isArray(question.options) ? question.options : [];
    if (!options.some((option: { label?: string }) => option.label === picked)) {
      return NextResponse.json({ error: "Pick one of the answer options or write your own perspective." }, { status: 400 });
    }
  }

  let basedOn: CollabV2BasedOn | undefined;
  const rawBased = body?.basedOn;
  if (rawBased && typeof rawBased === "object") {
    const sourceName = text(rawBased.name, 40);
    const sourceKey = text(rawBased.respondentKey, 64);
    if (sourceName && /^[a-zA-Z0-9_-]{8,64}$/.test(sourceKey)) {
      basedOn = {
        respondentKey: sourceKey,
        name: sourceName,
        picked: text(rawBased.picked, 12) || undefined,
        text: text(rawBased.text, MAX_ANSWER_TEXT) || undefined,
      };
    }
  }

  const suppliedKey = text(body?.respondentKey, 64);
  const respondentKey = /^[a-zA-Z0-9_-]{8,64}$/.test(suppliedKey)
    ? suppliedKey
    : crypto.randomUUID().replace(/-/g, "");

  const answers = await loadAnswers(admin, token);
  const previous = answers.filter(
    (answer) => answer.respondentKey === respondentKey && answer.anchorId === anchorId && answer.questionId === questionId
  );
  const firstFromRespondent = !answers.some((answer) => answer.respondentKey === respondentKey);
  const answer: CollabV2Answer = {
    version: 2,
    token,
    anchorId,
    questionId,
    picked: picked || undefined,
    text: perspective || undefined,
    basedOn,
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

  if (firstFromRespondent && share.visibility !== "private" && share.owner !== user?.id) {
    const origin = new URL(req.url).origin;
    after(() =>
      sendShareAnswerNotice({
        ownerId: share.owner,
        token,
        shareTitle: share.target.title,
        respondentName: answer.name,
        respondentKey,
        anchorLabel: anchor.label,
        picked: answer.picked,
        text: answer.text,
        origin,
      })
    );
  }

  return NextResponse.json({
    ok: true,
    respondentKey,
    revision: answer.revision,
    answer: {
      name: answer.name,
      respondentKey: answer.respondentKey,
      picked: answer.picked ?? "",
      text: answer.text ?? "",
      basedOn: answer.basedOn,
      revision: answer.revision,
      createdAt: answer.createdAt,
    },
  });
}
