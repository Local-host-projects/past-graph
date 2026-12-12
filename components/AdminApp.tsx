"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { AdminSeriesPoint, AdminSummary, AdminUser } from "@/lib/admin";
import { FEATURE_GROUPS, type FeatureGroup } from "@/lib/features";

function fmt(value: string | null | undefined) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return value;
  }
}

function money(value: number) {
  return `₦${Math.round(value).toLocaleString("en-NG")}`;
}

function AdminChart({
  title,
  points,
  format = (n) => n.toLocaleString(),
  caption,
  tone = "paper",
}: {
  title: string;
  points: AdminSeriesPoint[];
  format?: (n: number) => string;
  caption?: string;
  tone?: "paper" | "zest" | "leaf" | "ink";
}) {
  const max = Math.max(1, ...points.map((p) => p.value));
  const latest = points[points.length - 1]?.value ?? 0;
  const total = points.reduce((sum, p) => sum + p.value, 0);
  return (
    <figure className={`admin-chart is-${tone}`}>
      <figcaption>
        <span>{title}</span>
        <strong>{format(latest)}</strong>
      </figcaption>
      <div className="admin-chart-bars" role="img" aria-label={`${title}: ${points.map((p) => `${p.label} ${format(p.value)}`).join(", ")}`}>
        {points.map((point) => (
          <span
            key={point.date}
            className="admin-chart-bar"
            style={{ height: `${Math.max(3, Math.round((point.value / max) * 100))}%` }}
            title={`${point.label} · ${format(point.value)}${point.secondary != null ? ` · ${point.secondary} attempts` : ""}`}
          />
        ))}
      </div>
      <div className="admin-chart-foot">
        <span>{points[0]?.label ?? ""}</span>
        <span>{caption ?? `30-day total ${format(total)}`}</span>
        <span>{points[points.length - 1]?.label ?? ""}</span>
      </div>
    </figure>
  );
}

