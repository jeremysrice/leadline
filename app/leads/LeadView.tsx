"use client";

import { useEffect, useRef, useState } from "react";
import type { Lead } from "@/lib/types";
import LeadRows from "./LeadRows";
import LeadBoard from "./LeadBoard";
import AddLeadForm from "./AddLeadForm";

type Status = Lead["status"];
type Filter = "all" | Status;
type Sort = "newest" | "quote" | "name" | "custom";
type View = "list" | "board";

const STATUSES: Status[] = ["new", "quoted", "follow-up", "won", "lost"];
const FILTERS: Filter[] = ["all", ...STATUSES];
const SORTS: { value: Sort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "quote", label: "Quote" },
  { value: "name", label: "Name" },
  { value: "custom", label: "Custom order" },
];
const VIEWS: View[] = ["list", "board"];
const STORAGE_KEY = "leadline-leads";

export function applyFilterAndSort(leads: Lead[], filter: Filter, sort: Sort): Lead[] {
  const filtered = filter === "all" ? leads : leads.filter((l) => l.status === filter);
  // Custom order: keep the leads array exactly as it is.
  if (sort === "custom") return filtered;
  return [...filtered].sort((a, b) => {
    switch (sort) {
      case "newest":
        // Highest ID first; numeric compare so LL-010 sorts above LL-009.
        return b.id.localeCompare(a.id, undefined, { numeric: true });
      case "quote":
        return b.quoteAmount - a.quoteAmount;
      case "name":
        return a.customerName.localeCompare(b.customerName);
    }
  });
}

export default function LeadView({ leads: initialLeads }: { leads: Lead[] }) {
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  // False until the first localStorage read has happened, so the write
  // effect can't overwrite saved leads with the server's starting list.
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [view, setView] = useState<View>("list");
  // The empty-state CTA focuses the add form's name field.
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Runs once on mount: restore saved leads, if any.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // localStorage only exists in the browser, so this must run after
          // hydration; reading it during render would mismatch the server HTML.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setLeads(parsed as Lead[]);
        }
      }
    } catch {
      // Unreadable or corrupt storage: keep the server-fetched leads.
    }
    setLoaded(true);
  }, []);

  // Runs whenever leads change (after the first read): save them.
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(leads));
    } catch {
      // Storage full or unavailable: the in-memory list still works.
    }
  }, [leads, loaded]);

  const visible = applyFilterAndSort(leads, filter, sort);

  function handleUpdate(updated: Lead) {
    setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
  }

  function handleDelete(id: string) {
    setLeads((prev) => prev.filter((l) => l.id !== id));
  }

  // Move the dragged lead into the drop target's position. The localStorage
  // effect saves the new order because `leads` changes.
  function handleReorder(fromId: string, toId: string) {
    setLeads((prev) => {
      const from = prev.findIndex((l) => l.id === fromId);
      const to = prev.findIndex((l) => l.id === toId);
      if (from === -1 || to === -1 || from === to) return prev;
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }

  return (
    <>
      <AddLeadForm
        onAdd={(lead) => setLeads((prev) => [...prev, lead])}
        nameInputRef={nameInputRef}
      />

      <div className="lead-controls">
        <div className="control-group" role="group" aria-label="Filter by status">
          <span className="control-label">Filter</span>
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className={`control-btn${filter === f ? " is-active" : ""}`}
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="control-group" role="group" aria-label="Sort leads">
          <span className="control-label">Sort</span>
          {SORTS.map((s) => (
            <button
              key={s.value}
              type="button"
              className={`control-btn${sort === s.value ? " is-active" : ""}`}
              aria-pressed={sort === s.value}
              onClick={() => setSort(s.value)}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="control-group" role="group" aria-label="Layout">
          <span className="control-label">View</span>
          {VIEWS.map((v) => (
            <button
              key={v}
              type="button"
              className={`control-btn${view === v ? " is-active" : ""}`}
              aria-pressed={view === v}
              onClick={() => setView(v)}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {leads.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-card">
            <h2 className="empty-state-title">No leads yet</h2>
            <p className="empty-state-text">Add your first lead to start tracking quotes.</p>
            <button
              type="button"
              className="add-lead-btn"
              onClick={() => nameInputRef.current?.focus()}
            >
              Add your first lead
            </button>
          </div>
        </div>
      ) : visible.length === 0 ? (
        <p className="leads-status">No leads match this filter.</p>
      ) : view === "list" ? (
        <LeadRows
          leads={visible}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          reorderable={sort === "custom"}
          onReorder={handleReorder}
        />
      ) : (
        <LeadBoard leads={visible} onUpdate={handleUpdate} onDelete={handleDelete} />
      )}
    </>
  );
}
