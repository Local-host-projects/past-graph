import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Logo from "@/components/Logo";
import SoundToggle from "@/components/SoundToggle";
import StudyAmbience from "@/components/StudyAmbience";
import RegisterSW from "@/components/RegisterSW";
import MobileNav from "@/components/MobileNav";
import FlaggedNavLinks from "@/components/FlaggedNavLinks";
import FeatureOffNotice from "@/components/FeatureOffNotice";
import { AuthProvider } from "@/components/AuthProvider";
import { HeaderJoinFree, FooterCreateAccount } from "@/components/AuthLinks";
import "./globals.css";

/* Self-hosted so a production build never waits on fonts.googleapis.com.
   The woff2 files are the variable latin subsets. */
const bricolage = localFont({
  src: "./fonts/bricolage-grotesque.woff2",
  variable: "--font-bricolage",
  display: "swap",
  weight: "200 800",
});
const instrument = localFont({
  src: "./fonts/instrument-sans.woff2",
  variable: "--font-instrument",
  display: "swap",
  weight: "400 700",
});
const spline = localFont({
  src: "./fonts/spline-sans-mono.woff2",
  variable: "--font-spline",
  display: "swap",
  weight: "300 700",
});

export const metadata: Metadata = {
  title: "Past Graph — Every JAMB question, connected",
  description:
    "The complete catalog of GCE/JAMB (UTME) past questions from 2000–2025, threaded into articles, live simulations and the best YouTube explainers on every path.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Past Graph",
  },
};

export const viewport: Viewport = {
  themeColor: "#f5f0e4",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${instrument.variable} ${spline.variable}`}>
      <body>
        <AuthProvider>

        {/* Floating pill chrome — content slides underneath it */}
        <div className="fixed left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-16px)]" style={{ top: "calc(12px + env(safe-area-inset-top))" }}>
          <nav
            className="glass-ink rounded-full pl-4 pr-2.5 h-12 flex items-center gap-1 overflow-x-auto no-scrollbar"
            style={{ boxShadow: "3px 4px 0 rgba(32,26,17,0.25)" }}
            aria-label="Main"
          >
            <a href="/" aria-label="Past Graph home" className="flex items-center gap-2 pr-3 shrink-0">
              <Logo className="h-6 w-6" />
              <span className="text-[15px] font-semibold tracking-tight whitespace-nowrap" style={{ fontFamily: "var(--font-display)" }}>
                Past Graph
              </span>
            </a>
            <FlaggedNavLinks />
            <span aria-hidden="true" className="hidden sm:block w-px h-5 mx-1 shrink-0" style={{ background: "rgba(245,240,228,0.25)" }} />
            <a href="/search" className="pill-link hidden sm:inline-flex shrink-0">Search</a>
            <span className="hidden sm:inline-flex shrink-0"><SoundToggle /></span>
            <HeaderJoinFree />
            <a
              href="/account"
              className="shrink-0 ml-1 rounded-full px-4 py-1.5 text-[13.5px] font-semibold"
              style={{ background: "var(--leaf)", color: "var(--ink)", border: "1.5px solid var(--line)" }}
            >
              Account
            </a>
          </nav>
        </div>

        <main className="app-main">{children}</main>

        <footer className="mt-20" style={{ borderTop: "1.5px solid var(--line)" }}>
          <div className="max-w-5xl mx-auto px-6 pt-10 pb-28 sm:pb-10 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] muted">
            <span className="flex items-center gap-2">
              <Logo className="h-5 w-5" />
              <span>© {new Date().getFullYear()} Past Graph. Questions are reconstructed for study.</span>
            </span>
            <div className="flex gap-6">
              <a href="/pricing" className="link-muted">Premium</a>
              <a href="/music" className="link-muted">Music</a>
              <a href="/shares" className="link-muted">Study sets</a>
              <a href="/clubs" className="link-muted">Clubs</a>
              <a href="/progress" className="link-muted">Progress</a>
              <a href="/pathfinder" className="link-muted">Pathfinder</a>
              <FooterCreateAccount />
              <a href="/account" className="link-muted">Account</a>
            </div>
          </div>
        </footer>

        <RegisterSW />
        <StudyAmbience />
        <FeatureOffNotice />
        <MobileNav />
        </AuthProvider>
      </body>
    </html>
  );
}
