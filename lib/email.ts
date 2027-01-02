/**
 * Transactional email through Resend (https://resend.com) — server-only.
 *
 * Env:
 *   RESEND_API_KEY   required to send; restricted "send only" keys are fine
 *   EMAIL_FROM       optional sender, default "Past Graph <onboarding@resend.dev>"
 *   NEXT_PUBLIC_APP_URL  public origin used for links in the email body
 *
 * Everything here degrades quietly: callers never wait on a 5xx or a missing
 * key, and a failed send is logged instead of failing the product action
 * (sign-up, payment, share answer) that triggered it.
 */

import { tryCreateAdminClient } from "@/utils/supabase/admin";

const RESEND_API = "https://api.resend.com/emails";
const SEND_TIMEOUT_MS = 15_000;
const DEFAULT_FROM = "Past Graph <onboarding@resend.dev>";
const DEFAULT_ORIGIN = "https://past-graph.salaudeenramadan8.workers.dev";

export function emailKey(): string | null {
  return process.env.RESEND_API_KEY?.trim() || null;
}

export function emailReady(): boolean {
  return Boolean(emailKey());
}

export function emailFrom(): string {
  return process.env.EMAIL_FROM?.trim() || DEFAULT_FROM;
}

/** Public app origin for links, preferring the configured deployment URL. */
export function appOrigin(requestOrigin?: string | null): string {
  for (const candidate of [process.env.NEXT_PUBLIC_APP_URL, requestOrigin, DEFAULT_ORIGIN]) {
    const raw = candidate?.trim();
    if (!raw) continue;
    try {
      const url = new URL(raw);
      if (url.protocol === "http:" || url.protocol === "https:") return url.origin;
    } catch {
      /* try the next candidate */
    }
  }
  return DEFAULT_ORIGIN;
}

