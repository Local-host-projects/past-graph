import type { Metadata } from "next";
import { Suspense } from "react";
import ShareSetComposer from "@/components/ShareSetComposer";

export const metadata: Metadata = {
  title: "Build a study set · Past Graph",
  description:
    "Attach free questions to several article passages or video moments and send one link. Answers come back to the sender.",
  robots: { index: false, follow: false },
};

export default function NewShareSetPage() {
  return (
    <Suspense fallback={<p className="share2-muted py-20 text-center">Opening the composer…</p>}>
      <ShareSetComposer />
    </Suspense>
  );
}
