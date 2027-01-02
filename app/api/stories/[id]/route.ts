import { NextResponse } from "next/server";
import { storyById, storySummaryById } from "@/lib/stories";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const story = storyById(id);
  if (!story) return NextResponse.json({ error: "Story not found." }, { status: 404 });
  return NextResponse.json(
    { story, summary: storySummaryById(id) },
    { headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } }
  );
}
