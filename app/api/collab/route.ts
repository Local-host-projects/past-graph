/**
 * /api/collab — stable question shares attached to a video moment or an
 * article passage (REQ-020).
 *
 *   POST { action: "create", target, questionIds, note, recipient }
 *   POST { action: "respond", token, questionId, picked, name, respondentKey }
 *   GET  ?token=…                  recipient view (no answer key)
 *   GET  ?owner=1&target=video:id  owner view with every respondent
 *   GET  ?mine=1                   every share the signed-in owner made
 *
 * Shares and responses are stored in `events` (kind/ref JSON) so the feature
 * runs on the current live schema. Only the service role can read the ledger
 * for a token; respondents never receive the answer key from the share.
 */
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { articleExcerpt } from "@/lib/connections";
import { isPremiumArticle, isPremiumVideo } from "@/lib/premium-content";
import { youtubeIdFromUrl } from "@/lib/features";
import { hasPremiumAccess } from "@/lib/entitlements";
import {
  COLLAB_RESPONSE_KIND,
  COLLAB_SHARE_KIND,
  clampMoment,
  isShareToken,
  newShareToken,
  parseResponseRef,
  parseShareRef,
  safeDisplayName,
  type CollabQuestionView,
  type CollabResponse,
  type CollabShare,
  type CollabShareView,
  type CollabTarget,
} from "@/lib/collab";

export const dynamic = "force-dynamic";

type Admin = ReturnType<typeof createAdminClient>;

const MAX_QUESTIONS = 5;

async function whoAmI() {
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  return data.user ?? null;
}

function text(value: unknown, max = 600) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

