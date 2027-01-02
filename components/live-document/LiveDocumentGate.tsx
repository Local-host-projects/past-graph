import Link from "next/link";
import { ALL_DOCS } from "@/lib/livedoc/docs";

/**
 * Premium gate shown instead of the Live Documents library or a document when
 * the visitor is signed out or on the free shelf. Server-rendered; the AI
 * route independently enforces the same entitlement.
 */
export default function LiveDocumentGate({
  signedIn,
  next,
  docTitle,
}: {
  signedIn: boolean;
  next: string;
  docTitle?: string;
}) {
  const nextParam = encodeURIComponent(next);
  const samples = ALL_DOCS.slice(0, 6);
  return (
    <div className="ld-page ld-gate-page">
      <div className="ld-wrap">
        <header className="ld-index-head ld-gate-head">
          <div className="ld-crumbs">
            <span>Past Graph</span>
            <span aria-hidden="true">/</span>
            <span>Premium</span>
            {docTitle ? (
              <>
                <span aria-hidden="true">/</span>
                <span>Live Documents</span>
              </>
            ) : null}
          </div>
          <span className="ld-gate-badge">PREMIUM · LIVE DOCUMENTS</span>
          <h1>{docTitle ? `${docTitle} is a Live Document` : "Live Documents"}</h1>
          <p className="ld-index-lead">
            A Live Document is a page bound to a working model: the model owns the truth and the explanation is
            built from its state. Move a control, test a checked claim, work backwards from a live number and
            attach your own notes. The library is part of Past Graph Premium.
          </p>
          <div className="ld-gate-actions">
            <Link href="/pricing" className="ld-btn">
              Get Premium · from ₦1,500
            </Link>
            {!signedIn ? (
              <>
                <Link href={`/login?next=${nextParam}`} className="ld-btn ld-btn-ghost">
                  Sign in
                </Link>
                <Link href={`/signup?next=${nextParam}`} className="ld-btn ld-btn-ghost">
                  Create a free account
                </Link>
              </>
            ) : (
              <Link href="/account" className="ld-btn ld-btn-ghost">
                Back to account
              </Link>
            )}
          </div>
          {signedIn ? (
            <p className="ld-fine">
              You are signed in on the free shelf. Premium unlocks all {ALL_DOCS.length} Live Documents, the full
              archive and AI wording.
            </p>
          ) : (
            <p className="ld-fine">
              Already Premium? Sign in to open all {ALL_DOCS.length} Live Documents. ₦1,500 covers a three-month term;
              ₦3,000 covers the full six-month season.
            </p>
          )}
          <div className="ld-gate-preview" aria-label="Sample Live Documents">
            {samples.map((doc) => (
              <span key={doc.slug} className="ld-gate-chip">
                {doc.title}
              </span>
            ))}
          </div>
          <p className="ld-fine ld-index-caveat">
            Built-in models are honest teaching models: where a constant or slope is assumed it is stated on the
            document itself. They are not empirical measurements or exam predictions.
          </p>
        </header>
      </div>
    </div>
  );
}
