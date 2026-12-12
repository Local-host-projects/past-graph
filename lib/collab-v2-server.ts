import type { createAdminClient } from "@/utils/supabase/admin";
import { articleSections } from "@/lib/connections";
import { isPremiumArticle, isPremiumVideo } from "@/lib/premium-content";
import {
  COLLAB_V2_ANSWER_KIND,
  COLLAB_V2_SHARE_KIND,
  COLLAB_V2_STATE_KIND,
  parseAnswerV2Ref,
  parseShareV2Ref,
  totalQuestions,
  type CollabV2AnchorView,
  type CollabV2Answer,
  type CollabV2AnswerView,
  type CollabV2QuestionView,
  type CollabV2Share,
  type CollabV2ShareView,
} from "@/lib/collab-v2";

type Admin = ReturnType<typeof createAdminClient>;

export type ShareRow = { id: string; user_id: string | null; ref: string; created_at: string };

export async function loadShare(admin: Admin, token: string): Promise<{ share: CollabV2Share; row: ShareRow } | null> {
  const { data } = await admin
    .from("events")
    .select("id,user_id,ref,created_at")
    .eq("kind", COLLAB_V2_SHARE_KIND)
    .like("ref", `%"token":"${token}"%`)
    .order("created_at", { ascending: false })
    .limit(1);
  const row = data?.[0] as ShareRow | undefined;
  if (!row) return null;
  const share = parseShareV2Ref(row.ref);
  if (!share || share.token !== token) return null;

  const { data: states } = await admin
    .from("events")
    .select("ref")
    .eq("kind", COLLAB_V2_STATE_KIND)
    .like("ref", `%"token":"${token}"%`)
    .order("created_at", { ascending: false })
    .limit(1);
  const stateRef = states?.[0]?.ref;
  if (stateRef) {
    try {
      const state = JSON.parse(stateRef) as { status?: "open" | "closed" };
      if (state.status === "open" || state.status === "closed") share.status = state.status;
    } catch {
      /* the share itself is still valid */
    }
  }
  return { share, row };
}

export async function loadAnswers(admin: Admin, token: string): Promise<CollabV2Answer[]> {
  const { data } = await admin
    .from("events")
    .select("ref")
    .eq("kind", COLLAB_V2_ANSWER_KIND)
    .like("ref", `%"token":"${token}"%`)
    .order("created_at", { ascending: true });
  return (data ?? [])
    .map((row: { ref?: string }) => parseAnswerV2Ref(row.ref))
    .filter((answer: CollabV2Answer | null): answer is CollabV2Answer => Boolean(answer));
}

export async function loadQuestions(admin: Admin, ids: string[]) {
  if (!ids.length) return new Map<string, any>();
  const { data } = await admin
    .from("questions")
    .select("id,stem,options,year,qnum,topic_slug,is_free,answer,explanation")
    .in("id", ids);
  return new Map<string, any>((data ?? []).map((question: any) => [question.id, question]));
}

function questionView(
  q: any,
  owner: boolean,
  responses?: CollabV2AnswerView[],
  mine?: CollabV2Answer
): CollabV2QuestionView {
  const view: CollabV2QuestionView = {
    id: q.id,
    stem: q.stem,
    options: Array.isArray(q.options) ? q.options : [],
    year: q.year,
    qnum: q.qnum,
    topic_slug: q.topic_slug,
    is_free: q.is_free,
  };
  if (owner) {
    view.answer = q.answer;
    view.explanation = q.explanation ?? "";
    view.responses = responses ?? [];
  }
  if (mine) {
    view.mine = {
      picked: mine.picked,
      correct: mine.correct,
      answer: q.answer ?? "",
      explanation: q.explanation ?? "",
      revision: mine.revision,
      createdAt: mine.createdAt,
    };
  }
  return view;
}

export function latestAnswers(answers: CollabV2Answer[]): CollabV2Answer[] {
  const latest = new Map<string, CollabV2Answer>();
  for (const answer of answers) {
    latest.set(`${answer.respondentKey}::${answer.anchorId}::${answer.questionId}`, answer);
  }
  return [...latest.values()];
}

