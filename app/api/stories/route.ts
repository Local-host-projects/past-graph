import { NextRequest, NextResponse } from "next/server";
import { storySummaries } from "@/lib/stories";

/** GET /api/stories?subject=<slug> - summaries only, safe to cache. */
export function GET(req: NextRequest) {
  const subject = req.nextUrl.searchParams.get("subject");
  const stories = storySummaries(subject);
  return NextResponse.json(
    { stories, total: stories.length },
    { headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } }
  );
}
