/**
 * The single source of truth for premium plans.
 *
 * Every checkout, verify route, webhook, grant and piece of copy reads from
 * here. A payment's month count is derived from its server-seeded amount, so a
 * client cannot ask for six months while paying for three.
 */

export type PlanId = "term" | "season";

export type Plan = {
  id: PlanId;
  name: string;
  /** short label used on buttons and chips */
  short: string;
  months: number;
  /** naira, major unit */
  amount: number;
  blurb: string;
  includes: string;
  badge?: string;
  /** naira per month, for the comparison line */
  perMonth: number;
  /** what a longer plan saves against the monthly-equivalent of the term pass */
  saving?: number;
};

export const PLANS: readonly Plan[] = [
  {
    id: "term",
    name: "Term pass",
    short: "3 months",
    months: 3,
    amount: 1500,
    blurb: "One term of the full archive.",
    includes: "Three months of every paper, video, article, sim and club.",
    perMonth: 500,
  },
  {
    id: "season",
    name: "Season pass",
    short: "6 months",
    months: 6,
    amount: 3000,
    blurb: "The whole UTME season.",
    includes: "Six months — the full cycle, plus the post-JAMB progress graph.",
    badge: "Best value",
    perMonth: 500,
    saving: 0,
  },
] as const;

export const DEFAULT_PLAN_ID: PlanId = "term";

export function planById(id: unknown): Plan {
  return PLANS.find((plan) => plan.id === id) ?? PLANS[0];
}

/** Resolve the plan from a server-seeded naira amount. */
export function planByAmount(amount: unknown): Plan | undefined {
  const value = Number(amount);
  if (!Number.isFinite(value)) return undefined;
  return PLANS.find((plan) => plan.amount === value);
}

/** Existing payments before the two-tier switch were ₦750 / 6 months. */
export function monthsForAmount(amount: unknown): number {
  const plan = planByAmount(amount);
  if (plan) return plan.months;
  return Number(amount) === 750 ? 6 : 3;
}

export function money(value: number) {
  return `₦${value.toLocaleString("en-NG")}`;
}

/** "₦1,500 · 3 months" */
export function planLabel(plan: Plan) {
  return `${money(plan.amount)} · ${plan.short}`;
}
