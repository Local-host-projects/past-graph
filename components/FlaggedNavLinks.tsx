"use client";

import Link from "next/link";
import { useFeatureFlags } from "@/lib/use-features";

const NAV_LINKS = [
  { href: "/practice", label: "Practice", flag: "practice" },
  { href: "/feed", label: "Feed", flag: "feed" },
  { href: "/videos", label: "Videos", flag: "videos" },
  { href: "/articles", label: "Articles", flag: "articles" },
  { href: "/music", label: "Music", flag: "ambience" },
  { href: "/clubs", label: "Clubs", flag: "clubs" },
  { href: "/literature", label: "Literature", flag: "clubs" },
  { href: "/sims", label: "Sims", flag: "sims" },
  { href: "/pathfinder", label: "Pathfinder", flag: "pathfinder" },
  { href: "/share", label: "Share", flag: "external-share" },
  { href: "/shares", label: "Study sets", flag: "collab-v2" },
  { href: "/live-document", label: "Live Document", flag: "mirror" },
];

/** Top nav entries hide when the owner switches their feature off (REQ-029). */
export default function FlaggedNavLinks() {
  const flags = useFeatureFlags();
  const visible = NAV_LINKS.filter((link) => !flags || flags[link.flag] !== false);
  const music = visible.find((link) => link.href === "/music");
  return (
    <>
      {music && (
        <Link
          href={music.href}
          className="pill-link sm:hidden shrink-0"
          aria-label="Open the Music Room"
          title="Music Room"
        >
          ♪
        </Link>
      )}
      {visible.map((link) => (
        <Link key={link.href} href={link.href} className="pill-link hidden sm:inline-flex">
          {link.label}
        </Link>
      ))}
    </>
  );
}
