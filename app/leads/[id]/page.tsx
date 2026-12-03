import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { leads } from "@/lib/leads";
import { currency } from "@/lib/format";

// Prerender a page for every known lead at build time. Cache Components
// requires at least one param here; ids not listed still render on request.
export async function generateStaticParams() {
  return leads.map((lead) => ({ id: lead.id }));
}

export default async function LeadPage({ params }: PageProps<"/leads/[id]">) {
  const { id } = await params;

  return (
    <div className="page">
      <header className="site-header">
        <div className="container site-header-inner">
          <Link href="/" className="brand">
            LeadLine
          </Link>
          <span className="tagline">Track every quote from first call to closed job.</span>
        </div>
      </header>

      <main>
        <section className="leads">
          <div className="container">
            <p>
              <Link href="/leads">&larr; Back to all leads</Link>
            </p>
            {/* Per-request data: must sit inside <Suspense> with cacheComponents.
                The shell above prerenders; the lead streams in per request. */}
            <Suspense fallback={<p className="leads-status">Loading lead…</p>}>
              <LeadDetail id={id} />
            </Suspense>
          </div>
        </section>
      </main>
    </div>
  );
}

// Read the lead directly (see app/leads/page.tsx for why not fetch()).
async function LeadDetail({ id }: { id: string }) {
  await io();
  const lead = leads.find((l) => l.id === id);

  if (!lead) {
    return (
      <p className="leads-status" role="alert">
        Lead not found.
      </p>
    );
  }

  return (
    <article className="lead-card">
      <h1 className="lead-name">{lead.customerName}</h1>
      <dl className="lead-details">
        <dt>Status</dt>
        <dd>
          <span className={`status-pill status-${lead.status}`}>{lead.status}</span>
        </dd>
        <dt>Service</dt>
        <dd>{lead.service}</dd>
        <dt>Quote</dt>
        <dd className="lead-amount">{currency.format(lead.quoteAmount)}</dd>
      </dl>
    </article>
  );
}
