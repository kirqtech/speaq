"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Global app error:", error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <html lang="en">
      <head>
        <title>speaq — Something went wrong</title>
      </head>
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          backgroundColor: "#090706",
          color: "#f5f1ea",
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: "420px",
            borderRadius: "22px",
            border: "1px solid rgba(245, 241, 234, 0.13)",
            backgroundColor: "#181310",
            padding: "28px",
            boxShadow: "0 24px 60px rgba(0, 0, 0, 0.65)",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: "11px",
              fontWeight: 600,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#f594a4",
            }}
          >
            Application error
          </p>
          <h1
            style={{
              margin: "10px 0 0",
              fontSize: "1.65rem",
              fontWeight: 500,
              lineHeight: 1.2,
              letterSpacing: "-0.02em",
            }}
          >
            Speaq hit a snag
          </h1>
          <p
            style={{
              margin: "12px 0 0",
              fontSize: "0.92rem",
              lineHeight: 1.55,
              color: "#a0988f",
            }}
          >
            Please try again. If the issue keeps happening, reload the page.
          </p>
          {digest && (
            <p
              style={{
                margin: "12px 0 0",
                fontSize: "12px",
                color: "#8c847b",
              }}
            >
              Reference: {digest}
            </p>
          )}
          <div style={{ marginTop: "24px", display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => retry()}
              style={{
                minHeight: "44px",
                padding: "0 18px",
                borderRadius: "12px",
                border: "none",
                backgroundColor: "#df7d54",
                color: "#0d0907",
                fontSize: "0.9rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Try again
            </button>
            <a
              href="/"
              style={{
                minHeight: "44px",
                padding: "0 18px",
                borderRadius: "12px",
                border: "1px solid rgba(245, 241, 234, 0.13)",
                backgroundColor: "#211a16",
                color: "#d9d1c6",
                fontSize: "0.9rem",
                fontWeight: 500,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              Return home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
