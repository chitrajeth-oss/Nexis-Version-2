import type { Lead, Message } from "@/data/leads";
import { oneLineSnippet } from "@/lib/nexis/inbox-thread-rows";

export type ContactEmailRow = {
  id: string;
  sender: string;
  toLine: string;
  subject: string;
  preview: string;
  initials: string;
  occurredAt: string;
};

export type ContactListItem = {
  id: string;
  name: string;
  email: string;
  preview: string;
  initials: string;
};

function formatThreadEmailTimestamp(d: Date | string): string {
  return new Date(d).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function messageTimeMs(timestamp: Date | string): number {
  return new Date(timestamp).getTime();
}

export function contactInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const a = parts[0]?.[0] ?? "";
  const b = parts[1]?.[0] ?? "";
  return (a + b).toUpperCase() || "?";
}

/** Gmail-style date on open email — e.g. "Wed, Jun 10, 9:25 AM" with optional "(6 days ago)". */
export function formatGmailDetailTimestamp(d: Date | string): { label: string; relative: string | null } {
  const date = new Date(d);
  const label = date.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  let relative: string | null = null;

  if (diffDays >= 1 && diffDays < 7) {
    relative = diffDays === 1 ? "1 day ago" : `${diffDays} days ago`;
  } else if (diffDays >= 7) {
    const weeks = Math.floor(diffDays / 7);
    relative = weeks === 1 ? "1 week ago" : `${weeks} weeks ago`;
  }

  return { label, relative };
}

/** Inbox thread page title — e.g. "Inbox - Jethanandani, Chitra". */
export function formatInboxLeadHeading(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) {
    return "Inbox";
  }
  if (parts.length === 1) {
    return `Inbox - ${parts[0]}`;
  }
  const first = parts[0];
  const last = parts[parts.length - 1];
  return `Inbox - ${last}, ${first}`;
}

export function statusBadgeLabel(status: Lead["status"]): string {
  switch (status) {
    case "new":
      return "New Lead";
    case "active":
      return "Active";
    case "waiting":
      return "Waiting reply";
    case "stale":
      return "Stale";
    default:
      return status;
  }
}

export function sourceLabel(source?: string): string {
  if (!source) {
    return "Email";
  }
  const normalized = source.toLowerCase();
  if (normalized === "gmail" || normalized === "gmail_real_estate" || normalized.includes("gmail")) {
    return "Email";
  }
  if (normalized === "email") {
    return "Email";
  }
  if (source === "manual") {
    return "Manual";
  }
  if (source === "import") {
    return "Import";
  }
  return source;
}

export function mapMessageToEmailRow(msg: Message, lead: Lead): ContactEmailRow {
  const text = msg.content.trim();
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const subject = lines[0]?.slice(0, 140) || "(no subject)";
  const preview =
    lines.length > 1 ? lines.slice(1).join(" ").slice(0, 200) : text.slice(subject.length, subject.length + 200).trim() || text.slice(0, 200);
  const sender = msg.from === "agent" ? "You" : lead.name;
  const toLine = msg.from === "agent" ? `@${lead.name}` : "@You";

  return {
    id: msg.id,
    sender,
    toLine,
    subject,
    preview: oneLineSnippet(preview || "—") || "—",
    initials: contactInitials(sender),
    occurredAt: formatThreadEmailTimestamp(msg.timestamp),
  };
}

export function mapLeadToListItem(lead: Lead): ContactListItem {
  return {
    id: lead.id,
    name: lead.name,
    email: lead.email,
    preview: lead.lastMessage.slice(0, 80),
    initials: contactInitials(lead.name),
  };
}

export function emailRowsForLead(lead: Lead): ContactEmailRow[] {
  return [...lead.messages]
    .filter((m) => m.channel === "email")
    .sort((a, b) => messageTimeMs(b.timestamp) - messageTimeMs(a.timestamp))
    .map((m) => mapMessageToEmailRow(m, lead));
}

export function emailsForLead(lead: Lead): ContactEmailRow[] {
  return [...lead.messages]
    .sort((a, b) => messageTimeMs(b.timestamp) - messageTimeMs(a.timestamp))
    .map((m) => mapMessageToEmailRow(m, lead));
}
