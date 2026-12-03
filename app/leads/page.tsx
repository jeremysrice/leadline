import { io } from "next/cache";
import { Suspense } from "react";
import { leads } from "@/lib/leads";
import LeadView from "./LeadView";

// With cacheComponents on, per-request data must sit inside <Suspense>.
// The heading and fallback are prerendered into the static shell, and the
// lead list streams in at request time.
export default function LeadsPage() {
  return (
    <div className="page">
      <header className="site-header">
        <div className="container site-header-inner">
          <span className="brand">LeadLine</span>
          <span className="tagline">Track every quote from first call to closed job.</span>
        </div>
      </header>

      <main>
        <section className="leads-index">
          <div className="container">
            <h1 className="page-title">All leads</h1>
            <Suspense fallback={<p className="leads-status">Loading leads…</p>}>
              <LeadList />
            </Suspense>
          </div>
        </section>
      </main>
    </div>
  );
}

// Read the data directly instead of fetching our own API over HTTP (which
// needs a hard-coded host and fails at build time). io() keeps this out of
// the prerendered shell so the list is current on every request.
async function LeadList() {
  await io();
  return <LeadView leads={leads} />;
}
