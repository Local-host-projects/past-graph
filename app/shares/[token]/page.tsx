import type { Metadata } from "next";
import ShareSetOwner from "@/components/ShareSetOwner";

export const metadata: Metadata = {
  title: "Study-set answers · Past Graph",
  description: "The respondent sheet for one multi-anchor study set.",
  robots: { index: false, follow: false },
};

export default async function ShareSetOwnerPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ShareSetOwner token={token} />;
}
