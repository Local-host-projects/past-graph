/**
 * /api/admin — the owner console for content, users and entitlements.
 *
 * Access is the environment allowlist from `lib/entitlements.ts`; there is no
 * `is_admin` column in the live schema. Reads use the service-role client only
 * after the caller is verified as an admin. Every write appends an
 * `events` row with kind = "admin_action" and a JSON ref, so the panel has an
 * audit trail without a migration.
 *
 * GET            summary + growth series + feature catalogue + recent audit
 * GET   ?q=      user lookup by exact UUID or email fragment
 * POST  {action} grant | revoke | self_grant | question_tier
 *                feature_flag | feature_video | feature_video_remove
 */
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { isAdminIdentity } from "@/lib/entitlements";
import { grantPremium } from "@/lib/premium";
import { featureById, youtubeIdFromUrl } from "@/lib/features";
import {
  readFeatureCatalogue,
  writeFeatureFlag,
  writeFeatureVideo,
} from "@/lib/features-server";
import type {
  AdminAuditRow,
  AdminGrowth,
  AdminSeriesPoint,
  AdminSummary,
  AdminUser,
} from "@/lib/admin";

export const dynamic = "force-dynamic";

type ProfileRow = {
  id: string;
  email: string | null;
  is_premium: boolean | null;
  premium_until: string | null;
  created_at: string | null;
};

type AuditRef = {
  action?: string;
  target?: string;
  detail?: string;
  actorEmail?: string | null;
};

type EventRow = {
  user_id: string | null;
  kind: string;
  ref: string | null;
  created_at: string;
};

type AttemptRow = {
  user_id: string;
  correct: boolean;
  created_at: string;
};

type PaymentRow = {
  amount: number | null;
  status: string;
  created_at: string;
};

async function requireAdmin() {
  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth?.user) return { error: NextResponse.json({ error: "signed_out" }, { status: 401 }) };
  if (!isAdminIdentity(auth.user)) {
    return { error: NextResponse.json({ error: "not_admin" }, { status: 403 }) };
  }
  return { user: auth.user };
}

function serviceClient() {
  try {
    return createAdminClient();
  } catch {
    return null;
  }
}

function mapUser(row: ProfileRow): AdminUser {
  return {
    id: row.id,
    email: row.email ?? null,
    is_premium: Boolean(row.is_premium),
    premium_until: row.premium_until ?? null,
    created_at: row.created_at ?? null,
  };
}

function auditRow(row: { ref: string; created_at: string }): AdminAuditRow | null {
  try {
    const value = JSON.parse(row.ref) as AuditRef;
    return {
      at: row.created_at,
      actor: value.actorEmail ?? "admin",
      action: value.action ?? "unknown",
      target: value.target ?? "",
      detail: value.detail,
    };
  } catch {
    return null;
  }
}

async function audit(
  admin: ReturnType<typeof createAdminClient>,
  actor: { id: string; email?: string | null },
  action: string,
  target: string,
  detail?: string
) {
  const ref = JSON.stringify({
    action,
    target,
    detail,
    actorEmail: actor.email ?? null,
    at: new Date().toISOString(),
  });
  await admin.from("events").insert({ user_id: actor.id, kind: "admin_action", ref });
}

async function findProfile(admin: ReturnType<typeof createAdminClient>, userId: string, email?: string | null) {
  const { data } = await admin
    .from("profiles")
    .select("id,email,is_premium,premium_until,created_at")
    .eq("id", userId)
    .maybeSingle();
  if (data) return data as ProfileRow;
  if (email) {
    await admin.from("profiles").upsert({ id: userId, email }, { onConflict: "id", ignoreDuplicates: true });
    const { data: created } = await admin
      .from("profiles")
      .select("id,email,is_premium,premium_until,created_at")
      .eq("id", userId)
      .maybeSingle();
    if (created) return created as ProfileRow;
  }
  return null;
}

const SERIES_DAYS = 30;

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function dayLabel(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en", { month: "short", day: "numeric" });
}

function secondsFromRef(ref: string | null): number {
  if (!ref) return 0;
  try {
    const value = JSON.parse(ref) as { seconds?: unknown };
    const n = Number(value.seconds);
    return Number.isFinite(n) ? Math.max(0, Math.min(3600, n)) : 0;
  } catch {
    return 0;
  }
}

