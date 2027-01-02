import type { Metadata } from "next";
import ShareSetInbox from "@/components/ShareSetInbox";

export const metadata: Metadata = {
  title: "Your shares · Past Graph",
  description: "Every reading and lecture you shared, with every respondent and perspective.",
  robots: { index: false, follow: false },
};

export default function SharesPage() {
  return <ShareSetInbox />;
}
