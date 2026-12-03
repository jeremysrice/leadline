"use client";

import { useEffect, useState } from "react";
import type { Lead } from "@/lib/types";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export default function Home() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    fetch("/api/leads")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Request failed with status ${res.status}`);
        }
        return res.json() as Promise<Lead[]>;
      })
      .then((data) => {
        if (!ignore) setLeads(data);
      })
      .catch((err: unknown) => {
        if (!ignore) setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div className="page">
      <header className="site-header">
        <div className="container site-header-inner">
          <span className="brand">LeadLine</span>
          <span className="tagline">Track every quote from first call to closed job.</span>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="container">
            <h1>Never lose track of a lead again.</h1>
            <p className="hero-subhead">
              LeadLine keeps every customer, quote, and follow-up in one place so
              you can spend less time chasing paperwork and more time on the job.
            </p>
            <button type="button" className="btn-primary">
              Add a lead
            </button>
          </div>
        </section>

        <section className="leads" aria-labelledby="leads-heading">
          <div className="container">
            <h2 id="leads-heading">Current leads</h2>
            {loading && <p className="leads-status">Loading leads…</p>}
            {error && (
              <p className="leads-error" role="alert">
                Couldn&apos;t load leads: {error}
              </p>
            )}
            <ul className="lead-grid">
              {leads.map((lead) => (
                <li key={lead.id} className="lead-card">
                  <div className="lead-card-top">
                    <span className="lead-id">{lead.id}</span>
                    <span className={`status-pill status-${lead.status}`}>
                      {lead.status}
                    </span>
                  </div>
                  <h3 className="lead-name">{lead.customerName}</h3>
                  <p className="lead-service">{lead.service}</p>
                  <p className="lead-amount">
                    {lead.quoteAmount > 0
                      ? currency.format(lead.quoteAmount)
                      : "Not quoted yet"}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
