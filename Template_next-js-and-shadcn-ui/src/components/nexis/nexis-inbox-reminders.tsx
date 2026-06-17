import Link from "next/link";
import { useMemo } from "react";

import type { Lead } from "@/data/leads";
import { sortFollowUpLeads } from "@/lib/nexis/follow-up-queue";
import { leadPrimaryEmailPath } from "@/lib/nexis/lead-routes";

function formatReminderDue(d: Date): string {
  return d.toLocaleString("en-US", { dateStyle: "short", timeStyle: "medium" });
}

function reminderTitle(lead: Lead): string {
  if (lead.nextAction) {
    return lead.nextAction;
  }
  if (lead.status === "waiting") {
    return "Reply in Gmail thread";
  }
  if (lead.status === "new") {
    return "New lead — reply when ready";
  }
  return "Follow up with lead";
}

function reminderPriority(lead: Lead): "high" | "medium" | "low" {
  if (lead.urgency === "high") {
    return "high";
  }
  if (lead.status === "waiting" || lead.status === "new") {
    return "medium";
  }
  return "low";
}

function priorityLabel(priority: "high" | "medium" | "low"): string {
  if (priority === "high") {
    return "High";
  }
  if (priority === "medium") {
    return "Medium";
  }
  return "Low";
}

export function NexisInboxReminders({ leads }: { leads: Lead[] }) {
  const items = useMemo(() => sortFollowUpLeads(leads).slice(0, 6), [leads]);

  return (
    <div className="profile-stack nexis-hub-panel nexis-hub-panel--reminders">
      <div className="nexis-hub-panel-head">
        <div className="nexis-hub-panel-title-row">
          <div className="nexis-hub-panel-title">Follow-ups</div>
          <Link href="/follow-up" className="link-teal nexis-hub-panel-title-link">
            View all
          </Link>
        </div>
        <p className="nexis-hub-panel-sub muted">Emails waiting for your response.</p>
      </div>
      <div className="nexis-hub-panel-body nexis-hub-panel-body--reminders">
        {items.length === 0 ? (
          <p className="muted nexis-inbox-reminders-empty">No follow-ups due — you&apos;re caught up.</p>
        ) : (
          items.map((lead) => {
            const due = new Date(lead.reminderDue ?? lead.lastMessageTime);
            const priority = reminderPriority(lead);
            return (
              <article key={lead.id} className="nexis-hub-reminder-card nexis-hub-reminder-card--compact">
                <div className="nexis-hub-reminder-title-row">
                  <div className="nexis-hub-reminder-title">{reminderTitle(lead)}</div>
                  <span className={`nexis-reminder-pri nexis-reminder-pri--${priority}`}>
                    {priorityLabel(priority)}
                  </span>
                </div>
                <p className="nexis-hub-reminder-meta muted">
                  {lead.name} · due{" "}
                  <time dateTime={due.toISOString()}>{formatReminderDue(due)}</time>
                </p>
                <div className="nexis-hub-reminder-footer">
                  <Link href={leadPrimaryEmailPath(lead)} className="nexis-hub-reminder-open">
                    Open email
                  </Link>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}

/** True only when Gmail (or store) marks the thread unread — not merely "waiting for reply". */
export function isUnreadInboxLead(lead: Lead): boolean {
  return lead.emailUnread === true;
}

export function countUnreadInboxMessages(leads: Lead[]): number {
  return leads.filter(isUnreadInboxLead).length;
}
