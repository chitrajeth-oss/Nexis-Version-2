import type { Lead, Message } from "@/data/leads";

export function parseEmailContent(msg: Message): { subject: string; body: string } {
  const text = msg.content.trim();
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const subject = lines[0]?.slice(0, 140) || "(no subject)";
  const body = lines.length > 1 ? lines.slice(1).join("\n") : text;
  return { subject, body };
}

export function emailMessagesForLead(lead: Lead): Message[] {
  return [...lead.messages]
    .filter((m) => m.channel === "email")
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export function resolveEmailMessage(lead: Lead, messageId: string): Message | undefined {
  const decoded = decodeURIComponent(messageId);
  return emailMessagesForLead(lead).find((m) => m.id === decoded || m.id === messageId);
}

/** Latest inbound email to reply to; falls back to newest email in thread. */
export function primaryInboxEmailMessage(lead: Lead): Message | undefined {
  const emails = emailMessagesForLead(lead);
  return emails.find((m) => m.from === "lead") ?? emails[0];
}
