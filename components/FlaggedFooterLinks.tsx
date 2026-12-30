"use client";

import Link from "next/link";
import { useFeatureFlags } from "@/lib/use-features";

const LINKS = [
  { href: "/pricing", label: "Premium", flag: "pricing" },
  { href: "/music", label: "Music", flag: "ambience" },
  { href: "/shares", label: "Study sets", flag: "collab-v2" },
  { href: "/clubs", label: "Clubs", flag: "clubs" },
  { href: "/progress", label: "Progress", flag: "progress" },
  { href: "/pathfinder", label: "Pathfinder", flag: "pathfinder" },
];

/** Footer destinations follow the same owner switches as the top navigation. */
export default function FlaggedFooterLinks() {
  const flags = useFeatureFlags();
  return (
    <>
      {LINKS.filter((link) => !flags || flags[link.flag] !== false).map((link) => (
        <Link key={link.href} href={link.href} className="link-muted">
          {link.label}
        </Link>
      ))}
    </>
  );
}
