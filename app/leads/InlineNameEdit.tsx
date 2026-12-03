"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Lead } from "@/lib/types";

// How long a single click waits to see if it's the start of a double-click.
const DOUBLE_CLICK_MS = 250;

type Props = {
  lead: Lead;
  onUpdate: (lead: Lead) => void;
  onEditingChange?: (editing: boolean) => void;
};

export default function InlineNameEdit({ lead, onUpdate, onEditingChange }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(lead.customerName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Set once Enter/Escape/blur has handled the edit, so the blur that follows
  // Enter or Escape can't save a second time.
  const finished = useRef(false);
  const href = `/leads/${lead.id}`;

  function startEditing() {
    if (clickTimer.current) {
      clearTimeout(clickTimer.current);
      clickTimer.current = null;
    }
    setValue(lead.customerName);
    setError(null);
    finished.current = false;
    setEditing(true);
    onEditingChange?.(true);
  }

  function stopEditing() {
    finished.current = true;
    setEditing(false);
    setError(null);
    onEditingChange?.(false);
  }

  async function save() {
    if (finished.current || saving) return;
    const name = value.trim();
    if (!name || name === lead.customerName) {
      stopEditing(); // blank or unchanged: close without saving
      return;
    }

    finished.current = true;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/leads/${encodeURIComponent(lead.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerName: name }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error ?? `Request failed with status ${res.status}`);
      }
      onUpdate(data as Lead);
      stopEditing();
    } catch (err) {
      finished.current = false; // stay open so the user can retry or press Escape
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <>
        <input
          className="inline-name-input"
          value={value}
          autoFocus
          readOnly={saving}
          aria-label={`Customer name for ${lead.id}`}
          aria-busy={saving}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void save();
            } else if (e.key === "Escape") {
              e.preventDefault();
              stopEditing();
            }
          }}
          onBlur={() => void save()}
        />
        {error && (
          <span className="inline-name-error" role="alert">
            {error}
          </span>
        )}
      </>
    );
  }

  return (
    <Link
      href={href}
      prefetch={false}
      title="Double-click to rename"
      onClick={(e) => {
        // Keyboard activation (detail 0) and modified clicks navigate normally.
        if (e.detail === 0 || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
          return;
        }
        e.preventDefault();
        if (e.detail > 1) return; // second click of a double-click
        clickTimer.current = setTimeout(() => {
          clickTimer.current = null;
          router.push(href);
        }, DOUBLE_CLICK_MS);
      }}
      onDoubleClick={startEditing}
    >
      {lead.customerName}
    </Link>
  );
}
