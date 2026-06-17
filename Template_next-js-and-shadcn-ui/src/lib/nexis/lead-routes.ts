import type { Lead } from "@/data/leads";
import { primaryInboxEmailMessage } from "@/lib/nexis/email-message-view";

export type EmailDetailFrom = "contacts" | "inbox";

const FROM_CONTACTS = "from=contacts";

/** True when a lead view was opened from the Contacts page. */
export function isContactsContext(from: string | null | undefined): boolean {
  return from === "contacts";
}

/** @deprecated Use isContactsContext */
export function isContactsEmailContext(from: string | null | undefined): boolean {
  return isContactsContext(from);
}

/** Canonical lead thread page — email/SMS tabs + contact rail (detail email view). */
export function leadDetailPath(
  leadId: string,
  tab?: "all" | "email" | "text" | "whatsapp" | "agent-notes" | "documents",
  from?: EmailDetailFrom,
): string {
  const params = new URLSearchParams();
  if (tab) {
    params.set("tab", tab);
  }
  if (from === "contacts") {
    params.set("from", "contacts");
  }
  const q = params.toString();
  const base = `/leads/${encodeURIComponent(leadId)}`;
  return q ? `${base}?${q}` : base;
}

/** Contacts page → thread workspace for one lead (screenshot layout). */
export function leadContactThreadPath(lead: Lead): string {
  return leadDetailPath(lead.id, undefined, "contacts");
}

/** Single email detail view for a lead thread message. */
export function leadEmailDetailPath(
  leadId: string,
  messageId: string,
  from?: EmailDetailFrom,
): string {
  const base = `/leads/${encodeURIComponent(leadId)}/email/${encodeURIComponent(messageId)}`;
  if (from === "contacts") {
    return `${base}?${FROM_CONTACTS}`;
  }
  return base;
}

/** Inbox / contacts entry — latest inbound email with reply, else thread page. */
export function leadPrimaryEmailPath(lead: Lead, from?: EmailDetailFrom): string {
  const email = primaryInboxEmailMessage(lead);
  if (email) {
    return leadEmailDetailPath(lead.id, email.id, from);
  }
  return leadDetailPath(lead.id, undefined, from);
}
