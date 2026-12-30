"use client";

import Link from "next/link";

import { usePathname } from "next/navigation";
import { routeEnabled } from "@/lib/features";
import { useFeatureFlags } from "@/lib/use-features";

/**
 * A switched-off feature keeps its route alive (old links and data must not
 * break) but the shell states plainly that the owner closed the entrance.
 */
export default function FeatureOffNotice() {
  const pathname = usePathname();
  const flags = useFeatureFlags();
  if (!flags || routeEnabled(pathname, flags)) return null;

  return (
    <div className="feature-off" role="status">
      <span>
        This area is switched off by the owner. Your notes, answers and links are still saved.
      </span>
      <Link href="/practice">Back to practice →</Link>
    </div>
  );
}
