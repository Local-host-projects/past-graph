import type { Metadata } from "next";
import StepsFeedApp from "@/components/steps/StepsFeedApp";

export const metadata: Metadata = {
  title: "Step feed — Past Graph",
  description:
    "Multi-step trails and branching role-play worlds: transform equations, order a bill into law, post a ledger, compute national income, and steer a market through subsidies, ceilings and tax incidence.",
};

export default function Page() {
  return <StepsFeedApp />;
}
