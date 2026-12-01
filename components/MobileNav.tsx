"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/practice", label: "Practice", icon: "✎" },
  { href: "/feed", label: "Feed", icon: "≋" },
  { href: "/videos", label: "Videos", icon: "▶" },
  { href: "/articles", label: "Articles", icon: "¶" },
];

const moreLinks = [
  { href: "/sims", label: "Sims lab", note: "Interactive boards" },
  { href: "/pathfinder", label: "Pathfinder", note: "Your JAMB combination" },
  { href: "/search", label: "Search", note: "Find any topic or paper" },
  { href: "/pricing", label: "Premium", note: "₦750 · six-month season" },
  { href: "/account", label: "Account", note: "Progress and plan" },
];

export default function MobileNav() {
  const pathname = usePathname();
  const [more, setMore] = useState(false);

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
        {tabs.map((t) => (
          <a key={t.href} href={t.href} className="mobile-tab" data-on={active(t.href) ? "1" : "0"} aria-current={active(t.href) ? "page" : undefined}>
            <span className="mobile-tab-icon" aria-hidden="true">{t.icon}</span>
            <span>{t.label}</span>
          </a>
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
            <div className="px-3 pb-4">
              {moreLinks.map((l) => (
                <a key={l.href} href={l.href} className="mobile-more-link">
                  <span className="font-semibold text-[15px]">{l.label}</span>
                  <span className="block text-[12px] muted mt-0.5">{l.note}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
