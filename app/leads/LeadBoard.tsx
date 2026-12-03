"use client";

import { useState } from "react";
import type { Lead } from "@/lib/types";
import { currency } from "@/lib/format";
import LeadEditForm from "./LeadEditForm";
import InlineNameEdit from "./InlineNameEdit";
import { useDeleteLead } from "./useDeleteLead";

const COLUMNS: { status: Lead["status"]; label: string }[] = [
  { status: "new", label: "New" },
  { status: "quoted", label: "Quoted" },
  { status: "follow-up", label: "Follow-up" },
  { status: "won", label: "Won" },
  { status: "lost", label: "Lost" },
];

type Props = {
  leads: Lead[];
  onUpdate: (lead: Lead) => void;
  onDelete: (id: string) => void;
};

export default function LeadBoard({ leads, onUpdate, onDelete }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const { deletingId, error, deleteLead } = useDeleteLead(onDelete);

  return (
    <div className="lead-board">
      {COLUMNS.map(({ status, label }) => {
        const inColumn = leads.filter((l) => l.status === status);
        return (
          <section key={status} className="board-column">
            <h2 className="board-column-title">
              <span className={`status-pill status-${status}`}>{label}</span>
              <span className="board-count">{inColumn.length}</span>
            </h2>
            {inColumn.map((lead) => (
              <article key={lead.id} className="lead-card">
                {editingId === lead.id ? (
                  <LeadEditForm
                    lead={lead}
                    onSaved={(updated) => {
                      onUpdate(updated);
                      setEditingId(null);
                    }}
                    onCancel={() => setEditingId(null)}
                  />
                ) : (
                  <>
                    <span className="lead-id">{lead.id}</span>
                    <h3 className="lead-name">
                      <InlineNameEdit lead={lead} onUpdate={onUpdate} />
                    </h3>
                    <p className="lead-service">{lead.service}</p>
                    <p className="lead-amount">{currency.format(lead.quoteAmount)}</p>
                    <div className="lead-card-actions">
                      <button
                        type="button"
                        className="edit-btn"
                        aria-label={`Edit ${lead.customerName}`}
                        onClick={() => setEditingId(lead.id)}
                        disabled={deletingId === lead.id}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="delete-btn"
                        aria-label={`Delete ${lead.customerName}`}
                        onClick={() => deleteLead(lead)}
                        disabled={deletingId !== null}
                      >
                        {deletingId === lead.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                    {error?.id === lead.id && (
                      <p className="leads-error" role="alert">
                        {error.message}
                      </p>
                    )}
                  </>
                )}
              </article>
            ))}
          </section>
        );
      })}
    </div>
  );
}
