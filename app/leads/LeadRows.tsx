"use client";

import { useState } from "react";
import type { Lead } from "@/lib/types";
import { currency } from "@/lib/format";
import LeadEditForm from "./LeadEditForm";
import InlineNameEdit from "./InlineNameEdit";
import { useDeleteLead } from "./useDeleteLead";

type Props = {
  leads: Lead[];
  onUpdate: (lead: Lead) => void;
  onDelete: (id: string) => void;
  reorderable: boolean;
  onReorder: (fromId: string, toId: string) => void;
};

export default function LeadRows({ leads, onUpdate, onDelete, reorderable, onReorder }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const { deletingId, error, deleteLead } = useDeleteLead(onDelete);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  // Rows stop being draggable while their name is being typed in, so
  // selecting text in the input doesn't start a row drag.
  const [nameEditingId, setNameEditingId] = useState<string | null>(null);

  function endDrag() {
    setDraggingId(null);
    setOverId(null);
  }

  return (
    <ul className="lead-rows">
      {leads.map((lead) =>
        editingId === lead.id ? (
          <li key={lead.id} className="lead-row is-editing">
            <LeadEditForm
              lead={lead}
              onSaved={(updated) => {
                onUpdate(updated);
                setEditingId(null);
              }}
              onCancel={() => setEditingId(null)}
            />
          </li>
        ) : (
          <li
            key={lead.id}
            className={[
              "lead-row",
              reorderable && nameEditingId !== lead.id && "is-draggable",
              draggingId === lead.id && "is-dragging",
              overId === lead.id && draggingId !== lead.id && "is-drop-target",
            ]
              .filter(Boolean)
              .join(" ")}
            draggable={reorderable && nameEditingId !== lead.id}
            onDragStart={
              reorderable
                ? (e) => {
                    e.dataTransfer.effectAllowed = "move";
                    // Firefox won't start a drag unless some data is set.
                    e.dataTransfer.setData("text/plain", lead.id);
                    setDraggingId(lead.id);
                  }
                : undefined
            }
            onDragOver={
              reorderable
                ? (e) => {
                    if (!draggingId) return;
                    e.preventDefault(); // allow dropping here
                    e.dataTransfer.dropEffect = "move";
                    if (overId !== lead.id) setOverId(lead.id);
                  }
                : undefined
            }
            onDrop={
              reorderable
                ? (e) => {
                    e.preventDefault();
                    if (draggingId && draggingId !== lead.id) onReorder(draggingId, lead.id);
                    endDrag();
                  }
                : undefined
            }
            onDragEnd={reorderable ? endDrag : undefined}
          >
            <span
              className={`status-dot dot-${lead.status}`}
              role="img"
              aria-label={lead.status}
              title={lead.status}
            />
            <span className="lead-row-name">
              <InlineNameEdit
                lead={lead}
                onUpdate={onUpdate}
                onEditingChange={(on) => setNameEditingId(on ? lead.id : null)}
              />
            </span>
            <span className="lead-row-service">{lead.service}</span>
            <span className="lead-row-amount">{currency.format(lead.quoteAmount)}</span>
            <div className="lead-actions">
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
              <p className="leads-error lead-row-error" role="alert">
                {error.message}
              </p>
            )}
          </li>
        ),
      )}
    </ul>
  );
}
