import type { Metadata } from "next";
import CollabAsk from "@/components/CollabAsk";

export const metadata: Metadata = {
  title: "Shared questions · Past Graph",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <CollabAsk token={token} />;
}
