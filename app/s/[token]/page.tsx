import type { Metadata } from "next";
import ShareSetView from "@/components/ShareSetView";

export const metadata: Metadata = {
  title: "A study set shared with you · Past Graph",
  description: "Read the passages, watch the moments and answer the questions attached to each one.",
  robots: { index: false, follow: false },
};

export default async function SharedSetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ShareSetView token={token} />;
}
