/**
 * POST /api/clubs/create — prompt -> shareable goal club.
 *
 * Body: { prompt: string }
 * Returns the new club's shareable slug, derived topics and its complete
 * blended question playlist. Nothing needs an account or a service key: the
 * slug (`goal--<words>--<hash>`) carries the prompt words so the same link
 * rebuilds the same club on any device.
 */
import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/ai";
import { createGoalClub } from "@/lib/clubs-server";
import { promptTokens } from "@/lib/goal-clubs";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "anon";
  if (!rateLimit(`club-create:${ip}`, 20, 60_000)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  let body: { prompt?: unknown };
  try {
    body = (await req.json()) as { prompt?: unknown };
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const prompt =
    typeof body?.prompt === "string" ? body.prompt.replace(/\s+/g, " ").trim().slice(0, 240) : "";
  if (!prompt) return NextResponse.json({ error: "prompt_required" }, { status: 400 });
  if (!promptTokens(prompt).length) {
    return NextResponse.json({ error: "prompt_too_generic" }, { status: 400 });
  }

  let build;
  try {
    build = await createGoalClub(prompt);
  } catch {
    return NextResponse.json({ error: "clubs_unavailable" }, { status: 503 });
  }
  if (!build) {
    return NextResponse.json({ error: "no_match", prompt }, { status: 422 });
  }
  if (!build.questions.length) {
    /* Topics matched but the question bank could not be read — do not hand
       back an empty club and pretend it was built. */
    return NextResponse.json({ error: "bank_unavailable" }, { status: 503 });
  }

  /* Keep the answer key out of the creation preview? No — the creator lands
     on the club feed, where each question explains itself. The public share
     payload is the same data the room GET returns. */
  return NextResponse.json({
    ok: true,
    slug: build.group.slug,
    url: `/clubs/${build.group.slug}`,
    group: build.group,
    goal: build.goal,
    questions: build.questions,
  });
}
