import Link from "next/link";
import type { Metadata } from "next";
import CheckoutSection from "@/components/CheckoutSection";
import { PLANS, money } from "@/lib/plans";

export const metadata: Metadata = { title: "Premium — Past Graph" };

const included = [
  "Every year 2000–2020 — the full archive",
  "Constructive multi-step questions with step-by-step reveals",
  "Deep-dive videos with quiz checkpoints at every section",
  "The deep article shelf and the advanced sims",
  "Every book and article club, including the 2027 Wounds to Wings circle",
  "The monthly Wrapped recap and the six-month post-JAMB progress graph",
  "Live recommendation column while you practise",
];

export default function Pricing() {
  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14">
      <div className="text-center">
        <p className="chip" style={{ margin: "0 auto" }}>Past Graph Premium</p>
        <h1 className="display text-[38px] sm:text-[54px] mt-4">
          Two ways in.<br />One full archive.
        </h1>
        <p className="muted text-[16px] mt-3 max-w-[54ch] mx-auto leading-relaxed">
          {money(1500)} for three months, or {money(3000)} for the whole six-month UTME season.
          One payment, no renewal traps, no per-subject fees. The recent years stay free forever.
        </p>
      </div>

      <div className="mt-10 grid lg:grid-cols-[1fr_1fr] gap-4 items-start">
        <div className="grid gap-4">
          <div className="card p-6">
            <h2 className="text-[20px] font-semibold tracking-tight">Free</h2>
            <p className="text-[13px] muted mt-0.5">No account required to start</p>
            <p className="display text-[40px] mt-4">₦0</p>
            <ul className="mt-4 grid gap-2 text-[14px]">
              <li>2021–2026 practice sets in every subject — economics included</li>
              <li>Free field kit on every free question: rule, trap, drill and the earned method</li>
              <li>Lab cards on every starter sim: three things to prove, plus the exam-eye note</li>
              <li>Free video shelf with timed pop-ups and section quizzes</li>
              <li>Starter articles, every open sim, and Pathfinder combinations</li>
              <li>The Projectile Reading Room, plus highlights and margin notes on every reading surface</li>
            </ul>
            <Link href="/practice" className="btn btn-secondary w-full mt-6">Start free</Link>
          </div>

          <div className="card-flat p-5 text-[13.5px] muted leading-relaxed">
            <strong className="text-[var(--ink)]">Why two plans?</strong> A three-month pass matches one school term
            and lowers the first step. The six-month pass covers the full UTME cycle and keeps the post-JAMB progress
            graph. Both are one payment; neither renews itself.
          </div>
        </div>

        <div className="card p-6" style={{ boxShadow: "5px 6px 0 rgba(32,26,17,0.18), 0 18px 50px rgba(255,99,32,0.16)" }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[20px] font-semibold tracking-tight">Premium</h2>
              <p className="text-[13px] muted mt-0.5">Choose a pass · one payment</p>
            </div>
            <span className="chip" style={{ background: "var(--leaf)", color: "var(--ink)" }}>Full archive</span>
          </div>

          <div className="pricing-plan-list mt-4">
            {PLANS.map((plan) => (
              <div className="pricing-plan-row" key={plan.id}>
                <div className="min-w-0">
                  <p className="pricing-plan-name">
                    {plan.name}
                    {plan.badge && <span className="pricing-plan-badge">{plan.badge}</span>}
                  </p>
                  <p className="pricing-plan-meta">{plan.short} · {plan.includes}</p>
                </div>
                <p className="pricing-plan-price">{money(plan.amount)}</p>
              </div>
            ))}
          </div>

          <p className="text-[12.5px] muted mt-3">
            Every pass includes the same full archive; only the length changes.
          </p>

          <ul className="mt-4 grid gap-2 text-[14px]">
            {included.map((x) => <li key={x}>{x}</li>)}
          </ul>

          <CheckoutSection />
        </div>
      </div>

      <div className="card-flat p-5 mt-6 text-[13.5px] muted leading-relaxed">
        <strong className="text-[var(--ink)]">Why these prices?</strong> {money(1500)} for a term is pocket money
        against a season of premium prep, and {money(3000)} for six months keeps the per-month cost at {money(500)}
        without a subscription that silently renews. Launch discounts can come later — the anchor shouldn&apos;t start low.
      </div>
    </div>
  );
}
