import type { Metadata } from "next";
import ProgressApp from "@/components/ProgressApp";

export const metadata: Metadata = {
  title: "Six-month progress · Past Graph",
  description:
    "Post-JAMB performance across six months: overall accuracy, subject-level movement and the April exam window, built from recorded activity.",
};

export const dynamic = "force-dynamic";

export default function ProgressPage() {
  return <ProgressApp />;
}
