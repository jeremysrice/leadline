"use client";

import { useId, useState } from "react";
import type { Lead } from "@/lib/types";

const STATUSES: Lead["status"][] = ["new", "quoted", "follow-up", "won", "lost"];

type Props = {
  lead: Lead;
  onSaved: (lead: Lead) => void;
  onCancel: () => void;
};

export default function LeadEditForm({ lead, onSaved, onCancel }: Props) {
  const [customerName, setCustomerName] = useState(lead.customerName);
  const [service, setService] = useState(lead.service);
  const [status, setStatus] = useState<Lead["status"]>(lead.status);
  const [quoteAmount, setQuoteAmount] = useState(String(lead.quoteAmount));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  const canSave = customerName.trim() !== "" && quoteAmount.trim() !== "" && !saving;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSave) return;

    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/leads/${encodeURIComponent(lead.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim(),
          service: service.trim(),
          status,
          quoteAmount: Number(quoteAmount),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error ?? `Request failed with status ${res.status}`);
      }
      onSaved(data as Lead);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="lead-edit-form" onSubmit={handleSubmit} aria-label={`Edit ${lead.customerName}`}>
      <div className="form-field">
        <label htmlFor={`${id}-name`}>Customer name</label>
        <input
          id={`${id}-name`}
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          required
        />
      </div>
      <div className="form-field">
        <label htmlFor={`${id}-service`}>Service</label>
        <input id={`${id}-service`} value={service} onChange={(e) => setService(e.target.value)} />
      </div>
      <div className="form-field">
        <label htmlFor={`${id}-status`}>Status</label>
        <select
          id={`${id}-status`}
          value={status}
          onChange={(e) => setStatus(e.target.value as Lead["status"])}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <div className="form-field">
        <label htmlFor={`${id}-quote`}>Quote ($)</label>
        <input
          id={`${id}-quote`}
          type="number"
          min={0}
          step={1}
          value={quoteAmount}
          onChange={(e) => setQuoteAmount(e.target.value)}
          required
        />
      </div>
      <div className="form-actions">
        <button type="submit" className="save-btn" disabled={!canSave}>
          {saving ? "Saving..." : "Save"}
        </button>
        <button type="button" className="edit-btn" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      </div>
      {error && (
        <p className="leads-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
