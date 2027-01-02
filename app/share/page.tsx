import Link from "next/link";
import type { Metadata } from "next";
import ExternalShareComposer from "@/components/ExternalShareComposer";

export const metadata: Metadata = {
  title: "Share a YouTube moment · Past Graph",
  description:
    "Paste any public YouTube link, attach free questions and send one link. Answers come back grouped by question.",
};

export default function SharePage() {
  return (
    <>
      <div className="share2-crosslink">
        <div>
          <p className="share2-kicker">MORE THAN ONE MOMENT?</p>
          <p>
            A share carries up to twelve video moments, each with its own questions — scrub the timeline and
            press and hold to attach questions there. For an article, open it and highlight a passage or tag a
            section instead. You can make any share private, too.
          </p>
        </div>
        <Link href="/shares/new" className="btn btn-secondary !py-2 !px-4 !text-[13px]">
          Build a video share →
        </Link>
      </div>
      <ExternalShareComposer />
    </>
  );
}