async function buildGrowth(
  admin: ReturnType<typeof createAdminClient>,
  counts: AdminSummary["counts"],
  premiumProfiles: number
): Promise<AdminGrowth> {
  const now = new Date();
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (SERIES_DAYS - 1)));
  const fromIso = from.toISOString();
  const soonIso = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const [
    { data: profileData },
    { data: eventData },
    { data: attemptData },
    { data: paymentData },
    { data: allPaymentData },
    { count: pendingPayments },
    { count: expiringSoon },
    { data: recentEventData },
  ] = await Promise.all([
    admin.from("profiles").select("id,created_at").gte("created_at", fromIso).limit(6000),
    admin
      .from("events")
      .select("user_id,kind,ref,created_at")
      .gte("created_at", fromIso)
      .order("created_at", { ascending: false })
      .limit(12000),
    admin
      .from("attempts")
      .select("user_id,correct,created_at")
      .gte("created_at", fromIso)
      .order("created_at", { ascending: false })
      .limit(12000),
    admin
      .from("payments")
      .select("amount,status,created_at")
      .gte("created_at", fromIso)
      .limit(4000),
    admin.from("payments").select("amount,status").eq("status", "success").limit(6000),
    admin.from("payments").select("*", { count: "exact", head: true }).eq("status", "pending"),
    admin
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("is_premium", true)
      .gte("premium_until", now.toISOString())
      .lte("premium_until", soonIso),
    admin
      .from("events")
      .select("user_id,kind,created_at")
      .order("created_at", { ascending: false })
      .limit(14),
  ]);

  const days: string[] = [];
  for (let i = SERIES_DAYS - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    days.push(dayKey(d));
  }
  type Bucket = {
    signups: number;
    active: Set<string>;
    attempts: number;
    correct: number;
    attemptsByUser: Set<string>;
    revenue: number;
    minutes: number;
  };
  const buckets = new Map<string, Bucket>();
  for (const key of days) {
    buckets.set(key, {
      signups: 0,
      active: new Set(),
      attempts: 0,
      correct: 0,
      attemptsByUser: new Set(),
      revenue: 0,
      minutes: 0,
    });
  }
  const bucketFor = (iso: string) => buckets.get(iso.slice(0, 10));

  for (const row of (profileData as { id: string; created_at: string | null }[]) ?? []) {
    if (!row.created_at) continue;
    const bucket = bucketFor(row.created_at);
    if (bucket) bucket.signups += 1;
  }

  const eventKinds = new Map<string, number>();
  let totalSeconds = 0;
  const allActive = new Set<string>();
  for (const row of (eventData as EventRow[]) ?? []) {
    eventKinds.set(row.kind, (eventKinds.get(row.kind) ?? 0) + 1);
    const bucket = bucketFor(row.created_at);
    if (!bucket) continue;
    if (row.user_id) {
      bucket.active.add(row.user_id);
      allActive.add(row.user_id);
    }
    if (row.kind === "activity") {
      const seconds = secondsFromRef(row.ref);
      bucket.minutes += seconds / 60;
      totalSeconds += seconds;
    }
  }

  const attemptActive = new Set<string>();
  for (const row of (attemptData as AttemptRow[]) ?? []) {
    const bucket = bucketFor(row.created_at);
    if (!bucket) continue;
    bucket.attempts += 1;
    if (row.correct) bucket.correct += 1;
    bucket.active.add(row.user_id);
    bucket.attemptsByUser.add(row.user_id);
    allActive.add(row.user_id);
    attemptActive.add(row.user_id);
  }

  for (const row of (paymentData as PaymentRow[]) ?? []) {
    if (row.status !== "success") continue;
    const bucket = bucketFor(row.created_at);
    if (bucket) bucket.revenue += Number(row.amount) || 0;
  }

  const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0);

  const build = (pick: (bucket: Bucket) => number, secondary?: (bucket: Bucket) => number): AdminSeriesPoint[] =>
    days.map((key) => {
      const bucket = buckets.get(key)!;
      return {
        date: key,
        label: dayLabel(key),
        value: pick(bucket),
        secondary: secondary ? secondary(bucket) : null,
      };
    });

  const series = {
    signups: build((b) => b.signups),
    active: build((b) => b.active.size),
    attempts: build((b) => b.attempts),
    accuracy: build((b) => pct(b.correct, b.attempts), (b) => b.attempts),
    revenue: build((b) => b.revenue),
  };

  const totalQuestions = ((attemptData as AttemptRow[]) ?? []).length;
  const totalCorrect = ((attemptData as AttemptRow[]) ?? []).filter((row) => row.correct).length;
  const totalRevenue = ((allPaymentData as PaymentRow[]) ?? []).reduce(
    (sum, row) => sum + (row.status === "success" ? Number(row.amount) || 0 : 0),
    0
  );

  return {
    rangeDays: SERIES_DAYS,
    since: fromIso,
    series,
    funnel: {
      totalUsers: counts.profiles,
      activeUsers: allActive.size,
      activatedUsers: attemptActive.size,
      premiumUsers: premiumProfiles,
      conversionPct: pct(premiumProfiles, counts.profiles),
      newUsers: ((profileData as { id: string }[]) ?? []).length,
      questions: totalQuestions,
      correct: totalCorrect,
      accuracy: pct(totalCorrect, totalQuestions),
      minutes: Math.round(totalSeconds / 60),
      pendingPayments: pendingPayments ?? 0,
      revenue: totalRevenue,
      expiringSoon: expiringSoon ?? 0,
    },
    eventKinds: [...eventKinds.entries()]
      .map(([kind, count]) => ({ kind, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12),
    recentActivity: ((recentEventData as { user_id: string | null; kind: string; created_at: string }[]) ?? []).map(
      (row) => ({
        kind: row.kind,
        at: row.created_at,
        user: row.user_id ? row.user_id.slice(0, 8) : null,
      })
    ),
  };
}

export async function GET(req: NextRequest) {
  const gate = await requireAdmin();
  if ("error" in gate) return gate.error;
  const user = gate.user;
  const admin = serviceClient();
  if (!admin) return NextResponse.json({ error: "service_role_missing" }, { status: 503 });

  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (q) {
    const select = "id,email,is_premium,premium_until,created_at";
    let rows: ProfileRow[] = [];
    if (/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(q)) {
      const { data } = await admin.from("profiles").select(select).eq("id", q).limit(1);
      rows = (data as ProfileRow[]) ?? [];
    } else {
      const needle = q.replace(/[%_]/g, "").slice(0, 120);
      if (needle) {
        const { data } = await admin
          .from("profiles")
          .select(select)
          .ilike("email", `%${needle}%`)
          .order("created_at", { ascending: false })
          .limit(12);
        rows = (data as ProfileRow[]) ?? [];
      }
    }
    return NextResponse.json({ users: rows.map(mapUser) });
  }

  const tables = [
    "questions",
    "subjects",
    "topics",
    "videos",
    "articles",
    "sims",
    "profiles",
    "events",
    "payments",
  ] as const;
  const counted = await Promise.all(
    tables.map(async (table) => {
      const { count } = await admin.from(table).select("*", { count: "exact", head: true });
      return [table, count ?? 0] as const;
    })
  );
  const counts = Object.fromEntries(counted) as Record<(typeof tables)[number], number>;

  const [{ count: premiumProfiles }, { data: recentRows }, { data: selfProfile }, catalogue] = await Promise.all([
    admin.from("profiles").select("*", { count: "exact", head: true }).eq("is_premium", true),
    admin
      .from("events")
      .select("ref,created_at")
      .eq("kind", "admin_action")
      .order("created_at", { ascending: false })
      .limit(14),
    admin.from("profiles").select("is_premium").eq("id", user.id).maybeSingle(),
    readFeatureCatalogue(),
  ]);

  const summaryCounts: AdminSummary["counts"] = {
    questions: counts.questions,
    subjects: counts.subjects,
    topics: counts.topics,
    videos: counts.videos,
    articles: counts.articles,
    sims: counts.sims,
    profiles: counts.profiles,
    premiumProfiles: premiumProfiles ?? 0,
    events: counts.events,
    payments: counts.payments,
  };

  const growth = await buildGrowth(admin, summaryCounts, premiumProfiles ?? 0);

  const summary: AdminSummary = {
    admin: {
      id: user.id,
      email: user.email ?? null,
      premium: Boolean(isAdminIdentity(user) || selfProfile?.is_premium),
    },
    counts: summaryCounts,
    growth,
    features: catalogue.features,
    featureVideos: catalogue.videos,
    recent: ((recentRows as { ref: string; created_at: string }[]) ?? [])
      .map(auditRow)
      .filter((row): row is AdminAuditRow => Boolean(row)),
  };
  return NextResponse.json(summary);
}

export async function POST(req: NextRequest) {
  const gate = await requireAdmin();
  if ("error" in gate) return gate.error;
  const user = gate.user;
  const admin = serviceClient();
  if (!admin) return NextResponse.json({ error: "service_role_missing" }, { status: 503 });

  let body: {
    action?: string;
    userId?: string;
    email?: string;
    months?: number;
    questionId?: string;
    isFree?: boolean;
    note?: string;
    featureId?: string;
    enabled?: boolean;
    title?: string;
    description?: string;
    youtubeUrl?: string;
    videoId?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }

  const action = body.action;
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 180) : undefined;

  if (action === "self_grant") {
    const profile = await findProfile(admin, user.id, user.email);
    const until = await grantPremium(user.id, 120);
    if (!until) return NextResponse.json({ error: "grant_failed" }, { status: 500 });
    await audit(admin, user, "self_grant", user.email ?? user.id, note ?? "Durable premium on the admin account");
    return NextResponse.json({ ok: true, until, profile: profile ? mapUser(profile) : null });
  }

  if (action === "grant" || action === "revoke") {
    let userId = typeof body.userId === "string" ? body.userId.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!userId && email) {
      const { data } = await admin.from("profiles").select("id").ilike("email", email).maybeSingle();
      userId = (data?.id as string | undefined) ?? "";
    }
    if (!userId) return NextResponse.json({ error: "user_not_found" }, { status: 404 });

    if (action === "grant") {
      const months = Math.max(1, Math.min(24, Math.round(Number(body.months) || 3)));
      await findProfile(admin, userId, email || null);
      const until = await grantPremium(userId, months);
      if (!until) return NextResponse.json({ error: "grant_failed" }, { status: 500 });
      await audit(admin, user, "grant_premium", email || userId, `${months} months${note ? ` · ${note}` : ""}`);
      return NextResponse.json({ ok: true, until });
    }

    const { error } = await admin
      .from("profiles")
      .update({ is_premium: false, premium_until: null })
      .eq("id", userId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await audit(admin, user, "revoke_premium", email || userId, note ?? "Premium removed");
    return NextResponse.json({ ok: true });
  }

  if (action === "question_tier") {
    const questionId = typeof body.questionId === "string" ? body.questionId.trim() : "";
    if (!questionId) return NextResponse.json({ error: "missing_question" }, { status: 400 });
    const isFree = Boolean(body.isFree);
    const { data, error } = await admin
      .from("questions")
      .update({ is_free: isFree })
      .eq("id", questionId)
      .select("id,is_free")
      .maybeSingle();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: "question_not_found" }, { status: 404 });
    await audit(
      admin,
      user,
      "question_tier",
      questionId,
      isFree ? "Moved to the free shelf" : "Moved to the premium shelf"
    );
    return NextResponse.json({ ok: true, question: data });
  }

  if (action === "feature_flag") {
    const id = typeof body.featureId === "string" ? body.featureId.trim() : "";
    const feature = featureById(id);
    if (!feature) return NextResponse.json({ error: "unknown_feature" }, { status: 400 });
    const enabled = Boolean(body.enabled);
    const { error } = await writeFeatureFlag(admin, user, id, enabled);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await audit(
      admin,
      user,
      "feature_flag",
      feature.label,
      `${enabled ? "Enabled" : "Disabled"} · ${id}${note ? ` · ${note}` : ""}`
    );
    return NextResponse.json({ ok: true, id, enabled });
  }

  if (action === "feature_video") {
    const rawUrl = typeof body.youtubeUrl === "string" ? body.youtubeUrl.trim() : "";
    const youtubeId = youtubeIdFromUrl(rawUrl);
    if (!youtubeId) return NextResponse.json({ error: "bad_youtube_url" }, { status: 400 });
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
    if (title.length < 3) return NextResponse.json({ error: "bad_title" }, { status: 400 });
    const description =
      typeof body.description === "string" ? body.description.trim().slice(0, 240) : undefined;
    const featureId = typeof body.featureId === "string" ? body.featureId.trim() : "";
    if (featureId && !featureById(featureId)) {
      return NextResponse.json({ error: "unknown_feature" }, { status: 400 });
    }
    const video = {
      id: randomUUID(),
      title,
      description,
      youtubeId,
      featureId: featureId || undefined,
      createdAt: new Date().toISOString(),
    };
    const { error } = await writeFeatureVideo(admin, user, video);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await audit(admin, user, "feature_video", title, `youtube:${youtubeId}`);
    return NextResponse.json({ ok: true, video });
  }

  if (action === "feature_video_remove") {
    const videoId = typeof body.videoId === "string" ? body.videoId.trim() : "";
    if (!videoId) return NextResponse.json({ error: "missing_video" }, { status: 400 });
    const catalogue = await readFeatureCatalogue();
    const existing = catalogue.videos.find((video) => video.id === videoId);
    if (!existing) return NextResponse.json({ error: "video_not_found" }, { status: 404 });
    const { error } = await writeFeatureVideo(admin, user, { ...existing, removed: true });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await audit(admin, user, "feature_video_remove", existing.title, videoId);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "unknown_action" }, { status: 400 });
}
