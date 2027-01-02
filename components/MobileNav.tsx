"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthState } from "@/components/AuthProvider";
import { useFeatureFlags } from "@/lib/use-features";

const tabs = [
  { href: "/practice", label: "Practice", icon: "✎", flag: "practice" },
  { href: "/feed", label: "Feed", icon: "≋", flag: "feed" },
  { href: "/videos", label: "Videos", icon: "▶", flag: "videos" },
  { href: "/articles", label: "Articles", icon: "¶", flag: "articles" },
];

const moreLinks: { href: string; label: string; note: string; flag?: string }[] = [
  { href: "/music", label: "Music room", note: "43 local MP3s: 30 classical, 13 jazz", flag: "ambience" },
  { href: "/clubs", label: "Clubs", note: "Prompt-built clubs, topic rooms and shared texts", flag: "clubs" },
  { href: "/literature", label: "Literature notes", note: "The book of the year: notes and checkpoints", flag: "clubs" },
  { href: "/sims", label: "Sims lab", note: "Interactive boards", flag: "sims" },
  { href: "/pathfinder", label: "Pathfinder", note: "Your JAMB combination", flag: "pathfinder" },
  { href: "/share", label: "Share a moment", note: "Send a YouTube link with questions", flag: "external-share" },
  { href: "/shares", label: "Share", note: "Tag passages or timestamps, gather every perspective", flag: "collab-v2" },
  { href: "/live-document", label: "Live Document", note: "An interactive model and its prose, changing each other", flag: "mirror" },
  { href: "/search", label: "Search", note: "Find any topic or paper", flag: "search" },
  { href: "/pricing", label: "Premium", note: "From ₦1,500 · 3 or 6 months", flag: "pricing" },
  { href: "/signup", label: "Create account", note: "Start free, keep your progress", flag: "signup" },
  { href: "/account", label: "Account", note: "Progress and plan" },
  { href: "/progress", label: "Progress", note: "Six months, subject by subject", flag: "progress" },
];

export default function MobileNav() {
  const pathname = usePathname();
  const { signedIn } = useAuthState();
  const flags = useFeatureFlags();
  const [more, setMore] = useState(false);
  const visibleTabs = tabs.filter((tab) => !flags || flags[tab.flag] !== false);
  const visibleMoreLinks = moreLinks.filter(
    (link) =>
      (!link.flag || !flags || flags[link.flag] !== false) &&
      (link.href !== "/signup" || signedIn !== true)
  );

  useEffect(() => {
    setMore(false);
  }, [pathname]);

  useEffect(() => {
    if (!more) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMore(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [more]);

  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <nav className="mobile-tabs sm:hidden" aria-label="Primary">
        {visibleTabs.map((t) => (
          <Link key={t.href} href={t.href} className="mobile-tab" data-on={active(t.href) ? "1" : "0"} aria-current={active(t.href) ? "page" : undefined} onClick={() => setMore(false)}>
            <span className="mobile-tab-icon" aria-hidden="true">{t.icon}</span>
            <span>{t.label}</span>
          </Link>
        ))}
        <button type="button" className="mobile-tab" data-on={more ? "1" : "0"} aria-expanded={more} onClick={() => setMore((v) => !v)}>
          <span className="mobile-tab-icon" aria-hidden="true">⋯</span>
          <span>More</span>
        </button>
      </nav>

      {more && (
        <div className="mobile-more-backdrop sm:hidden" onClick={() => setMore(false)} role="presentation">
          <div className="mobile-more-sheet" role="dialog" aria-modal="true" aria-label="More destinations" onClick={(e) => e.stopPropagation()}>
            <div className="preview-grip" aria-hidden="true" />
            <div className="flex items-center justify-between px-5 pt-3 pb-2">
              <p className="mono text-[10.5px] tracking-[0.14em]" style={{ color: "var(--muted)" }}>MORE OF THE GRAPH</p>
              <button className="preview-close !w-10 !h-10" onClick={() => setMore(false)} aria-label="Close menu">✕</button>
            </div>
            <div className="mobile-more-list">
              {visibleMoreLinks.map((l) => (
                <Link key={l.href} href={l.href} className="mobile-more-link" onClick={() => setMore(false)}>
                  <span className="font-semibold text-[15px]">{l.label}</span>
                  <span className="block text-[12px] muted mt-0.5">{l.note}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