export function buildView(
  share: CollabV2Share,
  questions: Map<string, any>,
  answers: CollabV2Answer[],
  owner: boolean,
  mineKey?: string
): CollabV2ShareView {
  const latest = latestAnswers(answers);
  const respondents = new Set(latest.map((answer) => answer.respondentKey)).size;
  const grouped = new Map<string, CollabV2AnswerView[]>();
  const mineByQuestion = new Map<string, CollabV2Answer>();
  for (const answer of latest) {
    const key = `${answer.anchorId}::${answer.questionId}`;
    const list = grouped.get(key) ?? [];
    list.push({
      name: answer.name,
      respondentKey: answer.respondentKey,
      picked: answer.picked,
      correct: answer.correct,
      revision: answer.revision,
      createdAt: answer.createdAt,
    });
    grouped.set(key, list);
    if (mineKey && answer.respondentKey === mineKey) mineByQuestion.set(key, answer);
  }

  const anchors: CollabV2AnchorView[] = share.anchors.map((anchor) => ({
    id: anchor.id,
    kind: anchor.kind,
    label: anchor.label,
    quote: anchor.quote,
    prefix: anchor.prefix,
    suffix: anchor.suffix,
    heading: anchor.heading,
    blockIndex: anchor.blockIndex,
    tStart: anchor.tStart,
    tEnd: anchor.tEnd,
    questions: anchor.questionIds
      .map((id) => questions.get(id))
      .filter(Boolean)
      .map((q) =>
        questionView(
          q,
          owner,
          grouped.get(`${anchor.id}::${q.id}`),
          mineByQuestion.get(`${anchor.id}::${q.id}`)
        )
      ),
  }));

  const mineAnswers = [...mineByQuestion.values()];
  return {
    share,
    anchors,
    targetTitle: share.target.title,
    summary: {
      respondents: owner ? respondents : mineAnswers.length ? 1 : 0,
      answers: owner ? latest.length : mineAnswers.length,
      correct: owner
        ? latest.filter((answer) => answer.correct).length
        : mineAnswers.filter((answer) => answer.correct).length,
      possible: totalQuestions(share),
    },
    isOwner: owner,
  };
}

export async function attachArticle(admin: Admin, share: CollabV2Share, view: CollabV2ShareView) {
  if (share.target.kind !== "article") return view;
  const { data } = await admin
    .from("articles")
    .select("slug,title,body,subject_slug")
    .eq("slug", share.target.id)
    .maybeSingle();
  if (!data) return view;
  return {
    ...view,
    article: {
      title: data.title,
      body: data.body ?? "",
      subject: data.subject_slug ?? share.target.subject,
    },
  };
}

export async function isGated(
  admin: Admin,
  share: CollabV2Share,
  premium: boolean
): Promise<boolean> {
  void admin;
  if (premium) return false;
  if (share.target.kind === "article" && isPremiumArticle(share.target.id)) return true;
  if (share.target.kind === "video" && isPremiumVideo(share.target.youtubeId)) return true;
  if (share.target.kind === "youtube") return false;
  return false;
}

/** Build a compact results payload for the owner inbox. */
export function buildResults(share: CollabV2Share, view: CollabV2ShareView) {
  const answers = view.anchors.flatMap((anchor) =>
    anchor.questions.flatMap((question) =>
      (question.responses ?? []).map((response) => ({ ...response, anchorId: anchor.id, questionId: question.id }))
    )
  );
  const byPerson = new Map<
    string,
    { key: string; name: string; answered: number; correct: number; total: number; lastAt: string }
  >();
  for (const answer of answers) {
    const current = byPerson.get(answer.respondentKey) ?? {
      key: answer.respondentKey,
      name: answer.name,
      answered: 0,
      correct: 0,
      total: view.summary.possible,
      lastAt: answer.createdAt,
    };
    current.answered += 1;
    if (answer.correct) current.correct += 1;
    if (answer.createdAt > current.lastAt) current.lastAt = answer.createdAt;
    current.name = answer.name;
    byPerson.set(answer.respondentKey, current);
  }
  return {
    share,
    targetTitle: view.targetTitle,
    anchors: view.anchors,
    respondents: [...byPerson.values()].sort((a, b) => b.lastAt.localeCompare(a.lastAt)),
    summary: view.summary,
  };
}

/** Owner list: shares plus the latest state, without every answer body. */
export async function loadOwnerShares(admin: Admin, userId: string) {
  const { data } = await admin
    .from("events")
    .select("ref,created_at")
    .eq("kind", COLLAB_V2_SHARE_KIND)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  const shares = (data ?? [])
    .map((row: { ref?: string }) => parseShareV2Ref(row.ref))
    .filter((share: CollabV2Share | null): share is CollabV2Share => Boolean(share));

  const { data: stateRows } = await admin
    .from("events")
    .select("ref")
    .eq("kind", COLLAB_V2_STATE_KIND)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  const states = new Map<string, "open" | "closed">();
  for (const row of stateRows ?? []) {
    try {
      const state = JSON.parse((row as { ref: string }).ref) as { token?: string; status?: "open" | "closed" };
      if (state.token && (state.status === "open" || state.status === "closed") && !states.has(state.token)) {
        states.set(state.token, state.status);
      }
    } catch {
      /* ignore malformed state rows */
    }
  }
  for (const share of shares) {
    const status = states.get(share.token);
    if (status) share.status = status;
  }

  const out = [];
  for (const share of shares) {
    const answers = await loadAnswers(admin, share.token);
    const questions = await loadQuestions(admin, [...new Set(share.anchors.flatMap((a) => a.questionIds))]);
    const view = buildView(share, questions, answers, true);
    out.push({
      share,
      targetTitle: share.target.title,
      summary: view.summary,
      anchors: share.anchors.map((anchor) => ({
        id: anchor.id,
        label: anchor.label,
        kind: anchor.kind,
        questions: anchor.questionIds.length,
      })),
    });
  }
  return out;
}

/** The article headings a composer can offer without loading the full prose. */
export function articleSectionLabels(body: string) {
  return articleSections(body).map((section) => ({
    heading: section.heading,
    preview: section.body.replace(/[#*_]/g, "").replace(/\s+/g, " ").trim().slice(0, 180),
  }));
}
