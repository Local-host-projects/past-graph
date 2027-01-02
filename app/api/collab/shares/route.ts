import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { tryCreateAdminClient } from "@/utils/supabase/admin";
import { safeDisplayName } from "@/lib/collab";
import { youtubeIdFromUrl } from "@/lib/features";
import {
  COLLAB_V2_SHARE_KIND,
  MAX_ANCHORS,
  MAX_QUESTIONS_PER_ANCHOR,
  MAX_TOTAL_QUESTIONS,
  MAX_VIDEO_SECONDS,
  MAX_RANGE_SECONDS,
  anchorLabel,
  clampVideoMoment,
  cleanText,
  isShareV2Kind,
  newAnchorId,
  newShareV2Token,
  quoteExists,
  type CollabV2Anchor,
  type CollabV2Share,
  type CollabV2Target,
} from "@/lib/collab-v2";
import { loadOwnerShares, loadQuestions } from "@/lib/collab-v2-server";

export const dynamic = "force-dynamic";

async function whoAmI() {
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  return data.user ?? null;
}

export async function GET(req: NextRequest) {
  const user = await whoAmI();
  if (!user) return NextResponse.json({ error: "Sign in to see your shares." }, { status: 401 });
  if (req.nextUrl.searchParams.get("mine") !== "1") {
    return NextResponse.json({ error: "Nothing to load." }, { status: 400 });
  }
  const admin = tryCreateAdminClient();
  if (!admin) return NextResponse.json({ error: "Sharing needs the server service key (SUPABASE_SERVICE_ROLE_KEY), which this deployment has not been given yet." }, { status: 503 });
  const shares = await loadOwnerShares(admin, user.id);
  return NextResponse.json({ shares });
}

