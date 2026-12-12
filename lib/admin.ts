/** Shared shapes for the admin panel and `/api/admin`. */

import type { FeatureDef, FeatureVideo } from "@/lib/features";

export type AdminUser = {
  id: string;
  email: string | null;
  is_premium: boolean;
  premium_until: string | null;
  created_at: string | null;
};

export type AdminAuditRow = {
  at: string;
  actor: string;
  action: string;
  target: string;
  detail?: string;
};

/** One point per day; `secondary` is accuracy % or a comparison series. */
export type AdminSeriesPoint = {
  date: string;
  label: string;
  value: number;
  secondary?: number | null;
};

export type AdminGrowth = {
  rangeDays: number;
  since: string;
  series: {
    signups: AdminSeriesPoint[];
    active: AdminSeriesPoint[];
    attempts: AdminSeriesPoint[];
    accuracy: AdminSeriesPoint[];
    revenue: AdminSeriesPoint[];
  };
  funnel: {
    totalUsers: number;
    activeUsers: number;
    activatedUsers: number;
    premiumUsers: number;
    conversionPct: number;
    newUsers: number;
    questions: number;
    correct: number;
    accuracy: number;
    minutes: number;
    pendingPayments: number;
    revenue: number;
    expiringSoon: number;
  };
  eventKinds: { kind: string; count: number }[];
  recentActivity: { kind: string; at: string; user: string | null }[];
};

export type AdminSummary = {
  admin: { id: string; email: string | null; premium: boolean };
  counts: {
    questions: number;
    subjects: number;
    topics: number;
    videos: number;
    articles: number;
    sims: number;
    profiles: number;
    premiumProfiles: number;
    events: number;
    payments: number;
  };
  growth: AdminGrowth;
  features: (FeatureDef & { enabled: boolean })[];
  featureVideos: FeatureVideo[];
  recent: AdminAuditRow[];
};

export type AdminLookup = {
  users: AdminUser[];
};
