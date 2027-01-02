import type { Metadata } from "next";
import ShareSetOwner from "@/components/ShareSetOwner";

export const metadata: Metadata = {
  title: "Share answers · Past Graph",
  description: "Every perspective gathered on one share, with its anchor sheet.",
  robots: { index: false, follow: false },
};

export default async function ShareSetOwnerPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ShareSetOwner token={token} />;
}