export async function POST(req: NextRequest) {
  const user = await whoAmI();
  if (!user) return NextResponse.json({ error: "Sign in before creating a share." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const rawTarget = body?.target;
  if (!rawTarget || !isShareV2Kind(rawTarget.kind)) {
    return NextResponse.json({ error: "Choose an article or a video first." }, { status: 400 });
  }

  const admin = tryCreateAdminClient();
  if (!admin) return NextResponse.json({ error: "Sharing needs the server service key (SUPABASE_SERVICE_ROLE_KEY), which this deployment has not been given yet." }, { status: 503 });
  let target: CollabV2Target;
  let articleBody = "";
  let topicSlug = "";

  if (rawTarget.kind === "article") {
    const { data: article } = await admin
      .from("articles")
      .select("slug,title,subject_slug,topic_slug,body")
      .eq("slug", cleanText(rawTarget.id, 120))
      .maybeSingle();
    if (!article) return NextResponse.json({ error: "That article no longer exists." }, { status: 404 });
    articleBody = article.body ?? "";
    topicSlug = article.topic_slug ?? "";
    target = {
      kind: "article",
      id: article.slug,
      title: article.title,
      subject: article.subject_slug ?? undefined,
      topicSlug: topicSlug || undefined,
    };
  } else if (rawTarget.kind === "video") {
    const { data: video } = await admin
      .from("videos")
      .select("id,title,channel,youtube_id,topic_slug")
      .eq("id", cleanText(rawTarget.id, 60))
      .maybeSingle();
    if (!video) return NextResponse.json({ error: "That video no longer exists." }, { status: 404 });
    target = {
      kind: "video",
      id: video.id,
      title: video.title,
      channel: video.channel,
      youtubeId: video.youtube_id,
      topicSlug: video.topic_slug ?? undefined,
    };
    topicSlug = video.topic_slug ?? "";
  } else {
    const youtubeId = youtubeIdFromUrl(cleanText(rawTarget.youtubeId, 300) || cleanText(rawTarget.url, 300));
    if (!youtubeId) {
      return NextResponse.json(
        { error: "That is not a recognisable YouTube link. Paste youtube.com/watch?v=…, youtu.be/… or a Shorts link." },
        { status: 400 }
      );
    }
    target = {
      kind: "youtube",
      id: youtubeId,
      title: cleanText(rawTarget.title, 140) || "A shared YouTube video",
      channel: cleanText(rawTarget.channel, 80) || "YouTube",
      youtubeId,
    };
  }

  const rawAnchors: unknown[] = Array.isArray(body?.anchors) ? body.anchors : [];
  if (!rawAnchors.length || rawAnchors.length > MAX_ANCHORS) {
    return NextResponse.json({ error: `Add between 1 and ${MAX_ANCHORS} passages or moments.` }, { status: 400 });
  }

  const questionIds = new Set<string>();
  const anchors: CollabV2Anchor[] = [];
  const wantedKind = target.kind === "article" ? "article" : "video";

  for (const raw of rawAnchors) {
    const entry = raw as Record<string, unknown>;
    const kind = entry?.kind;
    if (kind !== wantedKind) {
      return NextResponse.json(
        { error: target.kind === "article" ? "An article share can only contain article passages." : "A video share can only contain video moments." },
        { status: 400 }
      );
    }
    const ids = [...new Set(
      (Array.isArray(entry.questionIds) ? entry.questionIds : [])
        .filter((id): id is string => typeof id === "string")
    )].slice(0, MAX_QUESTIONS_PER_ANCHOR);
    if (!ids.length) return NextResponse.json({ error: "Attach at least one question to every passage or moment." }, { status: 400 });
    for (const id of ids) questionIds.add(id);

    if (kind === "article") {
      const quote = cleanText(entry.quote, 420);
      const heading = cleanText(entry.heading, 180);
      if (!quote && !heading) {
        return NextResponse.json({ error: "A passage needs a quote or a section heading." }, { status: 400 });
      }
      if (quote && !quoteExists(articleBody, quote)) {
        return NextResponse.json({ error: "One of the passages could not be found in the article." }, { status: 400 });
      }
      if (heading && !quoteExists(articleBody, heading)) {
        return NextResponse.json({ error: "One of the section headings could not be found in the article." }, { status: 400 });
      }
      const anchor: CollabV2Anchor = {
        id: newAnchorId(),
        kind: "article",
        label: cleanText(entry.label, 160) || anchorLabel({ kind: "article", label: "", quote, heading }),
        quote: quote || undefined,
        prefix: cleanText(entry.prefix, 80) || undefined,
        suffix: cleanText(entry.suffix, 80) || undefined,
        heading: heading || undefined,
        blockIndex: Number.isFinite(Number(entry.blockIndex)) ? Math.max(0, Math.floor(Number(entry.blockIndex))) : undefined,
        questionIds: ids,
      };
      anchors.push(anchor);
    } else {
      const tStart = clampVideoMoment(entry.tStart);
      if (tStart == null || tStart > MAX_VIDEO_SECONDS) {
        return NextResponse.json({ error: "A video moment needs a valid start time." }, { status: 400 });
      }
      let tEnd: number | undefined;
      if (entry.tEnd != null && entry.tEnd !== "") {
        tEnd = clampVideoMoment(entry.tEnd);
        if (tEnd == null || tEnd <= tStart || tEnd - tStart > MAX_RANGE_SECONDS) {
          return NextResponse.json({ error: "A range must end after it starts, within one hour." }, { status: 400 });
        }
      }
      anchors.push({
        id: newAnchorId(),
        kind: "video",
        label: cleanText(entry.label, 160) || anchorLabel({ kind: "video", label: "", tStart, tEnd }),
        tStart,
        tEnd,
        questionIds: ids,
      });
    }
  }

  if (questionIds.size > MAX_TOTAL_QUESTIONS) {
    return NextResponse.json({ error: `A share can carry at most ${MAX_TOTAL_QUESTIONS} questions.` }, { status: 400 });
  }

  const rows = await loadQuestions(admin, [...questionIds]);
  if (rows.size !== questionIds.size) {
    return NextResponse.json({ error: "One of those questions is no longer available." }, { status: 400 });
  }
  for (const id of questionIds) {
    const question = rows.get(id);
    if (!question) continue;
    if (question.is_free === false) {
      return NextResponse.json({ error: "Shared questions must come from the free shelf." }, { status: 400 });
    }
    if (topicSlug && target.kind !== "youtube" && question.topic_slug !== topicSlug) {
      return NextResponse.json({ error: "Attached questions must come from the same topic as the article or video." }, { status: 400 });
    }
  }

  const now = new Date().toISOString();
  const share: CollabV2Share = {
    version: 2,
    token: newShareV2Token(),
    owner: user.id,
    fromName: safeDisplayName(user.email),
    target,
    anchors,
    note: cleanText(body?.note, 500) || undefined,
    recipient: cleanText(body?.recipient, 120) || undefined,
    visibility: body?.visibility === "private" ? "private" : "shared",
    status: "open",
    createdAt: now,
    updatedAt: now,
  };

  const { error } = await admin.from("events").insert({
    user_id: user.id,
    kind: COLLAB_V2_SHARE_KIND,
    ref: JSON.stringify(share),
  });
  if (error) {
    console.error("collab v2 create failed", error);
    return NextResponse.json({ error: "The share could not be saved." }, { status: 500 });
  }

  const url = new URL(`/s/${share.token}`, req.nextUrl.origin).toString();
  return NextResponse.json({ share, url });
}
