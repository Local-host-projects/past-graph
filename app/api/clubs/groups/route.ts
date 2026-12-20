import { NextResponse } from "next/server";
import { listClubGroups } from "@/lib/clubs-server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const subject = (sp.get("subject") ?? "").trim();
  const topic = (sp.get("topic") ?? "").trim();
  const { groups, source } = await listClubGroups();
  const filtered = groups.filter(
    (g) => (!subject || g.subject === subject) && (!topic || g.topic === topic)
  );
  // Put the exact topic first, then the rest of the subject by size.
  const sorted = [...filtered].sort((a, b) => {
    const ax = a.topic === topic ? 0 : 1;
    const bx = b.topic === topic ? 0 : 1;
    if (ax !== bx) return ax - bx;
    return b.count - a.count || a.topicName.localeCompare(b.topicName);
  });
  return NextResponse.json({ ok: true, groups: sorted, source });
}