const norm = (s: string) =>
  s.toLowerCase().replace(/[“”"']/g, "").replace(/\s+/g, " ").trim();

function questionView(q: any): CollabQuestionView {
  return {
    id: q.id,
    stem: q.stem,
    options: Array.isArray(q.options) ? q.options : [],
    year: q.year,
    qnum: q.qnum,
    topic_slug: q.topic_slug,
    is_free: q.is_free,
  };
}

async function loadShare(admin: Admin, token: string) {
  if (!isShareToken(token)) return null;
  const { data } = await admin
    .from("events")
    .select("id,user_id,ref,created_at")
    .eq("kind", COLLAB_SHARE_KIND)
    .like("ref", `%"token":"${token}"%`)
    .order("created_at", { ascending: false })
    .limit(1);
  const row = data?.[0];
  const share = parseShareRef(row?.ref);
  return share ? { share, row } : null;
}

async function loadQuestions(admin: Admin, ids: string[]) {
  if (!ids.length) return [];
  const { data } = await admin
    .from("questions")
    .select("id,stem,options,year,qnum,topic_slug,is_free,answer,explanation")
    .in("id", ids);
  const byId = new Map<string, any>((data ?? []).map((q: any) => [q.id, q]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
}

async function loadResponses(admin: Admin, token: string) {
  const { data } = await admin
    .from("events")
    .select("ref,created_at")
    .eq("kind", COLLAB_RESPONSE_KIND)
    .like("ref", `%"token":"${token}"%`)
    .order("created_at", { ascending: true });
  return (data ?? [])
    .map((row: any) => parseResponseRef(row.ref))
    .filter((r: CollabResponse | null): r is CollabResponse => Boolean(r));
}

function buildView(
  share: CollabShare,
  questions: any[],
  responses: CollabResponse[],
  owner: boolean
): CollabShareView {
  /* one latest answer per respondent × question; submit again to revise */
  const latest = new Map<string, CollabResponse>();
  for (const r of responses) latest.set(`${r.respondentKey}::${r.questionId}`, r);
  const answers = [...latest.values()];
  const respondents = new Set(answers.map((a) => a.respondentKey)).size;

  const grouped = new Map<string, CollabResponse[]>();
  for (const a of answers) {
    const list = grouped.get(a.questionId) ?? [];
    list.push(a);
    grouped.set(a.questionId, list);
  }

  return {
    share,
    questions: questions.map((q) => {
      const view = questionView(q);
      if (!owner) return view;
      return {
        ...view,
        answer: q.answer,
        explanation: q.explanation,
        responses: (grouped.get(q.id) ?? [])
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((a) => ({
            name: a.name,
            respondentKey: a.respondentKey,
            picked: a.picked,
            correct: a.correct,
            createdAt: a.createdAt,
          })),
      };
    }),
    summary: {
      respondents,
      answers: answers.length,
      correct: owner ? answers.filter((a) => a.correct).length : 0,
      possible: questions.length,
    },
    isOwner: owner,
  };
}

async function attachArticle(admin: Admin, share: CollabShare, view: CollabShareView) {
  if (share.target.kind !== "article") return view;
  const { data } = await admin
    .from("articles")
    .select("slug,title,body")
    .eq("slug", share.target.id)
    .maybeSingle();
  if (!data) return view;
  const anchor =
    share.target.quote
      ? ({ type: "quote", quote: share.target.quote, heading: share.target.heading } as const)
      : share.target.heading
        ? ({ type: "section", heading: share.target.heading } as const)
        : ({ type: "full" } as const);
  const excerpt = articleExcerpt(data.body ?? "", anchor);
  return {
    ...view,
    article: {
      title: data.title,
      excerpt: excerpt.text,
      heading: excerpt.heading,
      quote: excerpt.quote,
    },
  };
}

/* ------------------------------------------------------------------ create */
async function createShare(req: NextRequest, admin: Admin, user: NonNullable<Awaited<ReturnType<typeof whoAmI>>>, body: any) {
  const raw = body?.target;
  if (!raw || (raw.kind !== "video" && raw.kind !== "article" && raw.kind !== "youtube")) {
    return NextResponse.json({ error: "Choose a video moment, a YouTube link or an article passage." }, { status: 400 });
  }

  let target: CollabTarget;
  let topicSlug = "";

  if (raw.kind === "video") {
    const { data: video } = await admin
      .from("videos")
      .select("id,title,channel,youtube_id,topic_slug")
      .eq("id", text(raw.id, 60))
      .maybeSingle();
    if (!video) return NextResponse.json({ error: "That video no longer exists." }, { status: 404 });
    topicSlug = video.topic_slug;
    const tStart = clampMoment(raw.tStart);
    let tEnd: number | undefined;
    let sectionTitle: string | undefined;
    if (tStart != null) {
      const { data: anns } = await admin
        .from("video_annotations")
        .select("t_start,t_end,title")
        .eq("video_id", video.id)
        .lte("t_start", tStart)
        .order("t_start", { ascending: false })
        .limit(1);
      const hit = anns?.[0];
      if (hit && (hit.t_end ?? 0) > tStart) {
        tEnd = hit.t_end;
        sectionTitle = hit.title;
      }
    }
    target = {
      kind: "video",
      id: video.id,
      title: video.title,
      channel: video.channel,
      youtubeId: video.youtube_id,
      tStart,
      tEnd,
      sectionTitle,
    };
  } else if (raw.kind === "youtube") {
    /* An arbitrary YouTube link. Only the URL and a readable title are kept;
       the embed is the public nocookie player. */
    const youtubeId = youtubeIdFromUrl(
      text(raw.youtubeId, 300) || text(raw.url, 300)
    );
    if (!youtubeId) {
      return NextResponse.json(
        { error: "That is not a recognisable YouTube link. Paste youtube.com/watch?v=…, youtu.be/… or a Shorts link." },
        { status: 400 }
      );
    }
    target = {
      kind: "youtube",
      id: youtubeId,
      title: text(raw.title, 140) || "A shared YouTube video",
      channel: text(raw.channel, 80) || "YouTube",
      youtubeId,
    };
  } else {
    const { data: article } = await admin
      .from("articles")
      .select("slug,title,subject_slug,topic_slug,body")
      .eq("slug", text(raw.id, 120))
      .maybeSingle();
    if (!article) return NextResponse.json({ error: "That article no longer exists." }, { status: 404 });
    topicSlug = article.topic_slug;
    const heading = text(raw.heading, 180);
    const quote = text(raw.quote, 400);
    /* a share may only point at prose that actually exists in the article */
    if (heading && !norm(article.body ?? "").includes(norm(heading))) {
      return NextResponse.json({ error: "That section could not be found in the article." }, { status: 400 });
    }
    if (quote && !norm(article.body ?? "").includes(norm(quote))) {
      return NextResponse.json({ error: "That highlight could not be found in the article." }, { status: 400 });
    }
    target = {
      kind: "article",
      id: article.slug,
      title: article.title,
      subject: article.subject_slug,
      heading: heading || undefined,
      quote: quote || undefined,
    };
  }

  const rawIds: unknown[] = Array.isArray(body?.questionIds) ? body.questionIds : [];
  const questionIds: string[] = [...new Set(rawIds.filter((id): id is string => typeof id === "string"))].slice(0, MAX_QUESTIONS);
  if (!questionIds.length) {
    return NextResponse.json({ error: "Attach at least one question." }, { status: 400 });
  }
  const rows = await loadQuestions(admin, questionIds);
  if (rows.length !== questionIds.length) {
    return NextResponse.json({ error: "One of those questions is no longer available." }, { status: 400 });
  }
  const offTopic = target.kind === "youtube" ? undefined : rows.find((q: any) => q.topic_slug !== topicSlug);
  if (offTopic) {
    return NextResponse.json({ error: "Attached questions must come from the same topic." }, { status: 400 });
  }

  const share: CollabShare = {
    token: newShareToken(),
    owner: user.id,
    fromName: safeDisplayName(user.email),
    target,
    questionIds,
    note: text(body?.note, 500) || undefined,
    recipient: text(body?.recipient, 120) || undefined,
    createdAt: new Date().toISOString(),
  };

  const { error } = await admin.from("events").insert({
    user_id: user.id,
    kind: COLLAB_SHARE_KIND,
    ref: JSON.stringify(share),
  });
  if (error) return NextResponse.json({ error: "The share could not be saved." }, { status: 500 });

  const url = new URL(`/ask/${share.token}`, req.nextUrl.origin).toString();
  return NextResponse.json({ share, url });
}

/* ----------------------------------------------------------------- respond */
async function respond(admin: Admin, body: any) {
  const token = text(body?.token, 64);
  const found = await loadShare(admin, token);
  if (!found) return NextResponse.json({ error: "This share link is not valid." }, { status: 404 });
  const { share } = found;

  const questionId = text(body?.questionId, 60);
  if (!share.questionIds.includes(questionId)) {
    return NextResponse.json({ error: "That question is not part of this share." }, { status: 400 });
  }
  const picked = text(body?.picked, 12);
  const name = text(body?.name, 40);
  if (!name || name.length < 2) return NextResponse.json({ error: "Add a name so the owner knows who answered." }, { status: 400 });
  const suppliedKey = text(body?.respondentKey, 64);
  const respondentKey = /^[a-zA-Z0-9_-]{8,64}$/.test(suppliedKey) ? suppliedKey : newShareToken();

  const { data: q } = await admin
    .from("questions")
    .select("id,answer,explanation,options")
    .eq("id", questionId)
    .maybeSingle();
  if (!q) return NextResponse.json({ error: "That question no longer exists." }, { status: 404 });
  const valid = (Array.isArray(q.options) ? q.options : []).some((o: any) => o.label === picked);
  if (!valid) return NextResponse.json({ error: "Pick one of the answer options." }, { status: 400 });

  const user = await whoAmI().catch(() => null);
  const response: CollabResponse = {
    token,
    questionId,
    picked,
    correct: picked === q.answer,
    name,
    respondentKey,
    userId: user?.id ?? null,
    createdAt: new Date().toISOString(),
  };
  const { error } = await admin.from("events").insert({
    user_id: user?.id ?? null,
    kind: COLLAB_RESPONSE_KIND,
    ref: JSON.stringify(response),
  });
  if (error) return NextResponse.json({ error: "The answer could not be saved. Try again." }, { status: 500 });

  return NextResponse.json({
    ok: true,
    correct: response.correct,
    answer: q.answer,
    explanation: q.explanation ?? "",
    respondentKey,
  });
}

/* --------------------------------------------------------------------- GET */
const NO_ADMIN_ERROR =
  "Collaboration needs the server service key (SUPABASE_SERVICE_ROLE_KEY), which this deployment has not been given yet.";

function adminOrNull(): Admin | null {
  try {
    return createAdminClient();
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const token = sp.get("token") ?? "";

  if (token) {
    const admin = adminOrNull();
    if (!admin) return NextResponse.json({ error: NO_ADMIN_ERROR }, { status: 503 });
    const found = await loadShare(admin, token);
    if (!found) return NextResponse.json({ error: "This share link has expired or is not valid." }, { status: 404 });
    const { share } = found;
    const user = await whoAmI().catch(() => null);
    const owner = Boolean(user && user.id === share.owner);

    let premium = false;
    if (user) {
      const { data: profile } = await admin
        .from("profiles")
        .select("is_premium")
        .eq("id", user.id)
        .maybeSingle();
      premium = hasPremiumAccess(profile, user);
    }
    const onPremiumShelf =
      (share.target.kind === "video" && isPremiumVideo(share.target.youtubeId)) ||
      (share.target.kind === "article" && isPremiumArticle(share.target.id));
    if (onPremiumShelf && !premium) {
      return NextResponse.json({
        share: { ...share, questionIds: [] },
        questions: [],
        summary: { respondents: 0, answers: 0, correct: 0, possible: 0 },
        gated: true,
        isOwner: owner,
      } satisfies CollabShareView);
    }

    const rows = await loadQuestions(admin, share.questionIds);
    const responses = owner ? await loadResponses(admin, token) : [];
    const view = await attachArticle(admin, share, buildView(share, rows, responses, owner));
    return NextResponse.json(view);
  }

  const mine = sp.get("mine");
  const target = sp.get("target") ?? "";
  if (sp.get("owner") || mine) {
    const user = await whoAmI().catch(() => null);
    if (!user) return NextResponse.json({ error: "Sign in to see the answers." }, { status: 401 });
    const admin = adminOrNull();
    if (!admin) return NextResponse.json({ error: NO_ADMIN_ERROR }, { status: 503 });

    const { data } = await admin
      .from("events")
      .select("ref,created_at")
      .eq("kind", COLLAB_SHARE_KIND)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(mine ? 20 : 12);

    const [kind, id] = target.includes(":") ? target.split(":", 2) : ["", ""];
    const shares = (data ?? [])
      .map((row: any) => parseShareRef(row.ref))
      .filter((s: CollabShare | null): s is CollabShare => Boolean(s))
      .filter((s: CollabShare) => (kind ? s.target.kind === kind && s.target.id === id : true));

    const views: CollabShareView[] = [];
    for (const share of shares) {
      const rows = await loadQuestions(admin, share.questionIds);
      const responses = await loadResponses(admin, share.token);
      const view = await attachArticle(admin, share, buildView(share, rows, responses, true));
      views.push(view);
    }
    return NextResponse.json({ shares: views });
  }

  return NextResponse.json({ error: "Nothing to load." }, { status: 400 });
}

/* -------------------------------------------------------------------- POST */
export async function POST(req: NextRequest) {
  const admin = adminOrNull();
  if (!admin) return NextResponse.json({ error: NO_ADMIN_ERROR }, { status: 503 });
  const body = await req.json().catch(() => null);
  const action = text(body?.action, 20);

  if (action === "respond") {
    try {
      return await respond(admin, body);
    } catch (error) {
      console.error("collab respond failed", error);
      return NextResponse.json({ error: "The answer could not be saved." }, { status: 500 });
    }
  }

  if (action === "create") {
    const user = await whoAmI();
    if (!user) return NextResponse.json({ error: "Sign in before sharing questions." }, { status: 401 });
    try {
      return await createShare(req, admin, user, body);
    } catch (error) {
      console.error("collab create failed", error);
      return NextResponse.json({ error: "The share could not be created." }, { status: 500 });
    }
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
