import Link from "next/link";

import { NexisTodayNextActions } from "@/components/nexis/nexis-today-next-actions";
import type { Lead } from "@/data/leads";
import { channelLabel, getPrioritizedLeads, mockLeads } from "@/data/leads";

function lastChannel(lead: (typeof mockLeads)[0]) {
  const m = [...lead.messages].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())[0];
  return m?.channel ?? "email";
}

function queueTag(lead: (typeof mockLeads)[0]): "hot" | "follow" | "new" {
  if (lead.urgency === "high") return "hot";
  if (lead.status === "new") return "new";
  return "follow";
}

function formatQueueFullTimestamp(d: Date) {
  return d.toLocaleString("en-US", { dateStyle: "short", timeStyle: "medium" });
}

function statusPillLabel(status: Lead["status"]): string {
  switch (status) {
    case "new":
      return "new";
    case "active":
      return "active";
    case "waiting":
      return "waiting";
    case "stale":
      return "stale";
    default:
      return status;
  }
}

function urgencyPillCopy(urgency: Lead["urgency"]): string {
  if (urgency === "high") return "high urgency";
  if (urgency === "medium") return "Medium";
  return "Low";
}

/** Card tint: Hot / Leads due (grey) / Unreplied (cool) — aligned with KPI row. */
function queueSurfaceClass(lead: (typeof mockLeads)[0], tag: ReturnType<typeof queueTag>) {
  if (tag === "hot") return "nexis-queue-card--hot";
  if (lead.reminderDue) return "nexis-queue-card--q-warm";
  if (lead.status === "waiting" || lead.status === "new") return "nexis-queue-card--q-cool";
  return "";
}

function urgencyPillClass(urgency: Lead["urgency"]): string {
  if (urgency === "high") return "nexis-pill nexis-pill-ref-urgency";
  return "nexis-pill nexis-pill-ref-neutral";
}

export type NexisTodayDashboardProps = {
  /** When true, queue cards stay white (no hot / due / unreplied tints). */
  queueCardsPlain?: boolean;
};

export function NexisTodayDashboard({ queueCardsPlain = false }: NexisTodayDashboardProps) {
  const leadsDue = mockLeads.filter((l) => l.reminderDue || l.nextAction).length;
  const unreplied = mockLeads.filter((l) => l.status === "waiting" || l.status === "new").length;
  const hotLeads = mockLeads.filter((l) => l.urgency === "high").length;

  const queue = getPrioritizedLeads().slice(0, 8);

  const priorityLines = queue
    .filter((l) => l.nextAction)
    .slice(0, 6)
    .map((l) => ({
      id: l.id,
      title: l.nextAction ?? "Follow up",
      sub: l.name,
      href: `/lead/${l.id}`,
    }));

  const aiLines = queue.slice(0, 6).map((l) => ({
    id: `${l.id}-ai`,
    title: l.aiSummary ?? "No AI summary yet — open thread to generate context.",
    sub: l.name,
    href: `/lead/${l.id}`,
  }));

  return (
    <>
      <div className="nexis-today-hero">
        <div className="breadcrumb-row">
          <div className="breadcrumb">
            <span className="muted" style={{ fontSize: 12 }}>
              Today
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button type="button" className="nexis-btn-outline" title="V1 placeholder">
              Refresh queue
            </button>
            <button type="button" className="nexis-btn-primary" title="V1 placeholder">
              Add lead
            </button>
          </div>
        </div>
        <h1 className="nexis-today-hero-title">Focus on the most important leads.</h1>
        <p className="title-line" style={{ maxWidth: 640, marginBottom: 0 }}>
          See the lead queue, urgent replies, and next best actions in one workspace — same structure as Lead detail (breadcrumbs, actions, density).
        </p>
      </div>

      <div className="nexis-kpi-row nexis-kpi-row--3">
        <div className="nexis-kpi-card nexis-kpi-card--warm">
          <div className="nexis-kpi-label">Leads due</div>
          <div className="nexis-kpi-value">{leadsDue}</div>
          <div className="nexis-kpi-sub muted">Time-sensitive follow-up flagged for today.</div>
        </div>
        <div className="nexis-kpi-card nexis-kpi-card--cool">
          <div className="nexis-kpi-label">Unreplied</div>
          <div className="nexis-kpi-value">{unreplied}</div>
          <div className="nexis-kpi-sub muted">Leads waiting for a response from you.</div>
        </div>
        <div className="nexis-kpi-card nexis-kpi-card--accent">
          <div className="nexis-kpi-label">Hot leads</div>
          <div className="nexis-kpi-value">{hotLeads}</div>
          <div className="nexis-kpi-sub muted">High-priority conversations with strong intent.</div>
        </div>
      </div>

      <div className="nexis-today-split">
        <div className="profile-stack">
          <div className="tab-toolbar nexis-today-queue-toolbar">
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text-slate)" }}>Today queue</div>
              <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                Sorted by activity, urgency, and next action.
              </div>
            </div>
            <button type="button" className="btn-customize" title="V1 placeholder">
              Manage views
            </button>
          </div>
          <div className="nexis-today-queue-list">
            {queue.map((lead) => {
              const tag = queueTag(lead);
              const ch = lastChannel(lead);
              const wait =
                lead.status === "waiting" || lead.status === "new"
                  ? lead.status === "new"
                    ? "New lead"
                    : "Waiting reply"
                  : "Reply needed";
              const overdue = lead.reminderDue != null && lead.reminderDue.getTime() < Date.now();
              const actionRight =
                lead.nextAction ?? (wait !== "Reply needed" ? wait : "Prep context before replying");
              const surface = queueCardsPlain ? "" : queueSurfaceClass(lead, tag);
              const cardClass = ["nexis-queue-card", surface].filter(Boolean).join(" ");

              return (
                <Link key={lead.id} href={`/lead/${lead.id}`} className={cardClass}>
                  <div className="nexis-queue-card-body">
                    <div className="nexis-queue-card-row nexis-queue-card-row--head">
                      <span className="nexis-queue-card-name">{lead.name}</span>
                      <time className="nexis-queue-card-ts" dateTime={lead.lastMessageTime.toISOString()}>
                        {formatQueueFullTimestamp(lead.lastMessageTime)}
                      </time>
                    </div>
                    <div className="nexis-queue-card-row nexis-queue-card-row--body">
                      <p className="nexis-queue-card-snippet">{lead.lastMessage}</p>
                      <p className="nexis-queue-card-action">{actionRight}</p>
                    </div>
                    <div className="nexis-queue-card-tags">
                      <span className={urgencyPillClass(lead.urgency)}>{urgencyPillCopy(lead.urgency)}</span>
                      <span className="nexis-pill nexis-pill-ref-neutral">{statusPillLabel(lead.status)}</span>
                      <span className="nexis-pill nexis-pill-ref-neutral">{channelLabel(ch)}</span>
                      {overdue ? <span className="nexis-pill nexis-pill-overdue">Overdue</span> : null}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <NexisTodayNextActions priorityItems={priorityLines} aiItems={aiLines} />
      </div>
    </>
  );
}
