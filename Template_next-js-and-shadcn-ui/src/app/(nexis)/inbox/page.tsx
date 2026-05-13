import Link from "next/link";

import {
  filterLeadsByInboxChip,
  NexisInboxCards,
  parseInboxChip,
  type InboxChannelFilter,
  type InboxChipFilter,
} from "@/components/nexis/nexis-inbox-cards";
import { mockLeads } from "@/data/leads";

function inboxHref(channel: InboxChannelFilter, inbox: InboxChipFilter, plain: boolean) {
  const p = new URLSearchParams();
  if (channel !== "all") p.set("channel", channel);
  if (inbox !== "all") p.set("inbox", inbox);
  if (plain) p.set("cards", "plain");
  const q = p.toString();
  return q ? `/inbox?${q}` : "/inbox";
}

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ channel?: string; inbox?: string; cards?: string }>;
}) {
  const sp = await searchParams;
  const raw = (sp.channel ?? "all").toLowerCase();
  const channel: InboxChannelFilter =
    raw === "email" || raw === "text" || raw === "whatsapp" ? (raw as InboxChannelFilter) : "all";

  const inboxChip = parseInboxChip(sp.inbox);
  const plainSurface = sp.cards === "plain";

  const filteredByChannel =
    channel === "all"
      ? mockLeads
      : mockLeads.filter((l) => l.messages.some((m) => m.channel === channel));

  const cardLeads = filterLeadsByInboxChip(filteredByChannel, inboxChip);

  const q = (ch: InboxChannelFilter, label: string) => {
    const active = channel === ch;
    const href = inboxHref(ch, inboxChip, plainSurface);
    return (
      <Link key={ch} href={href} className={`nexis-filter-link${active ? " active" : ""}`}>
        {label}
      </Link>
    );
  };

  return (
    <div>
      <div className="nexis-page-head nexis-page-head--inbox-cards">
        <h2>Inbox</h2>
        <p>Unified threads across Gmail, SMS, and WhatsApp (V1 mock data).</p>
      </div>

      <div className="nexis-filter-row" style={{ marginBottom: 12 }}>
        <span className="muted" style={{ marginRight: 8 }}>
          Card tint:
        </span>
        <Link
          href={inboxHref(channel, inboxChip, false)}
          className={`nexis-filter-link${!plainSurface ? " active" : ""}`}
        >
          Tinted
        </Link>
        <Link
          href={inboxHref(channel, inboxChip, true)}
          className={`nexis-filter-link${plainSurface ? " active" : ""}`}
        >
          Plain white
        </Link>
      </div>

      <div className="nexis-filter-row">
        {q("all", "All channels")}
        {q("email", "Gmail")}
        {q("text", "SMS")}
        {q("whatsapp", "WhatsApp")}
      </div>

      <NexisInboxCards leads={cardLeads} channel={channel} inboxChip={inboxChip} plainSurface={plainSurface} />
    </div>
  );
}
