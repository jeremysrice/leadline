import { connection } from "next/server";
import { leads } from "@/lib/leads";
import type { Lead } from "@/lib/types";

const STATUSES: Lead["status"][] = ["new", "quoted", "follow-up", "won", "lost"];

export async function GET() {
  // Run per request (not prerendered at build) so newly added leads show up.
  await connection();
  return Response.json(leads);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const input = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;

  const customerName = typeof input.customerName === "string" ? input.customerName.trim() : "";
  if (!customerName) {
    return Response.json({ error: "customerName is required." }, { status: 400 });
  }

  const service = typeof input.service === "string" ? input.service.trim() : "";
  const status = STATUSES.includes(input.status as Lead["status"])
    ? (input.status as Lead["status"])
    : "new";
  const quoteAmount =
    typeof input.quoteAmount === "number" && Number.isFinite(input.quoteAmount) && input.quoteAmount >= 0
      ? input.quoteAmount
      : 0;

  const lead: Lead = { id: nextLeadId(), customerName, status, service, quoteAmount };
  leads.push(lead);

  return Response.json(lead, { status: 201 });
}

// Highest existing LL-### number + 1, zero-padded to 3 digits.
function nextLeadId(): string {
  const max = leads.reduce((m, l) => Math.max(m, Number(l.id.slice(3)) || 0), 0);
  return `LL-${String(max + 1).padStart(3, "0")}`;
}
