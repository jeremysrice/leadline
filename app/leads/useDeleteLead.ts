import { useState } from "react";
import type { Lead } from "@/lib/types";

export function useDeleteLead(onDelete: (id: string) => void) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; message: string } | null>(null);

  async function deleteLead(lead: Lead) {
    if (!window.confirm(`Delete ${lead.customerName}? This can't be undone.`)) return;

    setDeletingId(lead.id);
    setError(null);
    try {
      const res = await fetch(`/api/leads/${encodeURIComponent(lead.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? `Request failed with status ${res.status}`);
      }
      onDelete(lead.id);
    } catch (err) {
      setError({
        id: lead.id,
        message: err instanceof Error ? err.message : "Something went wrong.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  return { deletingId, error, deleteLead };
}
