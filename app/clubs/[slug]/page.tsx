import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ClubWorkspace from "@/components/ClubWorkspace";
import LiteratureReader from "@/components/LiteratureReader";
import {
  buildGoalClub,
  findClubGroup,
  getCompleteTopicQuestions,
} from "@/lib/clubs-server";
import { isGoalSlug, type GoalClubGroup } from "@/lib/goal-clubs";
import type { ClubGroup } from "@/lib/clubs";
import { literatureText } from "@/lib/literature";
import { READING_CIRCLES } from "@/lib/literature-circles";
import { loadLiteratureCheckpoints } from "@/lib/literature-data";
import "../../literature/literature.css";
import "../goal.css";
import "../workspace.css";

type Params = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;

  const circle = READING_CIRCLES[slug];
  if (circle) {
    const text = literatureText(circle.literature);
    if (!text) return { title: "Reading circle not found — Past Graph" };
    return {
      title: `${circle.title} — notes and checkpoints | Past Graph`,
      description: `${circle.kicker}. ${circle.note}`,
    };
  }

  if (isGoalSlug(slug)) {
    const build = await buildGoalClub(slug).catch(() => null);
    if (!build) return { title: "Goal club not found — Past Graph" };
    return {
      title: `${build.goal.title} — goal club | Past Graph`,
      description: `A prompt-built practice club: ${build.goal.topics
        .map((t) => t.topicName)
        .join(", ")} — ${build.questions.length} blended questions in its own feed, plus a club chat room.`,
    };
  }

  const group = await findClubGroup(slug);
  if (!group) return { title: "Topic group not found — Past Graph" };
  return {
    title: `${group.topicName} — ${group.subjectName} club | Past Graph`,
    description: `Join the ${group.topicName} topic club: a club feed of ${group.subjectName} questions plus a separate club chat to talk it through, share voice notes and tag questions.`,
  };
}

export default async function ClubGroupPage({ params }: Params) {
  const { slug } = await params;

  /* Reading circles (book clubs) render their literature notes + checkpoints
     directly at their club URL, so shared circle links return 200. */
  const circle = READING_CIRCLES[slug];
  if (circle) {
    const text = literatureText(circle.literature);
    if (!text) notFound();
    const checkpoints = await loadLiteratureCheckpoints(circle.literature);
    return (
      <LiteratureReader
        text={text}
        checkpoints={checkpoints}
        circle={{
          slug: circle.slug,
          title: circle.title,
          kicker: circle.kicker,
          window: circle.window,
          note: circle.note,
          literature: circle.literature,
        }}
        isCurrent={circle.literature === "wounds-to-wings"}
      />
    );
  }

  if (isGoalSlug(slug)) {
    const build = await buildGoalClub(slug).catch(() => null);
    if (!build) notFound();
    return (
      <ClubWorkspace
        key={build.group.slug}
        slug={slug}
        initialGroup={build.group}
        goal={build.goal}
        initialQuestions={build.questions}
        mode="goal"
      />
    );
  }

  const group = await findClubGroup(slug);
  if (!group) notFound();
  const questions = await getCompleteTopicQuestions(group.subject, group.topic, 24).catch(() => []);
  /* Topic clubs share the exact same shell as goal clubs: its own Chat tab
     and its own Feed tab of complete questions. */
  const topicGoal: GoalClubGroup = {
    slug: group.slug,
    title: group.topicName,
    prompt: `${group.subjectName} · single topic room`,
    tokens: [],
    topics: [
      {
        key: `${group.subject}|${group.topic}`,
        subject: group.subject,
        subjectName: group.subjectName,
        topic: group.topic,
        topicName: group.topicName,
        count: group.count,
        matched: [],
      },
    ],
    questionCount: group.count,
    blendedCount: questions.length,
  };
  return (
    <ClubWorkspace
      key={group.slug}
      slug={group.slug}
      initialGroup={group}
      goal={topicGoal}
      initialQuestions={questions}
      mode="topic"
    />
  );
}