export default function AdminApp() {
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [searched, setSearched] = useState(false);
  const [questionId, setQuestionId] = useState("");
  const [isFree, setIsFree] = useState(false);
  const [group, setGroup] = useState<FeatureGroup | "all">("all");
  const [video, setVideo] = useState({ title: "", description: "", youtubeUrl: "", featureId: "" });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Could not load the admin summary");
      setSummary(body as AdminSummary);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the admin summary");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const messageFor = (body: Record<string, unknown>) => {
    switch (body.action) {
      case "grant":
        return "Premium granted.";
      case "revoke":
        return "Premium removed.";
      case "question_tier":
        return "Question shelf updated.";
      case "feature_flag":
        return `Feature ${body.enabled ? "enabled" : "disabled"}.`;
      case "feature_video":
        return "Feature video attached to the homepage rail.";
      case "feature_video_remove":
        return "Feature video removed from the rail.";
      default:
        return "Admin account now has a durable premium row.";
    }
  };

  async function post(body: Record<string, unknown>, key: string) {
    setBusy(key);
    setNotice("");
    setError("");
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "That action failed");
      setNotice(messageFor(body));
      if (body.action === "feature_video") {
        setVideo({ title: "", description: "", youtubeUrl: "", featureId: "" });
      }
      await load();
      if (searched) await search(query);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That action failed");
    } finally {
      setBusy(null);
    }
  }

  async function search(value = query) {
    const q = value.trim();
    if (!q) return;
    setBusy("search");
    setError("");
    setSearched(true);
    try {
      const res = await fetch(`/api/admin?q=${encodeURIComponent(q)}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Search failed");
      setUsers((data.users as AdminUser[]) ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed");
      setUsers([]);
    } finally {
      setBusy(null);
    }
  }

  const features = useMemo(() => {
    if (!summary) return [];
    return group === "all" ? summary.features : summary.features.filter((f) => f.group === group);
  }, [summary, group]);

  if (loading && !summary) {
    return (
      <div className="admin-page">
        <p className="muted text-[14px]">Loading the admin console…</p>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="admin-page">
        <div className="admin-card">
          <h1 className="display text-[30px]">Admin unavailable</h1>
          <p className="text-[14px] muted mt-2">{error || "The admin API did not return a summary."}</p>
        </div>
      </div>
    );
  }

  const c = summary.counts;
  const g = summary.growth;
  const onCount = summary.features.filter((f) => f.enabled).length;

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <p className="admin-kicker">PAST GRAPH · OWNER CONSOLE</p>
          <h1 className="display text-[36px] sm:text-[48px]">Admin</h1>
          <p className="admin-sub">
            Content, growth, feature flags and the audit trail. Signed in as{" "}
            <strong>{summary.admin.email ?? summary.admin.id}</strong>.
          </p>
        </div>
        <div className="admin-head-actions">
          <span className="admin-badge is-admin">Admin allowlist</span>
          <span className="admin-badge is-premium">{summary.admin.premium ? "Full access" : "No access"}</span>
        </div>
      </header>

      {notice && <p className="admin-flash is-ok">{notice}</p>}
      {error && <p className="admin-flash is-bad">{error}</p>}

      <section className="admin-stats" aria-label="Archive counts">
        {[
          ["Questions", c.questions],
          ["Subjects", c.subjects],
          ["Topics", c.topics],
          ["Videos", c.videos],
          ["Articles", c.articles],
          ["Sims", c.sims],
          ["Profiles", c.profiles],
          ["Premium profiles", c.premiumProfiles],
          ["Payments", c.payments],
          ["Ledger rows", c.events],
        ].map(([label, value]) => (
          <div className="admin-stat" key={String(label)}>
            <span>{label}</span>
            <strong>{Number(value).toLocaleString()}</strong>
          </div>
        ))}
      </section>

      <section className="admin-card admin-growth" aria-label="Growth">
        <div className="admin-audit-head">
          <div>
            <p className="admin-card-kicker">GROWTH · LAST {g.rangeDays} DAYS</p>
            <h2 className="display text-[26px] mt-1">The moving numbers</h2>
            <p className="text-[13px] muted mt-1">
              Every point is a real row: signups from profiles, active learners from attempts and
              activity events, revenue from settled payments.
            </p>
          </div>
          <button type="button" className="admin-mini" onClick={() => void load()} disabled={busy === "refresh"}>
            Refresh
          </button>
        </div>

        <div className="admin-funnel">
          {[
            ["Users", g.funnel.totalUsers, "all profiles"],
            ["New", g.funnel.newUsers, `since ${fmt(g.since)}`],
            ["Active", g.funnel.activeUsers, "30-day reach"],
            ["Answered", g.funnel.activatedUsers, "learners with attempts"],
            ["Premium", g.funnel.premiumUsers, `${g.funnel.conversionPct}% conversion`],
            ["Accuracy", g.funnel.accuracy, `${g.funnel.correct}/${g.funnel.questions}`],
            ["Minutes", g.funnel.minutes, "recorded activity"],
            ["Revenue", g.funnel.revenue, "settled all-time", money],
            ["Pending", g.funnel.pendingPayments, "payments", String],
            ["Expiring", g.funnel.expiringSoon, "within 7 days", String],
          ].map(([label, value, hint, format]) => (
            <div className="admin-funnel-cell" key={String(label)}>
              <span>{String(label)}</span>
              <strong>
                {(format as ((n: number) => string) | undefined)?.(Number(value)) ??
                  Number(value).toLocaleString()}
              </strong>
              <small>{String(hint)}</small>
            </div>
          ))}
        </div>

        <div className="admin-chart-grid">
          <AdminChart title="Sign-ups" points={g.series.signups} tone="leaf" />
          <AdminChart title="Active learners" points={g.series.active} tone="ink" />
          <AdminChart title="Attempts" points={g.series.attempts} tone="paper" />
          <AdminChart
            title="Accuracy"
            points={g.series.accuracy}
            format={(n) => `${n}%`}
            caption={`${g.funnel.correct} correct of ${g.funnel.questions}`}
            tone="zest"
          />
          <AdminChart title="Revenue" points={g.series.revenue} format={money} tone="leaf" />
          <figure className="admin-chart is-paper">
            <figcaption>
              <span>Event mix</span>
              <strong>{g.eventKinds.reduce((sum, row) => sum + row.count, 0).toLocaleString()}</strong>
            </figcaption>
            <div className="admin-event-mix">
              {g.eventKinds.length === 0 && <p className="text-[12px] muted">No events in this window.</p>}
              {g.eventKinds.map((row) => {
                const max = Math.max(1, ...g.eventKinds.map((x) => x.count));
                return (
                  <div className="admin-event-row" key={row.kind}>
                    <span>{row.kind}</span>
                    <i style={{ width: `${Math.max(4, Math.round((row.count / max) * 100))}%` }} />
                    <strong>{row.count.toLocaleString()}</strong>
                  </div>
                );
              })}
            </div>
          </figure>
        </div>
      </section>

      <section className="admin-card admin-features" aria-label="Feature flags">
        <div className="admin-audit-head">
          <div>
            <p className="admin-card-kicker">FEATURE BAR · {onCount}/{summary.features.length} ON</p>
            <h2 className="display text-[26px] mt-1">Turn any surface on or off</h2>
            <p className="text-[13px] muted mt-1">
              Append-only. The newest record wins; disabling a feature hides its entry point without
              deleting data or breaking an existing deep link.
            </p>
          </div>
        </div>

        <div className="admin-flag-tabs" role="tablist" aria-label="Feature groups">
          <button type="button" data-active={group === "all"} onClick={() => setGroup("all")}>
            All
          </button>
          {FEATURE_GROUPS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              data-active={group === entry.id}
              onClick={() => setGroup(entry.id)}
            >
              {entry.label}
            </button>
          ))}
        </div>

        <div className="admin-flag-list">
          {features.map((feature) => (
            <div className="admin-flag-row" key={feature.id} data-on={feature.enabled ? "1" : "0"}>
              <div className="admin-flag-main">
                <p className="admin-flag-name">
                  {feature.label}
                  {feature.fresh && <span className="admin-flag-fresh">new</span>}
                </p>
                <p className="admin-flag-desc">{feature.description}</p>
                <p className="admin-flag-meta">
                  {FEATURE_GROUPS.find((entry) => entry.id === feature.group)?.label}
                  {feature.path ? ` · ${feature.path}` : " · cross-cutting"}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={feature.enabled}
                aria-label={`${feature.label} ${feature.enabled ? "on" : "off"}`}
                className="admin-switch"
                data-on={feature.enabled ? "1" : "0"}
                disabled={busy === `flag-${feature.id}`}
                onClick={() =>
                  void post(
                    { action: "feature_flag", featureId: feature.id, enabled: !feature.enabled },
                    `flag-${feature.id}`
                  )
                }
              >
                <span />
                {feature.enabled ? "On" : "Off"}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="admin-card admin-videos" aria-label="Homepage feature video">
        <p className="admin-card-kicker">HOMEPAGE FEATURE RAIL</p>
        <h2 className="display text-[26px] mt-1">Attach the latest walkthrough</h2>
        <p className="text-[13px] muted mt-1 leading-relaxed">
          The newest record becomes the large homepage card; older records fill the horizontal
          archive. A broken or missing video never renders a broken embed.
        </p>

        <form
          className="admin-video-form"
          onSubmit={(event) => {
            event.preventDefault();
            void post({ action: "feature_video", ...video }, "video");
          }}
        >
          <label>
            <span>Title</span>
            <input
              value={video.title}
              onChange={(e) => setVideo({ ...video, title: e.target.value })}
              placeholder="How the connected feed works"
              required
              minLength={3}
              maxLength={120}
            />
          </label>
          <label>
            <span>YouTube link or ID</span>
            <input
              value={video.youtubeUrl}
              onChange={(e) => setVideo({ ...video, youtubeUrl: e.target.value })}
              placeholder="https://youtu.be/…"
              required
            />
          </label>
          <label className="admin-video-wide">
            <span>One-line description</span>
            <input
              value={video.description}
              onChange={(e) => setVideo({ ...video, description: e.target.value })}
              placeholder="What the viewer will see in 90 seconds"
              maxLength={240}
            />
          </label>
          <label>
            <span>Feature announced</span>
            <select
              value={video.featureId}
              onChange={(e) => setVideo({ ...video, featureId: e.target.value })}
            >
              <option value="">General</option>
              {summary.features.map((feature) => (
                <option key={feature.id} value={feature.id}>
                  {feature.label}
                </option>
              ))}
            </select>
          </label>
          <button className="btn btn-primary !py-2.5 !px-5 !text-[13.5px]" disabled={busy === "video"}>
            {busy === "video" ? "Attaching…" : "Attach video"}
          </button>
        </form>

        <div className="admin-video-list">
          {summary.featureVideos.length === 0 && (
            <p className="text-[13px] muted mt-3">
              No feature videos yet. The homepage rail shows its honest empty state until one lands.
            </p>
          )}
          {summary.featureVideos.map((entry) => (
            <div className="admin-video-row" key={entry.id}>
              <div>
                <p className="admin-video-title">{entry.title}</p>
                <p className="admin-video-meta">
                  youtube.com/watch?v={entry.youtubeId}
                  {entry.featureId ? ` · ${entry.featureId}` : " · general"} · {fmt(entry.createdAt)}
                </p>
              </div>
              <button
                type="button"
                className="admin-mini is-danger"
                disabled={busy === `video-${entry.id}`}
                onClick={() => void post({ action: "feature_video_remove", videoId: entry.id }, `video-${entry.id}`)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </section>

      <div className="admin-grid">
        <section className="admin-card" aria-label="Admin account">
          <p className="admin-card-kicker">YOUR ACCOUNT</p>
          <h2 className="display text-[24px] mt-1">Full access without a silent write</h2>
          <p className="text-[13.5px] muted mt-2 leading-relaxed">
            Admin identity comes from the environment allowlist and inherits the premium shelf. A
            durable premium row is optional; writing one makes the access survive an allowlist change.
          </p>
          <dl className="admin-facts">
            <div><dt>Email</dt><dd>{summary.admin.email ?? "—"}</dd></div>
            <div><dt>User ID</dt><dd className="mono">{summary.admin.id}</dd></div>
            <div><dt>Effective access</dt><dd>{summary.admin.premium ? "Premium / full archive" : "None"}</dd></div>
          </dl>
          <button
            type="button"
            className="btn btn-primary !py-2.5 !px-5 !text-[13.5px]"
            disabled={busy === "self"}
            onClick={() => void post({ action: "self_grant", note: "Owner console" }, "self")}
          >
            {busy === "self" ? "Writing…" : "Write durable premium · 10 years"}
          </button>
        </section>

        <section className="admin-card" aria-label="User lookup and entitlements">
          <p className="admin-card-kicker">USERS &amp; ENTITLEMENTS</p>
          <h2 className="display text-[24px] mt-1">Find an account</h2>
          <p className="text-[13.5px] muted mt-2 leading-relaxed">
            Search by email fragment or exact profile UUID, then grant or revoke premium. Payments
            still settle through the provider; this panel is for support and owner access.
          </p>
          <form
            className="admin-search"
            onSubmit={(e) => {
              e.preventDefault();
              void search();
            }}
          >
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="email@example.com or 00000000-0000-…"
              aria-label="Search users"
            />
            <button className="btn btn-primary !py-2.5 !px-5 !text-[13.5px]" disabled={busy === "search"}>
              {busy === "search" ? "Searching…" : "Search"}
            </button>
          </form>

          {searched && users.length === 0 && !busy && (
            <p className="text-[13px] muted mt-3">No profile matched. Try a shorter email fragment.</p>
          )}

          <div className="admin-users">
            {users.map((user) => (
              <div className="admin-user" key={user.id}>
                <div className="admin-user-main">
                  <p className="admin-user-email">{user.email ?? "No email on profile"}</p>
                  <p className="admin-user-id mono">{user.id}</p>
                  <p className="admin-user-meta">
                    {user.is_premium ? `Premium until ${fmt(user.premium_until)}` : "Free shelf"} · joined {fmt(user.created_at)}
                  </p>
                </div>
                <div className="admin-user-actions">
                  <span className={`admin-badge ${user.is_premium ? "is-premium" : "is-free"}`}>
                    {user.is_premium ? "Premium" : "Free"}
                  </span>
                  <button
                    type="button"
                    className="admin-mini"
                    disabled={busy === `grant-${user.id}`}
                    onClick={() => void post({ action: "grant", userId: user.id, months: 3, note: "Admin panel" }, `grant-${user.id}`)}
                  >
                    +3 months
                  </button>
                  <button
                    type="button"
                    className="admin-mini"
                    disabled={busy === `grant12-${user.id}`}
                    onClick={() => void post({ action: "grant", userId: user.id, months: 6, note: "Admin panel" }, `grant12-${user.id}`)}
                  >
                    +6 months
                  </button>
                  <button
                    type="button"
                    className="admin-mini is-danger"
                    disabled={busy === `revoke-${user.id}`}
                    onClick={() => void post({ action: "revoke", userId: user.id, note: "Admin panel" }, `revoke-${user.id}`)}
                  >
                    Revoke
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="admin-card" aria-label="Content shelf">
          <p className="admin-card-kicker">CONTENT SHELF</p>
          <h2 className="display text-[24px] mt-1">Move one question</h2>
          <p className="text-[13.5px] muted mt-2 leading-relaxed">
            Paste a question UUID and choose its shelf. The free shelf stays useful; the premium
            shelf keeps the paid archive valuable. This changes one row, never a bulk statement.
          </p>
          <form
            className="admin-tier"
            onSubmit={(e) => {
              e.preventDefault();
              if (questionId.trim()) void post({ action: "question_tier", questionId, isFree }, "tier");
            }}
          >
            <input
              value={questionId}
              onChange={(e) => setQuestionId(e.target.value)}
              placeholder="Question UUID"
              aria-label="Question UUID"
              className="mono"
            />
            <label className="admin-check">
              <input type="checkbox" checked={isFree} onChange={(e) => setIsFree(e.target.checked)} />
              Free shelf
            </label>
            <button className="btn btn-secondary !py-2.5 !px-5 !text-[13.5px]" disabled={busy === "tier" || !questionId.trim()}>
              {busy === "tier" ? "Saving…" : "Apply"}
            </button>
          </form>
          <p className="text-[12px] muted mt-3">
            The premium allowlist still controls video/article anchors; a free question does not unlock
            a premium video.
          </p>
        </section>
      </div>

      <section className="admin-card admin-audit" aria-label="Recent admin actions">
        <div className="admin-audit-head">
          <div>
            <p className="admin-card-kicker">AUDIT TRAIL</p>
            <h2 className="display text-[24px] mt-1">Recent admin actions</h2>
          </div>
          <button type="button" className="admin-mini" onClick={() => void load()} disabled={busy === "refresh"}>
            Refresh
          </button>
        </div>
        {summary.recent.length === 0 ? (
          <p className="text-[13.5px] muted mt-3">No admin writes yet. Grant a month and the action will appear here.</p>
        ) : (
          <div className="admin-audit-list">
            {summary.recent.map((row, i) => (
              <div className="admin-audit-row" key={`${row.at}-${i}`}>
                <span className="admin-audit-action">{row.action.replace(/_/g, " ")}</span>
                <span className="admin-audit-target">{row.target || "—"}</span>
                <span className="admin-audit-actor">{row.actor}</span>
                <span className="admin-audit-date">{fmt(row.at)}</span>
                {row.detail && <span className="admin-audit-detail">{row.detail}</span>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
