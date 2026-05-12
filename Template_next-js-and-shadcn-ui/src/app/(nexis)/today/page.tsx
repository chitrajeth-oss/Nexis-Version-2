import Link from "next/link";

import { channelLabel, getTopQueue } from "@/data/leads";

export default function TodayPage() {
  const queue = getTopQueue(10);
  const now = Date.now();

  return (
    <div>
      <div className="nexis-page-head">
        <h2>Today</h2>
        <p>Daily priority queue — top 10 by urgency and recency (V1 mock).</p>
      </div>

      <div className="nexis-content-col" style={{ maxWidth: 720 }}>
        {queue.map((lead) => {
          const last = lead.messages[lead.messages.length - 1];
          const overdue = lead.reminderDue && lead.reminderDue.getTime() < now;
          return (
            <Link key={lead.id} href={`/lead/${lead.id}`} className="nexis-queue-row">
              <div>
                <div style={{ fontWeight: 700, color: "var(--text-slate)", marginBottom: 4 }}>{lead.name}</div>
                <div className="nexis-queue-meta">{lead.lastMessage}</div>
                <div className="nexis-queue-meta" style={{ marginTop: 6 }}>
                  <span className={lead.urgency === "high" ? "nexis-pill nexis-pill-urgent" : "nexis-pill"}>{lead.urgency} urgency</span>
                  <span className="nexis-pill">{lead.status}</span>
                  {last && <span className="nexis-pill">{channelLabel(last.channel)}</span>}
                  {overdue && <span className="nexis-pill nexis-pill-overdue">Overdue</span>}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="muted" style={{ fontSize: 12 }}>
                  {lead.lastMessageTime.toLocaleString()}
                </div>
                {lead.nextAction && (
                  <div style={{ marginTop: 8, fontSize: 12, color: "var(--text-slate)", maxWidth: 200 }}>{lead.nextAction}</div>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
