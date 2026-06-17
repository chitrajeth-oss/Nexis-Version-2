import type { Lead } from "@/data/leads";
import { parseEmailContent } from "@/lib/nexis/email-message-view";

export type LeadSearchHitKind = "lead" | "email";

export type LeadSearchHit = {
  id: string;
  kind: LeadSearchHitKind;
  leadId: string;
  messageId?: string;
  name: string;
  email: string;
  subject?: string;
  preview?: string;
};

function matchesQuery(haystack: string, query: string): boolean {
  return haystack.toLowerCase().includes(query);
}

export function searchNexisLeads(leads: Lead[], rawQuery: string, limit = 10): LeadSearchHit[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return [];
  }

  const hits: LeadSearchHit[] = [];

  for (const lead of leads) {
    for (const msg of lead.messages) {
      if (msg.channel !== "email") {
        continue;
      }

      const { subject, body } = parseEmailContent(msg);
      const content = msg.content.trim();
      const emailMatch =
        matchesQuery(subject, q) || matchesQuery(body, q) || matchesQuery(content, q);

      if (!emailMatch) {
        continue;
      }

      hits.push({
        id: `email:${lead.id}:${msg.id}`,
        kind: "email",
        leadId: lead.id,
        messageId: msg.id,
        name: lead.name,
        email: lead.email,
        subject,
        preview: body.slice(0, 120) || content.slice(0, 120),
      });
    }
  }

  for (const lead of leads) {
    const leadMatch = matchesQuery(lead.name, q) || matchesQuery(lead.email, q);
    if (!leadMatch) {
      continue;
    }

    hits.push({
      id: `lead:${lead.id}`,
      kind: "lead",
      leadId: lead.id,
      name: lead.name,
      email: lead.email,
    });
  }

  hits.sort((a, b) => {
    if (a.kind !== b.kind) {
      return a.kind === "email" ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });

  return hits.slice(0, limit);
}
