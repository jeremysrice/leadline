import type { Lead } from "@/lib/types";

// Pages and API routes can each load this module separately; keeping the array
// on globalThis makes them share one list within the same server process.
const globalForLeads = globalThis as typeof globalThis & { __leadlineLeads?: Lead[] };

export const leads: Lead[] = (globalForLeads.__leadlineLeads ??= [
  { id: "LL-001", customerName: "Maria Lopez", status: "new", service: "Tree removal", quoteAmount: 0 },
  { id: "LL-002", customerName: "Oak Street Apartments", status: "quoted", service: "Stump grinding (3 stumps)", quoteAmount: 650 },
  { id: "LL-003", customerName: "James Carter", status: "follow-up", service: "Tree trimming / limbing", quoteAmount: 425 },
  { id: "LL-004", customerName: "Riverside Church", status: "won", service: "Storm cleanup", quoteAmount: 1800 },
  { id: "LL-005", customerName: "Dana Whitfield", status: "lost", service: "Tree removal (2 pines)", quoteAmount: 2400 },
  { id: "LL-006", customerName: "Kevin Patel", status: "follow-up", service: "Hedge and shrub trimming", quoteAmount: 300 },
]);
