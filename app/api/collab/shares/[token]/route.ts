import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { tryCreateAdminClient } from "@/utils/supabase/admin";
import { hasPremiumAccess } from "@/lib/entitlements";
import {
  COLLAB_V2_STATE_KIND,
  isShareV2Token,
  type CollabV2ShareView,
} from "@/lib/collab-v2";
import {
  attachArticle,
  buildView,
  isGated,
  loadAnswers,
  loadQuestions,
  loadShare,
} from "@/lib/collab-v2-server";

export const dynamic = "force-dynamic";

async function whoAmI() {
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  return data.user ?? null;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isShareV2Token(token)) {
    return NextResponse.json({ error: "This share link is not valid." }, { status: 404 });
  }
  const admin = tryCreateAdminClient();
  if (!admin) return NextResponse.json({ error: "Sharing needs the server service key (SUPABASE_SERVICE_ROLE_KEY), which this deployment has not been given yet." }, { status: 503 });
  const found = await loadShare(admin, token);
  if (!found) return NextResponse.json({ error: "This share has expired or is not valid." }, { status: 404 });
  const { share } = found;

  const user = await whoAmI().catch(() => null);
  const owner = Boolean(user && user.id === share.owner);
  if (share.visibility === "private" && !owner) {
    return NextResponse.json({ error: "This share is private. Only its owner can open it." }, { status: 404 });
  }

  let premium = false;
  if (user) {
    const { data: profile } = await admin
      .from("profiles")
      .select("is_premium")
      .eq("id", user.id)
      .maybeSingle();
    premium = hasPremiumAccess(profile, user);
  }
  const gated = owner ? false : await isGated(admin, share, premium);
  if (gated) {
    return NextResponse.json({
      share,
      anchors: share.anchors.map((anchor) => ({
        id: anchor.id,
        kind: anchor.kind,
        label: anchor.label,
        quote: anchor.quote,
        heading: anchor.heading,
        tStart: anchor.tStart,
        tEnd: anchor.tEnd,
        questions: [],
      })),
      targetTitle: share.target.title,
      summary: { respondents: 0, answers: 0, possible: 0 },
      gated: true,
      isOwner: owner,
    } satisfies CollabV2ShareView);
  }

  const suppliedKey = req.nextUrl.searchParams.get("respondent") ?? "";
  const mineKey = /^[a-zA-Z0-9_-]{8,64}$/.test(suppliedKey) ? suppliedKey : undefined;
  /* Perspectives are visible to every viewer on the shared page. */
  const answers = await loadAnswers(admin, token);
  const questions = await loadQuestions(admin, [...new Set(share.anchors.flatMap((anchor) => anchor.questionIds))]);
  const view = await attachArticle(admin, share, buildView(share, questions, answers, owner, mineKey));
  return NextResponse.json(view);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isShareV2Token(token)) {
    return NextResponse.json({ error: "This share link is not valid." }, { status: 404 });
  }
  const user = await whoAmI();
  if (!user) return NextResponse.json({ error: "Sign in to change this share." }, { status: 401 });

  const admin = tryCreateAdminClient();
  if (!admin) return NextResponse.json({ error: "Sharing needs the server service key (SUPABASE_SERVICE_ROLE_KEY), which this deployment has not been given yet." }, { status: 503 });
  const found = await loadShare(admin, token);
  if (!found) return NextResponse.json({ error: "This share has expired or is not valid." }, { status: 404 });
  if (found.share.owner !== user.id) {
    return NextResponse.json({ error: "Only the owner can change this share." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const status = body?.status ?? found.share.status;
  if (status !== "open" && status !== "closed") {
    return NextResponse.json({ error: "Choose open or closed." }, { status: 400 });
  }
  const visibility = body?.visibility ?? found.share.visibility ?? "shared";
  if (visibility !== "shared" && visibility !== "private") {
    return NextResponse.json({ error: "Choose shared or private." }, { status: 400 });
  }

  const { error } = await admin.from("events").insert({
    user_id: user.id,
    kind: COLLAB_V2_STATE_KIND,
    ref: JSON.stringify({
      version: 2,
      token,
      status,
      visibility,
      updatedAt: new Date().toISOString(),
    }),
  });
  if (error) {
    console.error("collab v2 state failed", error);
    return NextResponse.json({ error: "The share could not be updated." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, status, visibility });
}