export function looksLikeEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeHttpUrl(href: string): string | null {
  try {
    const url = new URL(href);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function singleLine(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export type EmailFact = { label: string; value: string };

export type EmailBlock =
  | { kind: "p"; text: string }
  | { kind: "quote"; text: string; cite?: string }
  | { kind: "facts"; rows: EmailFact[] }
  | { kind: "link"; label: string; href: string };

export type EmailContent = {
  preheader?: string;
  eyebrow?: string;
  heading: string;
  intro?: string;
  blocks?: EmailBlock[];
  cta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  footnote?: string;
};

const INK = "#201a11";
const PAPER = "#f5f0e4";
const CARD = "#fffcf3";
const MUTED = "#6b6353";
const ZEST = "#ff6320";
const LEAF = "#c8f55b";
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

function renderTextBlock(block: EmailBlock): string {
  switch (block.kind) {
    case "p":
      return block.text;
    case "quote":
      return `“${block.text}”${block.cite ? ` — ${block.cite}` : ""}`;
    case "facts":
      return block.rows.map((row) => `${row.label}: ${row.value}`).join("\n");
    case "link":
      return `${block.label}: ${block.href}`;
  }
}

function renderHtmlBlock(block: EmailBlock): string {
  switch (block.kind) {
    case "p":
      return `<p style="margin:0 0 14px;font-family:${SANS};font-size:15px;line-height:1.65;color:${INK};">${escapeHtml(block.text).replace(/\n/g, "<br />")}</p>`;
    case "quote": {
      const cite = block.cite
        ? `<div style="margin-top:8px;font-family:${MONO};font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:${MUTED};">${escapeHtml(block.cite)}</div>`
        : "";
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;"><tr><td style="border-left:4px solid ${ZEST};background:${PAPER};border-radius:0 10px 10px 0;padding:12px 16px;font-family:${SANS};font-size:15px;line-height:1.6;color:${INK};white-space:pre-wrap;">${escapeHtml(block.text)}${cite}</td></tr></table>`;
    }
    case "facts": {
      const rows = block.rows
        .map(
          (row) =>
            `<tr><td style="padding:9px 0;border-top:1px solid #e6decd;font-family:${MONO};font-size:10.5px;letter-spacing:0.1em;text-transform:uppercase;color:${MUTED};vertical-align:top;width:42%;">${escapeHtml(row.label)}</td><td style="padding:9px 0;border-top:1px solid #e6decd;font-family:${SANS};font-size:14px;line-height:1.45;color:${INK};vertical-align:top;">${escapeHtml(row.value)}</td></tr>`
        )
        .join("");
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;border-collapse:collapse;">${rows}</table>`;
    }
    case "link": {
      const href = safeHttpUrl(block.href);
      if (!href) return "";
      return `<p style="margin:0 0 12px;font-family:${SANS};font-size:14px;line-height:1.5;"><a href="${escapeHtml(href)}" style="color:${INK};font-weight:600;text-decoration:underline;">${escapeHtml(block.label)}</a></p>`;
    }
  }
}

function buttonHtml(label: string, href: string): string {
  const safe = safeHttpUrl(href);
  if (!safe) return "";
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 8px;"><tr><td style="border-radius:12px;background:${INK};"><a href="${escapeHtml(safe)}" style="display:inline-block;padding:13px 24px;font-family:${SANS};font-size:14px;font-weight:700;line-height:1.2;color:${PAPER};text-decoration:none;border-radius:12px;">${escapeHtml(label)}</a></td></tr></table>`;
}

/** Render the shared Past Graph email shell as both HTML and plain text. */
export function renderEmail(content: EmailContent): { html: string; text: string } {
  const textParts: string[] = [content.heading];
  if (content.intro) textParts.push(content.intro);
  for (const block of content.blocks ?? []) textParts.push(renderTextBlock(block));
  if (content.cta) textParts.push(`${content.cta.label}: ${safeHttpUrl(content.cta.href) ?? content.cta.href}`);
  if (content.secondaryCta) {
    textParts.push(`${content.secondaryCta.label}: ${safeHttpUrl(content.secondaryCta.href) ?? content.secondaryCta.href}`);
  }
  if (content.footnote) textParts.push(`—\n${content.footnote}`);
  const text = `PAST GRAPH\n\n${textParts.join("\n\n")}\n\nPast Graph · original 2000–2026 exam practice\n`;

  const preheader = content.preheader
    ? `<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${escapeHtml(content.preheader)}</div>`
    : "";
  const eyebrow = content.eyebrow
    ? `<div style="margin:0 0 14px;"><span style="display:inline-block;padding:4px 10px;border-radius:999px;background:${LEAF};color:${INK};font-family:${MONO};font-size:10px;letter-spacing:0.14em;text-transform:uppercase;font-weight:700;">${escapeHtml(content.eyebrow)}</span></div>`
    : "";
  const intro = content.intro
    ? `<p style="margin:0 0 16px;font-family:${SANS};font-size:15.5px;line-height:1.65;color:${INK};">${escapeHtml(content.intro).replace(/\n/g, "<br />")}</p>`
    : "";
  const blocks = (content.blocks ?? []).map(renderHtmlBlock).join("");
  const cta = content.cta ? buttonHtml(content.cta.label, content.cta.href) : "";
  const secondaryHref = content.secondaryCta ? safeHttpUrl(content.secondaryCta.href) : null;
  const secondary =
    content.secondaryCta && secondaryHref
      ? `<p style="margin:4px 0 0;font-family:${SANS};font-size:13px;line-height:1.5;"><a href="${escapeHtml(secondaryHref)}" style="color:${MUTED};text-decoration:underline;">${escapeHtml(content.secondaryCta.label)}</a></p>`
      : "";
  const footnote = content.footnote
    ? `<div style="margin-top:22px;padding-top:14px;border-top:1px dashed #d8cfbb;font-family:${SANS};font-size:12px;line-height:1.55;color:${MUTED};">${escapeHtml(content.footnote).replace(/\n/g, "<br />")}</div>`
    : "";

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light only" />
<title>${escapeHtml(singleLine(content.heading))}</title>
</head>
<body style="margin:0;padding:0;background:${PAPER};">
${preheader}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${PAPER};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:${CARD};border:2px solid ${INK};border-radius:18px;">
<tr><td style="padding:20px 26px;background:${INK};border-radius:15px 15px 0 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="font-family:${MONO};font-size:12px;letter-spacing:0.16em;text-transform:uppercase;color:${PAPER};font-weight:700;">Past Graph</td>
<td align="right" style="font-family:${MONO};font-size:10px;letter-spacing:0.1em;color:${LEAF};">2000–2026</td>
</tr></table>
</td></tr>
<tr><td style="padding:26px 26px 28px;">
${eyebrow}
<h1 style="margin:0 0 14px;font-family:${SERIF};font-size:30px;line-height:1.15;font-weight:700;color:${INK};">${escapeHtml(content.heading)}</h1>
${intro}
${blocks}
${cta}
${secondary}
${footnote}
</td></tr>
</table>
<p style="margin:16px 0 0;font-family:${SANS};font-size:11px;line-height:1.5;color:${MUTED};text-align:center;">Past Graph · original practice built for the 2027 UTME cycle</p>
</td></tr>
</table>
</body>
</html>`;

  return { html, text };
}

export type EmailResult = {
  ok: boolean;
  id?: string;
  status?: number;
  skipped?: boolean;
  error?: string;
};

export type SendEmailInput = {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  /** Resend deduplicates retries with the same key (max 256 chars). */
  idempotencyKey?: string;
};

/** Send one transactional email. Never throws. */
export async function sendEmail(input: SendEmailInput): Promise<EmailResult> {
  const key = emailKey();
  if (!key) {
    console.warn("[email] RESEND_API_KEY is not set; skipped:", input.subject);
    return { ok: false, skipped: true, error: "not_configured" };
  }
  const recipients = (Array.isArray(input.to) ? input.to : [input.to])
    .map((address) => address.trim().toLowerCase())
    .filter(looksLikeEmail);
  if (!recipients.length) return { ok: false, skipped: true, error: "no_recipient" };

  const headers: Record<string, string> = {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
  if (input.idempotencyKey) headers["Idempotency-Key"] = input.idempotencyKey.slice(0, 256);

  const payload: Record<string, unknown> = {
    from: emailFrom(),
    to: recipients,
    subject: singleLine(input.subject),
    html: input.html,
    text: input.text,
  };
  if (input.replyTo && looksLikeEmail(input.replyTo)) payload.reply_to = input.replyTo.trim();

  try {
    const res = await fetch(RESEND_API, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    const data = (await res.json().catch(() => null)) as
      | { id?: string; message?: string; name?: string }
      | null;
    if (!res.ok) {
      console.error(
        "[email] Resend rejected",
        res.status,
        data?.name ?? "",
        data?.message ?? ""
      );
      return { ok: false, status: res.status, error: data?.message || `HTTP ${res.status}` };
    }
    return { ok: true, id: data?.id, status: res.status };
  } catch (err) {
    const message = err instanceof Error ? err.message : "send_failed";
    console.error("[email] send failed:", message);
    return { ok: false, error: message };
  }
}

/** Look up a user's login email through the service-role admin API. */
export async function userEmail(userId: string): Promise<string | null> {
  try {
    const admin = tryCreateAdminClient();
    if (!admin) return null;
    const { data, error } = await admin.auth.admin.getUserById(userId);
    if (error) return null;
    const email = data.user?.email?.trim().toLowerCase() ?? "";
    return looksLikeEmail(email) ? email : null;
  } catch {
    return null;
  }
}
