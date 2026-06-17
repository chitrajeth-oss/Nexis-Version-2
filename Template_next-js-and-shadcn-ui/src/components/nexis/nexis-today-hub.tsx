import Link from "next/link";

import { NexisInboxCardsClient } from "@/components/nexis/nexis-inbox-cards-client";
import type { InboxChannelFilter } from "@/components/nexis/nexis-inbox-cards";
import { NexisInboxReminders } from "@/components/nexis/nexis-inbox-reminders";
import { NexisInboxNewMessagesKpi } from "@/components/nexis/nexis-inbox-unread-ui";
import { NexisLeadsEmptyState } from "@/components/nexis/nexis-leads-empty-state";
import type { Lead, Message } from "@/data/leads";
import { demoSmsInboxThreads, leadHasChannelMessage } from "@/lib/nexis/channel-demo-messages";
import { countFollowUpLeads } from "@/lib/nexis/follow-up-queue";
import { filterInboxThreadsByChannel, type InboxThreadRow } from "@/lib/nexis/inbox-thread-rows";

export type NexisTodayHubProps = {
  leads: Lead[];
  inboxThreads: InboxThreadRow[];
  emptyMessage?: string | null;
  loadError?: string | null;
  channel?: InboxChannelFilter;
};

function countLeadsWithChannel(leads: Lead[], channel: Message["channel"]): number {
  if (channel === "text") {
    return leads.filter((l) => leadHasChannelMessage(l, "text")).length;
  }
  return leads.filter((l) => l.messages.some((m) => m.channel === channel)).length;
}

function inboxChannelHref(channel: InboxChannelFilter) {
  return channel === "all" ? "/inbox" : `/inbox?channel=${channel}`;
}

export function NexisTodayHub({
  leads,
  inboxThreads,
  emptyMessage,
  loadError,
  channel = "all",
}: NexisTodayHubProps) {
  const gmailCount = countLeadsWithChannel(leads, "email");
  const smsCount = countLeadsWithChannel(leads, "text");

  const activeLeads = leads.filter(
    (l) => l.urgency === "high" || l.stage === "qualified" || l.stage === "follow-up",
  ).length;
  const followUpsToday = countFollowUpLeads(leads);

  const demoSmsThreads = demoSmsInboxThreads(leads);
  const allInboxThreads = [...inboxThreads, ...demoSmsThreads].sort(
    (a, b) => b.occurredAt.getTime() - a.occurredAt.getTime(),
  );
  const threadRows = filterInboxThreadsByChannel(allInboxThreads, channel);
  const showContent = allInboxThreads.length > 0 || leads.length > 0;

  const channelTab = (ch: InboxChannelFilter, label: string) => (
    <Link
      key={ch}
      href={inboxChannelHref(ch)}
      className={`nexis-filter-link${channel === ch ? " active" : ""}`}
    >
      {label}
    </Link>
  );

  return (
    <div className="nexis-inbox-page">
      <div className="nexis-today-hero">
        <h1 className="nexis-today-hero-title">Unified Platform for your most important leads.</h1>
        <p className="title-line nexis-today-hub-hero-sub" style={{ marginBottom: 0 }}>
          Operational snapshot — upper tiles summarize pipeline health; lower panels show activity and reminders.
        </p>
      </div>

      {emptyMessage ? <NexisLeadsEmptyState message={emptyMessage} /> : null}

      {!emptyMessage && !showContent && loadError ? (
        <NexisLeadsEmptyState message={`Could not load leads: ${loadError}`} />
      ) : null}

      {showContent ? (
        <div className="nexis-inbox-page__body">
          <div className="nexis-kpi-row nexis-hub-kpi-row nexis-hub-kpi-row--3">
            <NexisInboxNewMessagesKpi inboxThreads={inboxThreads} gmailCount={gmailCount} smsCount={smsCount} />

            <div className="nexis-kpi-card nexis-hub-stat-card">
              <div className="nexis-hub-stat-title">Active leads</div>
              <div className="nexis-hub-stat-sub muted">Interested / Hot stage</div>
              <div className="nexis-hub-stat-value">{activeLeads}</div>
              <div className="nexis-hub-stat-footer">
                <span className="muted nexis-hub-stat-footnote">High-priority stage</span>
              </div>
            </div>

            <Link href="/follow-up" className="nexis-kpi-card nexis-hub-stat-card nexis-hub-stat-card--link">
              <div className="nexis-hub-stat-title">Follow-ups today</div>
              <div className="nexis-hub-stat-sub muted">Emails waiting for response</div>
              <div className="nexis-hub-stat-value">{followUpsToday}</div>
              <div className="nexis-hub-stat-footer">
                <span className="muted nexis-hub-stat-footnote">Open follow-up queue</span>
              </div>
            </Link>
          </div>

          <div className="nexis-today-hub-split nexis-today-hub-split--inbox">
            <div className="profile-stack nexis-hub-panel nexis-hub-panel--inbox">
              <div className="nexis-hub-panel-head nexis-hub-panel-head--channels">
                <div className="nexis-filter-row nexis-inbox-channel-row">
                  {channelTab("all", "All channels")}
                  {channelTab("email", "Email")}
                  {channelTab("text", "SMS")}
                </div>
              </div>
              <div className="nexis-hub-panel-body nexis-hub-panel-body--inbox">
                <NexisInboxCardsClient threads={threadRows} channel={channel} inboxChip="all" embedded />
              </div>
            </div>

            <NexisInboxReminders leads={leads} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
