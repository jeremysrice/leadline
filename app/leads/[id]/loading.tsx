// Shown while a lead's page loads. Shaped like the lead card on
// app/leads/[id]/page.tsx: a title, then Status / Service / Quote rows.
export default function Loading() {
  return (
    <main className="lead-skeleton-page">
      <style>{`
        .lead-skeleton-page {
          display: flex;
          justify-content: center;
          padding: 48px 24px;
        }
        .lead-skeleton {
          width: 100%;
          max-width: 480px;
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 18px;
        }
        .lead-skeleton-bar {
          display: block;
          height: 12px;
          border-radius: 6px;
          background: linear-gradient(
            90deg,
            color-mix(in srgb, var(--card-bg), var(--foreground) 8%) 0%,
            color-mix(in srgb, var(--card-bg), var(--foreground) 14%) 50%,
            color-mix(in srgb, var(--card-bg), var(--foreground) 8%) 100%
          );
          background-size: 200% 100%;
          animation: lead-skeleton-shimmer 1.4s ease-in-out infinite;
        }
        .lead-skeleton-title {
          height: 22px;
          width: 60%;
          margin-bottom: 6px;
        }
        .lead-skeleton-row {
          display: grid;
          grid-template-columns: 72px 1fr;
          gap: 16px;
          align-items: center;
        }
        .lead-skeleton-label {
          height: 10px;
          opacity: 0.7;
        }
        @keyframes lead-skeleton-shimmer {
          from { background-position: 100% 0; }
          to { background-position: -100% 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .lead-skeleton-bar { animation: none; }
        }
        .lead-skeleton-sr {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip: rect(0 0 0 0);
          white-space: nowrap;
        }
      `}</style>

      <div className="lead-skeleton" role="status" aria-busy="true">
        <span className="lead-skeleton-sr">Loading lead…</span>
        <span className="lead-skeleton-bar lead-skeleton-title" aria-hidden="true" />
        {["40%", "75%", "30%"].map((width, i) => (
          <div className="lead-skeleton-row" key={i} aria-hidden="true">
            <span className="lead-skeleton-bar lead-skeleton-label" />
            <span className="lead-skeleton-bar" style={{ width }} />
          </div>
        ))}
      </div>
    </main>
  );
}
