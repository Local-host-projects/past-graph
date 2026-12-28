import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { tryCreateAdminClient } from "@/utils/supabase/admin";
import { isShareV2Token } from "@/lib/collab-v2";
import {
  buildResults,
  buildView,
  loadAnswers,
  loadQuestions,
  loadShare,
} from "@/lib/collab-v2-server";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isShareV2Token(token)) {
    return NextResponse.json({ error: "This study-set link is not valid." }, { status: 404 });
  }
  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  const user = auth.user;
  if (!user) return NextResponse.json({ error: "Sign in to see the answers." }, { status: 401 });

  const admin = tryCreateAdminClient();
  if (!admin) return NextResponse.json({ error: "Sharing needs the server service key (SUPABASE_SERVICE_ROLE_KEY), which this deployment has not been given yet." }, { status: 503 });
  const found = await loadShare(admin, token);
  if (!found) return NextResponse.json({ error: "This study set has expired or is not valid." }, { status: 404 });
  if (found.share.owner !== user.id) {
    return NextResponse.json({ error: "Only the owner can see these answers." }, { status: 403 });
  }

  const answers = await loadAnswers(admin, token);
  const questions = await loadQuestions(admin, [...new Set(found.share.anchors.flatMap((anchor) => anchor.questionIds))]);
  const view = buildView(found.share, questions, answers, true);
  return NextResponse.json(buildResults(found.share, view));
}
