import type { Lead, Message } from "@/data/leads";
import type { ContactEmailRow } from "@/lib/nexis/contacts-view";
import { mapMessageToEmailRow } from "@/lib/nexis/contacts-view";
import type { InboxThreadRow } from "@/lib/nexis/inbox-thread-rows";
const hours = (n: number) => n * 60 * 60 * 1000;
const days = (n: number) => n * 24 * hours(1);

function messageTime(msg: Message): number {
  return new Date(msg.timestamp).getTime();
}

function demoTextThread(lead: Lead): Message[] {
  const first = lead.name.split(" ")[0] || lead.name;
  return [
    {
      id: `demo-text-${lead.id}-1`,
      content: `Hi, this is ${first} — saw your listing online. Is it still available?`,
      timestamp: new Date(Date.now() - days(2)),
      from: "lead",
      channel: "text",
    },
    {
      id: `demo-text-${lead.id}-2`,
      content: "Yes — still active. Happy to share open-house times or schedule a private tour.",
      timestamp: new Date(Date.now() - days(2) + hours(2)),
      from: "agent",
      channel: "text",
    },
    {
      id: `demo-text-${lead.id}-3`,
      content: "Thursday afternoon works for us. Can you confirm the address and parking?",
      timestamp: new Date(Date.now() - hours(18)),
      from: "lead",
      channel: "text",
    },
    {
      id: `demo-text-${lead.id}-4`,
      content: "Confirmed — I'll text you the lockbox details tomorrow morning.",
      timestamp: new Date(Date.now() - hours(16)),
      from: "agent",
      channel: "text",
    },
  ];
}

/** Adds V1 demo SMS threads when a lead only has email (e.g. Gmail sync). */
export function withChannelDemoMessages(lead: Lead): Message[] {
  const base = [...lead.messages];
  const hasText = base.some((m) => m.channel === "text");

  const extra: Message[] = [];
  if (!hasText) {
    extra.push(...demoTextThread(lead));
  }

  return [...base, ...extra];
}

export function leadHasChannelMessage(lead: Lead, channel: Message["channel"]): boolean {
  return withChannelDemoMessages(lead).some((m) => m.channel === channel);
}

export function latestMessageForChannel(lead: Lead, channel: Message["channel"]): Message | undefined {
  return [...withChannelDemoMessages(lead)]
    .filter((m) => m.channel === channel)
    .sort((a, b) => messageTime(b) - messageTime(a))[0];
}

/** Merge demo SMS into lead.messages for inbox + detail views. */
export function enrichLeadWithChannelDemos(lead: Lead): Lead {
  const messages = withChannelDemoMessages(lead).map((m) => ({
    ...m,
    timestamp: new Date(m.timestamp),
  }));
  const latest = [...messages].sort((a, b) => messageTime(b) - messageTime(a))[0];
  return {
    ...lead,
    messages,
    lastMessage: latest?.content ?? lead.lastMessage,
    lastMessageTime: latest ? new Date(latest.timestamp) : new Date(lead.lastMessageTime),
  };
}

/** Coerce RSC-serialized date strings back to Date for client components. */
export function normalizeLeadDates(lead: Lead): Lead {
  return {
    ...lead,
    lastMessageTime: new Date(lead.lastMessageTime),
    reminderDue: lead.reminderDue ? new Date(lead.reminderDue) : undefined,
    messages: lead.messages.map((m) => ({
      ...m,
      timestamp: new Date(m.timestamp),
    })),
  };
}

export function channelRowsForLead(lead: Lead, channel: "text"): ContactEmailRow[] {
  return withChannelDemoMessages(normalizeLeadDates(lead))
    .filter((m) => m.channel === channel)
    .sort((a, b) => messageTime(b) - messageTime(a))
    .map((m) => mapMessageToEmailRow(m, lead));
}

export function channelThreadHeading(): string {
  return "Text messages";
}

/** V1 demo SMS rows for inbox when a lead has email only (Gmail sync). */
export function demoSmsInboxThreads(leads: Lead[]): InboxThreadRow[] {
  const rows: InboxThreadRow[] = [];

  for (const lead of leads) {
    const hasRealText = lead.messages.some((m) => m.channel === "text");
    if (hasRealText) {
      continue;
    }

    const demo = demoTextThread(lead);
    const latest = [...demo].sort((a, b) => messageTime(b) - messageTime(a))[0];
    if (!latest) {
      continue;
    }

    rows.push({
      id: `demo-sms-thread-${lead.id}`,
      leadId: lead.id,
      leadName: lead.name,
      leadEmail: lead.email,
      subject: "SMS thread",
      snippet: latest.content,
      occurredAt: new Date(latest.timestamp),
      messageId: latest.id,
      emailUnread: false,
      channel: "text",
    });
  }

  return rows.sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());
}
