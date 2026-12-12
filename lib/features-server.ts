import { createAdminClient } from "@/utils/supabase/admin";
import {
  DEFAULT_FLAGS,
  FEATURE_DEFS,
  resolveFlags,
  type FeatureFlagState,
  type FeatureVideo,
} from "@/lib/features";

const FLAG_KIND = "feature_flag";
const VIDEO_KIND = "feature_video";

type EventRow = { ref: string | null; created_at: string };

function parseJson<T>(ref: string | null): T | null {
  if (!ref) return null;
  try {
    return JSON.parse(ref) as T;
  } catch {
    return null;
  }
}

type FlagRef = {
  id?: string;
  enabled?: boolean;
  actorEmail?: string | null;
  at?: string;
};

type VideoRef = FeatureVideo & { actorEmail?: string | null };

/**
 * Read the append-only flag ledger and collapse to the latest value per id.
 * A missing service role is not a crash: the product falls back to defaults.
 */
export async function readFeatureFlags(): Promise<Record<string, boolean>> {
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("events")
      .select("ref,created_at")
      .eq("kind", FLAG_KIND)
      .order("created_at", { ascending: false })
      .limit(400);
    const latest = new Map<string, FeatureFlagState>();
    for (const row of (data as EventRow[]) ?? []) {
      const parsed = parseJson<FlagRef>(row.ref);
      if (!parsed?.id || typeof parsed.enabled !== "boolean") continue;
      if (latest.has(parsed.id)) continue;
      latest.set(parsed.id, {
        id: parsed.id,
        enabled: parsed.enabled,
        updatedAt: row.created_at,
        actor: parsed.actorEmail ?? null,
      });
    }
    return resolveFlags(latest.values());
  } catch {
    return { ...DEFAULT_FLAGS };
  }
}

/** Feature videos, newest first, with tombstones applied. */
export async function readFeatureVideos(): Promise<FeatureVideo[]> {
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("events")
      .select("ref,created_at")
      .eq("kind", VIDEO_KIND)
      .order("created_at", { ascending: false })
      .limit(160);
    const latest = new Map<string, VideoRef>();
    for (const row of (data as EventRow[]) ?? []) {
      const parsed = parseJson<VideoRef>(row.ref);
      if (!parsed?.id || !parsed.youtubeId) continue;
      if (latest.has(parsed.id)) continue;
      latest.set(parsed.id, parsed);
    }
    return [...latest.values()]
      .filter((video) => !video.removed)
      .map((video) => ({
        id: video.id,
        title: video.title,
        description: video.description,
        youtubeId: video.youtubeId,
        featureId: video.featureId,
        createdAt: video.createdAt,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export async function readFeatureCatalogue() {
  const [flags, videos] = await Promise.all([readFeatureFlags(), readFeatureVideos()]);
  return {
    flags,
    videos,
    features: FEATURE_DEFS.map((feature) => ({
      ...feature,
      enabled: flags[feature.id] !== false,
    })),
  };
}

/** Flag writes are append-only; the newest row for an id wins. */
export async function writeFeatureFlag(
  admin: ReturnType<typeof createAdminClient>,
  actor: { id: string; email?: string | null },
  id: string,
  enabled: boolean
) {
  const ref = JSON.stringify({
    id,
    enabled,
    actorEmail: actor.email ?? null,
    at: new Date().toISOString(),
  });
  return admin.from("events").insert({ user_id: actor.id, kind: FLAG_KIND, ref });
}

export async function writeFeatureVideo(
  admin: ReturnType<typeof createAdminClient>,
  actor: { id: string; email?: string | null },
  video: FeatureVideo & { removed?: boolean }
) {
  const ref = JSON.stringify({
    ...video,
    actorEmail: actor.email ?? null,
  });
  return admin.from("events").insert({ user_id: actor.id, kind: VIDEO_KIND, ref });
}
