import type { Metadata } from "next";
import RecapApp from "@/components/RecapApp";

export const metadata: Metadata = {
  title: "Monthly recap · Past Graph",
  description: "A premium review of the month: time, subjects, steps and the six-month trajectory.",
};

export default function Page() {
  return <RecapApp />;
}
