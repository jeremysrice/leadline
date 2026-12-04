"use client";

import { useId, useState } from "react";
import type { Lead } from "@/lib/types";

type Props = {
  onAdd: (lead: Lead) => void;
  // Lets the parent focus the name field (e.g. from the empty-state CTA).
  nameInputRef?: React.Ref<HTMLInputElement>;
};

export default function AddLeadForm({ onAdd, nameInputRef }: Props) {
  const [customerName, setCustomerName] = useState("");
  const [service, setService] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  const canSubmit = customerName.trim() !== "" && !submitting;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerName: customerName.trim(), service: service.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error ?? `Request failed with status ${res.status}`);
      }
      onAdd(data as Lead);
      setCustomerName("");
      setService("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="add-lead-form" onSubmit={handleSubmit} aria-label="Add a lead">
      <div className="form-field">
        <label htmlFor={`${id}-name`}>Customer name</label>
        <input
          id={`${id}-name`}
          ref={nameInputRef}
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          required
        />
      </div>
      <div className="form-field">
        <label htmlFor={`${id}-service`}>Service</label>
        <input
          id={`${id}-service`}
          value={service}
          onChange={(e) => setService(e.target.value)}
        />
      </div>
      <button type="submit" className="add-lead-btn" disabled={!canSubmit}>
        {submitting ? "Adding..." : "Add lead"}
      </button>
      {error && (
        <p className="leads-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
