"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";

// Shown when the lead detail page throws. Same centered card as loading.tsx.
export default function LeadError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // A thrown value isn't always an Error, so check before reading it.
  const message =
    error instanceof Error && error.message
      ? error.message
      : "Something unexpected happened while loading this lead.";
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <main className="lead-error-page">
      <style>{`
        .lead-error-page {
          display: flex;
          justify-content: center;
          padding: 48px 24px;
        }
        .lead-error {
          width: 100%;
          max-width: 480px;
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-top: 4px solid #c0392b;
          border-radius: 12px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 12px;
        }
        .lead-error h1 {
          font-size: 1.25rem;
        }
        .lead-error-message {
          color: var(--muted);
          line-height: 1.5;
        }
        .lead-error-digest {
          font-family: var(--font-geist-mono), monospace;
          font-size: 0.8rem;
          color: var(--muted);
        }
        .lead-error .save-btn {
          margin-top: 6px;
        }
      `}</style>

      <div className="lead-error" role="alert">
        <h1>We couldn&rsquo;t load this lead</h1>
        <p className="lead-error-message">{message}</p>
        {digest && <p className="lead-error-digest">Reference: {digest}</p>}
        <button type="button" className="save-btn" onClick={() => retry()}>
          Try again
        </button>
      </div>
    </main>
  );
}
