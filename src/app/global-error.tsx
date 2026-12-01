"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

/**
 * Global error boundary. `error.tsx` only catches errors inside the normal
 * route tree; it cannot catch a throw in the ROOT layout itself. `global-error`
 * is the last line of defence for those — it replaces the whole document, so it
 * ships its own <html>/<body>. Kept intentionally minimal (no shared
 * components, which might be what failed) and self-contained.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error, { tags: { boundary: "global-error" }, extra: { digest: error.digest } });
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, sans-serif",
          background: "#0a0a0a",
          color: "#f5f5f5",
          padding: "24px",
        }}
      >
        <div style={{ maxWidth: 440, textAlign: "center" }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, margin: "0 0 8px" }}>Something went wrong</h1>
          <p style={{ color: "#a3a3a3", lineHeight: 1.5, margin: "0 0 20px" }}>
            An unexpected error stopped the page from loading. Your data is safe.
          </p>
          {error.digest && (
            <p style={{ fontSize: 12, color: "#737373", margin: "0 0 20px" }}>Error reference: {error.digest}</p>
          )}
          <button
            onClick={reset}
            style={{
              cursor: "pointer",
              border: "none",
              borderRadius: 10,
              padding: "10px 20px",
              fontWeight: 700,
              background: "#e11d2a",
              color: "#fff",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
