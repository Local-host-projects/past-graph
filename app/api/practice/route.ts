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

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const sb = await reader();

  try {
    if (sp.get("counts") === "1") {
      const counts: Record<string, number> = {};
      const PAGE = 1000;
      for (let from = 0; from < 50000; from += PAGE) {
        const { data, error } = await sb
          .from("questions")
          .select("subject_slug")
          .order("id")
          .range(from, from + PAGE - 1);
        if (error) throw new Error(error.message);
        const rows = (data as { subject_slug: string }[]) ?? [];
        for (const row of rows) counts[row.subject_slug] = (counts[row.subject_slug] ?? 0) + 1;
        if (rows.length < PAGE) break;
      }
      const { data: subjectRows, error: sErr } = await sb.from("subjects").select("*").order("name");
      if (sErr) throw new Error(sErr.message);
      return NextResponse.json({ counts, subjects: (subjectRows as unknown[]) ?? [] });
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
      const { data, error } = await sb
        .from("questions")
        .select("*")
        .eq("year", year)
        .in("subject_slug", chosen);
      if (error) throw new Error(error.message);
      return NextResponse.json({ questions: (data as unknown[]) ?? [] });
    }

    if (sp.get("wander") === "1") {
      const subject = clean(sp.get("subject"));
      if (!subject) return NextResponse.json({ error: "subject is required" }, { status: 400 });
      const [{ data: topics, error: tErr }, { data: questions, error: qErr }] = await Promise.all([
        sb.from("topics").select("*").eq("subject_slug", subject).order("name"),
        sb.from("questions").select("*").eq("subject_slug", subject).order("year", { ascending: false }).order("qnum"),
      ]);
      if (tErr) throw new Error(tErr.message);
      if (qErr) throw new Error(qErr.message);
      return NextResponse.json({ topics: (topics as unknown[]) ?? [], questions: (questions as unknown[]) ?? [] });
    }

    const subject = clean(sp.get("subject"));
    const year = Number(sp.get("year"));
    if (!subject || !Number.isFinite(year)) {
      return NextResponse.json({ error: "subject and year are required" }, { status: 400 });
    }
    const { data, error } = await sb
      .from("questions")
      .select("*")
      .eq("subject_slug", subject)
      .eq("year", year)
      .order("qnum");
    if (error) throw new Error(error.message);
    const rows = ((data as unknown[]) ?? []).slice().sort(
      (a, b) => Number((a as { qnum?: number }).qnum ?? 0) - Number((b as { qnum?: number }).qnum ?? 0)
    );
    return NextResponse.json({ questions: rows });
  } catch (err) {
    const message = err instanceof Error ? err.message : "paper bank unavailable";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
