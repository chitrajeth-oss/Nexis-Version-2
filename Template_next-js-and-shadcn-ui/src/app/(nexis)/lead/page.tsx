import { redirect } from "next/navigation";

import { getPrioritizedLeads } from "@/data/leads";

export default function LeadEntryPage() {
  const [first] = getPrioritizedLeads();
  redirect(first ? `/lead/${first.id}` : "/today");
}
