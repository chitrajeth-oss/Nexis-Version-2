import Link from "next/link";

import { channelLabel, mockLeads } from "@/data/leads";

type ChannelFilter = "all" | "email" | "text" | "whatsapp";

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ channel?: string }>;
}) {
  const sp = await searchParams;
  const raw = (sp.channel ?? "all").toLowerCase();
  const channel: ChannelFilter =
    raw === "email" || raw === "text" || raw === "whatsapp" ? (raw as ChannelFilter) : "all";

  const filtered =
    channel === "all"
      ? mockLeads
      : mockLeads.filter((l) => l.messages.some((m) => m.channel === channel));

  const q = (ch: ChannelFilter, label: string) => {
    const active = channel === ch;
    const href = ch === "all" ? "/inbox" : `/inbox?channel=${ch}`;
    return (
      <Link key={ch} href={href} className={`nexis-filter-link${active ? " active" : ""}`}>
        {label}
      </Link>
    );
  };

  return (
    <div>
      <div className="nexis-page-head">
        <h2>Inbox</h2>
        <p>Unified threads across Gmail, SMS, and WhatsApp (V1 mock data).</p>
      </div>

      <div className="nexis-filter-row">
        {q("all", "All channels")}
        {q("email", "Gmail")}
        {q("text", "SMS")}
        {q("whatsapp", "WhatsApp")}
      </div>

      <div className="nexis-content-col" style={{ maxWidth: 900 }}>
        {filtered.map((lead) => {
          const last = lead.messages[lead.messages.length - 1];
          return (
            <Link key={lead.id} href={`/lead/${lead.id}`} className="nexis-queue-row">
              <div>
                <div style={{ fontWeight: 700, color: "var(--text-slate)", marginBottom: 4 }}>{lead.name}</div>
                <div className="nexis-queue-meta">{lead.email}</div>
                <div style={{ marginTop: 8, fontSize: 13, color: "var(--text)" }}>{lead.lastMessage}</div>
                <div className="nexis-queue-meta" style={{ marginTop: 6 }}>
                  {last && <span className="nexis-pill">{channelLabel(last.channel)}</span>}
                  <span className="nexis-pill">{lead.status}</span>
                  <span className={lead.urgency === "high" ? "nexis-pill nexis-pill-urgent" : "nexis-pill"}>{lead.urgency}</span>
                </div>
              </div>
              <div className="muted" style={{ fontSize: 12, textAlign: "right" }}>
                {lead.lastMessageTime.toLocaleString()}
              </div>
            </Link>
          );
        })}
        {!filtered.length && <p className="muted">No threads for this filter.</p>}
      </div>
    </div>
  );
}
