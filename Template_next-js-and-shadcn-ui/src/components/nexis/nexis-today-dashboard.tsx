import Link from "next/link";

import { NexisLeadsEmptyState } from "@/components/nexis/nexis-leads-empty-state";
import { NexisTodaySidePanel } from "@/components/nexis/nexis-today-side-panel";
import type { Lead } from "@/data/leads";
import { getPrioritizedLeads } from "@/data/leads";
import type { NexisLeadsLoadResult } from "@/lib/nexis/nexis-leads-data";
import { leadDetailPath } from "@/lib/nexis/lead-routes";
import { sourceLabel } from "@/lib/nexis/contacts-view";

function needsAttention(lead: Lead): boolean {
  return (
    lead.urgency === "high" ||
    lead.status === "new" ||
    lead.status === "waiting" ||
    lead.reminderDue != null
  );
}

function isFollowUpDue(lead: Lead): boolean {
  if (lead.reminderDue) return true;
  return Boolean(lead.nextAction);
}

function isGmailLead(lead: Lead): boolean {
  return (
    lead.source?.toLowerCase().includes("gmail") === true ||
    lead.messages.some((m) => m.channel === "email")
  );
}

function isDueToday(d: Date | undefined): boolean {
  if (!d) return true;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function priorityBadge(lead: Lead): { label: string; className: string } {
  if (lead.urgency === "high") return { label: "Hot", className: "nexis-pill-hot" };
  if (lead.status === "new") return { label: "New", className: "nexis-pill-new" };
  if (lead.reminderDue) return { label: "Follow-up due", className: "nexis-pill-follow" };
  return { label: "Follow-up", className: "nexis-pill-follow" };
}

function getLeadFollowUpDisplay(lead: Lead) {
  const gmail = isGmailLead(lead);
  const due = lead.reminderDue ?? lead.lastMessageTime;
  const dueToday = isDueToday(lead.reminderDue) || lead.urgency === "high";

  let shortContext: string;
  if (lead.aiSummary && lead.aiSummary.length <= 120) {
    shortContext = lead.aiSummary;
  } else if (lead.propertyInterest) {
    shortContext = gmail
      ? `Interested in ${lead.propertyInterest}. Needs a reply in Gmail.`
      : `Interested in ${lead.propertyInterest}. Needs your follow-up.`;
  } else if (gmail) {
    shortContext = "Interested in property details. Needs a reply in Gmail.";
  } else {
    shortContext = "Interested in property details. Needs your follow-up today.";
  }

  const nextAction = gmail ? "Reply in Gmail thread" : (lead.nextAction ?? "Follow up");
  const dueLabel = dueToday ? "Today" : due.toLocaleDateString("en-US", { month: "short", day: "numeric" });

  return {
    badge: priorityBadge(lead),
    source: lead.source ? sourceLabel(lead.source) : gmail ? "Email" : "Inbox",
    shortContext,
    nextAction,
    dueLabel,
    dueIso: due.toISOString(),
    isHot: lead.urgency === "high",
  };
}

function attentionSubheading(count: number): string {
  const leadPhrase = count === 1 ? "1 lead needs your attention" : `${count} leads need your attention`;
  return `${leadPhrase}. Start with the highest-priority conversation.`;
}

export type NexisTodayDashboardProps = {
  leads: Lead[];
  load?: NexisLeadsLoadResult;
  emptyMessage?: string | null;
};

export function NexisTodayDashboard({ leads, load, emptyMessage }: NexisTodayDashboardProps) {
  const attentionCount = leads.filter(needsAttention).length;
  const hotCount = leads.filter((l) => l.urgency === "high").length;
  const followUpsDue = leads.filter(isFollowUpDue).length;

  const priorityLeads = getPrioritizedLeads(leads).filter(needsAttention).slice(0, 8);
  const topLead = priorityLeads[0] ?? null;

  return (
    <div className="nexis-today-page">
      <div className="nexis-today-hero">
        <h1 className="nexis-today-hero-title">Today&apos;s lead follow-ups</h1>
        <p className="nexis-today-hero-sub">{attentionSubheading(attentionCount)}</p>
      </div>

      {emptyMessage ? <NexisLeadsEmptyState message={emptyMessage} /> : null}

      {!emptyMessage && leads.length === 0 && load?.loadError ? (
        <NexisLeadsEmptyState message={`Could not load leads: ${load.loadError}`} />
      ) : null}

      {!emptyMessage && leads.length > 0 ? (
        <>
          <div className="nexis-kpi-row nexis-kpi-row--3 nexis-kpi-row--compact">
            <div className="nexis-kpi-card nexis-kpi-card--warm">
              <div className="nexis-kpi-label">Needs attention</div>
              <div className="nexis-kpi-value">{attentionCount}</div>
              <div className="nexis-kpi-sub muted">
                {attentionCount > 0 ? "Reply required today" : "All caught up"}
              </div>
            </div>
            <div className="nexis-kpi-card nexis-kpi-card--accent">
              <div className="nexis-kpi-label">Hot leads</div>
              <div className="nexis-kpi-value">{hotCount}</div>
              <div className="nexis-kpi-sub muted">
                {hotCount > 0 ? "Active interested buyer" : "No hot leads right now"}
              </div>
            </div>
            <div className="nexis-kpi-card nexis-kpi-card--cool">
              <div className="nexis-kpi-label">Follow-ups due</div>
              <div className="nexis-kpi-value">{followUpsDue}</div>
              <div className="nexis-kpi-sub muted">
                {followUpsDue > 0 ? "Scheduled reminder" : "Nothing scheduled"}
              </div>
            </div>
          </div>

          <div className="nexis-today-split nexis-today-split--followup">
            <section className="nexis-priority-leads" aria-labelledby="priority-leads-heading">
              <div className="nexis-section-head">
                <h2 id="priority-leads-heading" className="nexis-priority-leads__title">
                  Priority leads
                </h2>
                <span className="nexis-section-head__meta muted">{priorityLeads.length} active</span>
              </div>

              <div className="nexis-followup-card-list">
                {priorityLeads.map((lead) => {
                  const display = getLeadFollowUpDisplay(lead);

                  return (
                    <article
                      key={lead.id}
                      className={`nexis-followup-card nexis-followup-card--polished${display.isHot ? " nexis-followup-card--hot" : ""}`}
                    >
                      <div className="nexis-followup-card__head">
                        <div className="nexis-followup-card__identity">
                          <span className="nexis-followup-card__name">{lead.name}</span>
                          <span className="nexis-followup-card__source">{display.source}</span>
                        </div>
                        <span className={`nexis-pill ${display.badge.className}`}>{display.badge.label}</span>
                      </div>

                      <p className="nexis-followup-card__context">{display.shortContext}</p>

                      <div className="nexis-followup-card__details">
                        <div className="nexis-followup-card__detail">
                          <span className="nexis-followup-card__label">Next action</span>
                          <span className="nexis-followup-card__value">{display.nextAction}</span>
                        </div>
                        <div className="nexis-followup-card__detail">
                          <span className="nexis-followup-card__label">Due</span>
                          <time className="nexis-followup-card__value" dateTime={display.dueIso}>
                            {display.dueLabel}
                          </time>
                        </div>
                      </div>

                      <div className="nexis-followup-card__actions">
                        <Link href={leadDetailPath(lead.id)} className="nexis-btn-primary">
                          Reply now
                        </Link>
                        <Link href={leadDetailPath(lead.id)} className="nexis-btn-outline">
                          View lead
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>

              {!priorityLeads.length ? (
                <p className="muted" style={{ margin: 0 }}>
                  No priority leads right now — you&apos;re caught up.
                </p>
              ) : null}
            </section>

            <NexisTodaySidePanel topLead={topLead} />
          </div>
        </>
      ) : null}
    </div>
  );
}
