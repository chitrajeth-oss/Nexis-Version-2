import Link from "next/link";

import type { Lead } from "@/data/leads";
import { channelLabel } from "@/data/leads";

export type InboxChannelFilter = "all" | "email" | "text" | "whatsapp";
export type InboxChipFilter = "all" | "waiting" | "hot" | "followup";

function lastChannel(lead: Lead) {
  const m = [...lead.messages].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())[0];
  return m?.channel ?? "email";
}

function formatQueueFullTimestamp(d: Date) {
  return d.toLocaleString("en-US", { dateStyle: "short", timeStyle: "medium" });
}

function queueTag(lead: Lead): "hot" | "follow" | "new" {
  if (lead.urgency === "high") return "hot";
  if (lead.status === "new") return "new";
  return "follow";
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

function urgencyPillClass(urgency: Lead["urgency"]): string {
  if (urgency === "high") return "nexis-pill nexis-pill-ref-urgency";
  return "nexis-pill nexis-pill-ref-neutral";
}

function queueSurfaceClass(lead: Lead, tag: ReturnType<typeof queueTag>) {
  if (tag === "hot") return "nexis-queue-card--hot";
  if (lead.reminderDue) return "nexis-queue-card--q-warm";
  if (lead.status === "waiting" || lead.status === "new") return "nexis-queue-card--q-cool";
  return "";
}

export type NexisInboxCardsProps = {
  leads: Lead[];
  channel: InboxChannelFilter;
  inboxChip: InboxChipFilter;
  plainSurface?: boolean;
};

function buildInboxHref(opts: {
  channel: InboxChannelFilter;
  inbox: InboxChipFilter;
  plain?: boolean;
}) {
  const p = new URLSearchParams();
  if (opts.channel !== "all") p.set("channel", opts.channel);
  if (opts.inbox !== "all") p.set("inbox", opts.inbox);
  if (opts.plain) p.set("cards", "plain");
  const q = p.toString();
  return q ? `/inbox?${q}` : "/inbox";
}

export function NexisInboxCards({ leads, channel, inboxChip, plainSurface = false }: NexisInboxCardsProps) {
  const plain = Boolean(plainSurface);

  return (
    <div className="profile-stack nexis-inbox-cards-stack">
      <div className="nexis-inbox-toolbar-row">
        <div className="nexis-inbox-chip-group">
          {(
            [
              ["all", "All"],
              ["waiting", "Waiting reply"],
              ["hot", "Hot"],
              ["followup", "Follow up today"],
            ] as const
          ).map(([key, label]) => (
            <Link
              key={key}
              href={buildInboxHref({ channel, inbox: key, plain })}
              className={`nexis-inbox-chip${inboxChip === key ? " nexis-inbox-chip--active" : ""}`}
            >
              {label}
            </Link>
          ))}
        </div>
        <div className="nexis-inbox-toolbar-actions">
          <button type="button" className="nexis-btn-outline nexis-inbox-toolbar-btn" title="V1 placeholder">
            All channels
          </button>
          <button type="button" className="nexis-btn-outline nexis-inbox-toolbar-btn" title="V1 placeholder">
            Smart sort
          </button>
        </div>
      </div>

      <div className="nexis-today-queue-list">
        {leads.map((lead) => {
          const ch = lastChannel(lead);
          const tag = queueTag(lead);
          const wait =
            lead.status === "waiting" || lead.status === "new"
              ? lead.status === "new"
                ? "New lead"
                : "Waiting reply"
              : "Reply needed";
          const overdue = lead.reminderDue != null && lead.reminderDue.getTime() < Date.now();
          const actionRight =
            lead.nextAction ?? (wait !== "Reply needed" ? wait : "Prep context before replying");
          const surface = plain ? "" : queueSurfaceClass(lead, tag);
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

      {!leads.length && <p className="muted" style={{ padding: "12px 16px" }}>No threads for this filter.</p>}
    </div>
  );
}

export function filterLeadsByInboxChip(leads: Lead[], chip: InboxChipFilter): Lead[] {
  switch (chip) {
    case "waiting":
      return leads.filter((l) => l.status === "waiting" || l.status === "new");
    case "hot":
      return leads.filter((l) => l.urgency === "high");
    case "followup":
      return leads.filter((l) => Boolean(l.reminderDue || l.nextAction));
    default:
      return leads;
  }
}

export function parseInboxChip(raw: string | undefined): InboxChipFilter {
  if (raw === "waiting" || raw === "hot" || raw === "followup") return raw;
  return "all";
}
