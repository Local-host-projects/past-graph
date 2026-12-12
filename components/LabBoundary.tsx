"use client";

import { Component, type ReactNode } from "react";

/**
 * One broken lab must not blank the whole page. This catches render/lifecycle
 * failures inside a board (a missing geometry, a bad model import) and keeps
 * the rest of the shelf usable. Animation-frame errors still need their own
 * guards — a React boundary cannot catch those.
 */
export default class LabBoundary extends Component<
  { children: ReactNode; name?: string },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error(`Lab "${this.props.name ?? "unknown"}" failed to render`, error);
  }

  render() {
    if (this.state.failed) {
      return (
        <div
          className="rounded-xl p-4"
          style={{ background: "var(--bg-2)", border: "1px solid rgba(229,72,77,0.35)" }}
          role="alert"
        >
          <p className="text-[13px] font-semibold" style={{ color: "var(--red)" }}>
            This board could not load.
          </p>
          <p className="text-[12px] muted mt-1 leading-relaxed">
            The rest of the lab is still usable. Reload the page to give this model another try.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}
