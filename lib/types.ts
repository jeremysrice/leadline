export interface Lead {
  id: string;
  customerName: string;
  status: "new" | "quoted" | "follow-up" | "won" | "lost";
  service: string;
  quoteAmount: number;
}
