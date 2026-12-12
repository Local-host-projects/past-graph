import type { Metadata } from "next";
import ShareSetInbox from "@/components/ShareSetInbox";

export const metadata: Metadata = {
  title: "Your study sets · Past Graph",
  description: "Every multi-anchor reading and lecture you shared, with its respondents and answers.",
  robots: { index: false, follow: false },
};

export default function SharesPage() {
  return <ShareSetInbox />;
}
