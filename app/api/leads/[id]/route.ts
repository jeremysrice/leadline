import { leads } from "@/lib/leads";
import type { Lead } from "@/lib/types";

const STATUSES: Lead["status"][] = ["new", "quoted", "follow-up", "won", "lost"];

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const lead = leads.find((l) => l.id === id);

  if (!lead) {
    return Response.json({ error: "Lead not found" }, { status: 404 });
  }

  return Response.json(lead);
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const index = leads.findIndex((l) => l.id === id);
  if (index === -1) {
    return Response.json({ error: "Lead not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return Response.json({ error: "Request body must be a JSON object." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const updates: Partial<Lead> = {};
  const errors: string[] = [];

  if ("customerName" in input) {
    if (typeof input.customerName !== "string" || !input.customerName.trim()) {
      errors.push("customerName can't be blank.");
    } else {
      updates.customerName = input.customerName.trim();
    }
  }
  if ("service" in input) {
    if (typeof input.service !== "string") {
      errors.push("service must be a string.");
    } else {
      updates.service = input.service.trim();
    }
  }
  if ("status" in input) {
    if (!STATUSES.includes(input.status as Lead["status"])) {
      errors.push(`status must be one of: ${STATUSES.join(", ")}.`);
    } else {
      updates.status = input.status as Lead["status"];
    }
  }
  if ("quoteAmount" in input) {
    const q = input.quoteAmount;
    if (typeof q !== "number" || !Number.isFinite(q) || q < 0) {
      errors.push("quoteAmount must be a number 0 or more.");
    } else {
      updates.quoteAmount = q;
    }
  }

  if (errors.length > 0) {
    return Response.json({ error: errors.join(" ") }, { status: 400 });
  }

  const updated: Lead = { ...leads[index], ...updates };
  leads[index] = updated;
  return Response.json(updated);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const index = leads.findIndex((l) => l.id === id);
  if (index === -1) {
    return Response.json({ error: "Lead not found" }, { status: 404 });
  }

  leads.splice(index, 1);
  return new Response(null, { status: 204 });
}
