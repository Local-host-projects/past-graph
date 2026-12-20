import type { Metadata } from "next";
import ClubsIndex from "@/components/ClubsIndex";
import { listClubGroups } from "@/lib/clubs-server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Clubs — pick a topic, join the group, race to solve it | Past Graph",
  description:
    "Topic clubs built from the question bank. Join a group for a topic, talk in its thread, attach notes and videos, tag questions from the feed, race to solve them and draw on the shared whiteboard.",
};

export default async function ClubsPage() {
  const { groups, source } = await listClubGroups();
  const totalQuestions = groups.reduce((n, g) => n + g.count, 0);
  const totalTopics = groups.length;

  return (
    <div className="cg-page">
      <header className="cg-head">
        <p className="cg-kicker">Past Graph · Clubs</p>
        <h1 className="cg-title">Pick a topic. Join its group. Race to solve it.</h1>
        <p className="cg-sub">
          Every group starts from real questions in the bank. Join the thread, attach a note, video or question,
          tag questions from the feed into the group, then race to solve them on the board.
        </p>
        <div className="cg-stats" aria-label="Club totals">
          <span><strong>{totalTopics}</strong> topic groups</span>
          <span><strong>{totalQuestions.toLocaleString()}</strong> questions</span>
          <span><strong>4</strong> tools in every group</span>
        </div>
      </header>

      {source === "fallback" ? (
        <p className="cg-notice" role="status">
          The question bank is slow to respond, so this is a starter list of topics. Opening a group still reads live questions.
        </p>
      ) : null}

      <ClubsIndex groups={groups} />
    </div>
  );
}
