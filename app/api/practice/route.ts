/**
 * /api/practice — server-owned paper bank reads.
 *
 * The practice UI used to query Supabase straight from the browser. A slow or
 * failed request resolved to `[]` and looked exactly like an empty paper, so
 * "Sit this paper" silently dropped the student back on the entry screen.
 * Serving the reads here gives one timeout, one error shape, and a service-role
 * fallback when the publishable key is throttled or RLS is misconfigured.
 */
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";

export const dynamic = "force-dynamic";

async function reader() {
  try {
    return createAdminClient();
  } catch {
    return await createClient();
  }
}

function clean(value: string | null) {
  return String(value ?? "").trim();
}

/* Upstream REST occasionally drops or stalls a request. Give each attempt a
   hard ceiling and retry with a short backoff instead of turning a blip into a
   500 (worst case ~28s, inside the client's 35s budget). */
const ATTEMPT_MS = 9000;
const ATTEMPTS = 3;

async function read<T>(
  label: string,
  run: (signal: AbortSignal) => PromiseLike<{ data: T | null; error: { message: string } | null }>
): Promise<T | null> {
  let last = "";
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const { data, error } = await run(AbortSignal.timeout(ATTEMPT_MS));
      if (!error) return data;
      last = error.message;
    } catch (err) {
      last = err instanceof Error ? err.message : String(err);
    }
    if (attempt < ATTEMPTS) await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
  }
  throw new Error(`${label}: ${last || "paper bank unavailable"}`);
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;

  try {
    const sb = await reader();

    if (sp.get("counts") === "1") {
      const counts: Record<string, number> = {};
      const yearSets: Record<string, Set<number>> = {};
      const PAGE = 1000;
      for (let from = 0; from < 50000; from += PAGE) {
        const rows =
          (await read<{ subject_slug: string; year: number }[]>("question index", (signal) =>
            sb
              .from("questions")
              .select("subject_slug,year")
              .order("id")
              .range(from, from + PAGE - 1)
              .abortSignal(signal)
          )) ?? [];
        for (const row of rows) {
          counts[row.subject_slug] = (counts[row.subject_slug] ?? 0) + 1;
          const y = Number(row.year);
          if (Number.isFinite(y)) {
            (yearSets[row.subject_slug] ??= new Set<number>()).add(y);
          }
        }
        if (rows.length < PAGE) break;
      }
      const yearsBySubject: Record<string, number[]> = {};
      for (const [slug, set] of Object.entries(yearSets)) {
        yearsBySubject[slug] = [...set].sort((a, b) => a - b);
      }
      const subjectRows =
        (await read<unknown[]>("subjects", (signal) =>
          sb.from("subjects").select("*").order("name").abortSignal(signal)
        )) ?? [];
      return NextResponse.json({ counts, subjects: subjectRows, yearsBySubject });
    }

    if (sp.get("mock") === "1") {
      const year = Number(sp.get("year"));
      const chosen = clean(sp.get("subjects"))
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10);
      if (!Number.isFinite(year) || !chosen.length) {
        return NextResponse.json({ error: "year and subjects are required" }, { status: 400 });
      }
      const rows =
        (await read<unknown[]>("mock", (signal) =>
          sb.from("questions").select("*").eq("year", year).in("subject_slug", chosen).abortSignal(signal)
        )) ?? [];
      return NextResponse.json({ questions: rows });
    }

    if (sp.get("wander") === "1") {
      const subject = clean(sp.get("subject"));
      if (!subject) return NextResponse.json({ error: "subject is required" }, { status: 400 });
      const [topics, questions] = await Promise.all([
        read<unknown[]>("topics", (signal) =>
          sb.from("topics").select("*").eq("subject_slug", subject).order("name").abortSignal(signal)
        ),
        read<unknown[]>("questions", (signal) =>
          sb
            .from("questions")
            .select("*")
            .eq("subject_slug", subject)
            .order("year", { ascending: false })
            .order("qnum")
            .abortSignal(signal)
        ),
      ]);
      return NextResponse.json({ topics: topics ?? [], questions: questions ?? [] });
    }

    const subject = clean(sp.get("subject"));
    const year = Number(sp.get("year"));
    if (!subject || !Number.isFinite(year)) {
      return NextResponse.json({ error: "subject and year are required" }, { status: 400 });
    }
    const rows =
      (await read<unknown[]>("paper", (signal) =>
        sb
          .from("questions")
          .select("*")
          .eq("subject_slug", subject)
          .eq("year", year)
          .order("qnum")
          .abortSignal(signal)
      )) ?? [];
    const sorted = rows.slice().sort(
      (a, b) => Number((a as { qnum?: number }).qnum ?? 0) - Number((b as { qnum?: number }).qnum ?? 0)
    );
    return NextResponse.json({ questions: sorted });
  } catch (err) {
    const message = err instanceof Error ? err.message : "paper bank unavailable";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
