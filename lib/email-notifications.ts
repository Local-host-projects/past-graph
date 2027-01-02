/**
 * Product emails built on the Resend transport in `lib/email.ts`.
 * Server-only; call from route handlers via `after()` so responses stay fast.
 */

import { appOrigin, looksLikeEmail, renderEmail, sendEmail, userEmail } from "@/lib/email";
import { money } from "@/lib/plans";

function clamp(value: string, max: number): string {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Africa/Lagos",
    });
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

async function resolveEmail(explicit: string | null | undefined, userId: string): Promise<string | null> {
  if (explicit && looksLikeEmail(explicit)) return explicit.trim().toLowerCase();
  if (!userId) return null;
  return userEmail(userId);
}

/** Welcome note for a newly created email/password account. */
export async function sendWelcomeEmail(opts: {
  to: string;
  userId: string;
  origin?: string | null;
}): Promise<void> {
  const to = opts.to.trim().toLowerCase();
  if (!looksLikeEmail(to)) return;
  const origin = appOrigin(opts.origin);
  const { html, text } = renderEmail({
    preheader: "Your 2000–2026 practice desk is ready.",
    eyebrow: "Account ready",
    heading: "Your Past Graph desk is open",
    intro:
      "Your account is ready. Past Graph turns 27 years of exam-style practice into a ranked feed of questions, videos, articles, simulations and animated stories.",
    blocks: [
      {
        kind: "facts",
        rows: [
          { label: "Practice", value: "One paper, a year mock, topic wander or animated stories across all 14 subjects." },
          { label: "Feed", value: "A ranked daily stream that learns from what you answer." },
          { label: "Share", value: "Tag a passage or a video moment with questions and collect perspectives from friends." },
        ],
      },
    ],
    cta: { label: "Start practising", href: `${origin}/practice` },
    secondaryCta: { label: "Open your feed", href: `${origin}/feed` },
    footnote:
      "Free years are 2021–2026. Premium opens the full 2000–2026 archive, Live Documents and the rest of the Premium shelf.",
  });
  await sendEmail({
    to,
    subject: "Welcome to Past Graph — your practice desk is ready",
    html,
    text,
    idempotencyKey: `welcome-${opts.userId}`,
  });
}

/** Notify a share owner the first time someone adds a perspective. */
export async function sendShareAnswerNotice(opts: {
  ownerId: string;
  ownerEmail?: string | null;
  token: string;
  shareTitle: string;
  respondentName: string;
  respondentKey: string;
  anchorLabel?: string;
  picked?: string;
  text?: string;
  origin?: string | null;
}): Promise<void> {
  if (!opts.ownerId || !opts.token) return;
  const to = await resolveEmail(opts.ownerEmail, opts.ownerId);
  if (!to) return;
  const origin = appOrigin(opts.origin);
  const title = clamp(opts.shareTitle || "your share", 90);
  const responder = clamp(opts.respondentName || "Someone", 48);
  const perspective = opts.text?.trim() ? clamp(opts.text.trim(), 600) : "";

  const facts = [
    { label: "Respondent", value: responder },
    { label: "Your share", value: title },
  ];
  if (opts.anchorLabel) facts.push({ label: "Passage / moment", value: clamp(opts.anchorLabel, 120) });
  if (opts.picked) facts.push({ label: "Answer option", value: clamp(opts.picked, 180) });

  const { html, text } = renderEmail({
    preheader: `${responder} added a perspective on “${title}”.`,
    eyebrow: "Share activity",
    heading: `${responder} added an answer`,
    intro: `Someone you shared “${title}” with just added their perspective.`,
    blocks: [
      ...(perspective ? [{ kind: "quote" as const, text: perspective, cite: responder }] : []),
      { kind: "facts" as const, rows: facts },
    ],
    cta: { label: "See every answer", href: `${origin}/shares/${opts.token}` },
    secondaryCta: { label: "Open the recipient view", href: `${origin}/s/${opts.token}` },
    footnote:
      "You are receiving this because you created this share on Past Graph. Each person triggers at most one email per share.",
  });

  await sendEmail({
    to,
    subject: `${responder} answered your share: ${title}`,
    html,
    text,
    idempotencyKey: `share-${opts.token}-${opts.respondentKey}`,
  });
}

/** Receipt / confirmation when a payment first flips Premium on. */
export async function sendPremiumReceipt(opts: {
  userId: string;
  reference: string;
  until: string;
  months: number;
  amount: number;
  email?: string | null;
  origin?: string | null;
}): Promise<void> {
  if (!opts.userId || !opts.reference) return;
  const to = await resolveEmail(opts.email, opts.userId);
  if (!to) return;
  const origin = appOrigin(opts.origin);
  const planName =
    opts.months === 6 ? "Season pass · 6 months" : opts.months === 3 ? "Term pass · 3 months" : `${opts.months} months`;
  const until = formatDate(opts.until);

  const { html, text } = renderEmail({
    preheader: `Premium is active until ${until}.`,
    eyebrow: "Payment confirmed",
    heading: "You're Premium",
    intro:
      "Your payment went through and Premium is active on your account. The full 2000–2026 archive, Live Documents and the rest of the Premium shelf are open.",
    blocks: [
      {
        kind: "facts",
        rows: [
          { label: "Plan", value: planName },
          { label: "Amount", value: money(opts.amount) },
          { label: "Premium until", value: until },
          { label: "Reference", value: opts.reference },
        ],
      },
    ],
    cta: { label: "Open the archive", href: `${origin}/practice` },
    secondaryCta: { label: "Go to your account", href: `${origin}/account` },
    footnote:
      "Keep this email as your payment receipt. If anything looks wrong, contact the Past Graph team from your account page.",
  });

  await sendEmail({
    to,
    subject: "You're Premium — Past Graph is unlocked",
    html,
    text,
    idempotencyKey: `premium-${opts.reference}`,
  });
}
