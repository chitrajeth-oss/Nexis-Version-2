import Link from "next/link";

import type { Lead } from "@/data/leads";
import { mockLeads } from "@/data/leads";

function lastChannel(lead: Lead) {
  const m = [...lead.messages].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())[0];
  return m?.channel ?? "email";
}

function formatActivityTs(d: Date) {
  return d.toLocaleString("en-US", { dateStyle: "short", timeStyle: "medium" });
}

function activityTitle(ch: ReturnType<typeof lastChannel>) {
  if (ch === "email") return "Gmail thread updated";
  if (ch === "text") return "SMS reply sent";
  return "WhatsApp thread updated";
}

function IconGmail() {
  return (
    <span className="nexis-hub-activity-icon" aria-hidden>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M4 6h16v12H4V6zm0 0l8 6 8-6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function IconSms() {
  return (
    <span className="nexis-hub-activity-icon" aria-hidden>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M5 5h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-4 4v-4H5a2 2 0 01-2-2V7a2 2 0 012-2z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function IconWhatsApp() {
  return (
    <span className="nexis-hub-activity-icon" aria-hidden>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M12 3C7 3 3 7 3 12c0 1.8.5 3.5 1.4 5L3 21l4.2-1.1c1.5.9 3.2 1.4 4.8 1.4 5 0 9-4 9-9s-4-9-9-9z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function channelIcon(ch: ReturnType<typeof lastChannel>) {
  if (ch === "email") return <IconGmail />;
  if (ch === "text") return <IconSms />;
  return <IconWhatsApp />;
}

function priorityClass(u: Lead["urgency"]) {
  if (u === "high") return "nexis-reminder-pri nexis-reminder-pri--high";
  if (u === "medium") return "nexis-reminder-pri nexis-reminder-pri--medium";
  return "nexis-reminder-pri nexis-reminder-pri--low";
}

function priorityLabel(u: Lead["urgency"]) {
  if (u === "high") return "High";
  if (u === "medium") return "Medium";
  return "Low";
}

function dueLine(lead: Lead) {
  const due = lead.reminderDue ?? new Date(lead.lastMessageTime.getTime() + 36 * 3600000);
  return `${lead.name} • due ${formatActivityTs(due)}`;
}

export function NexisTodayHub() {
  const gmailCount = mockLeads.filter((l) => lastChannel(l) === "email").length;
  const smsCount = mockLeads.filter((l) => lastChannel(l) === "text").length;
  const waCount = mockLeads.filter((l) => lastChannel(l) === "whatsapp").length;

  const activeLeads = mockLeads.filter((l) => ["active", "new", "waiting"].includes(l.status)).length;
  const seriousMomentum = mockLeads.filter(
    (l) => l.urgency === "high" || l.stage === "qualified" || l.stage === "follow-up",
  ).length;
  const followUpsToday = mockLeads.filter((l) => Boolean(l.reminderDue || l.nextAction)).length;

  const activities = [...mockLeads]
    .sort((a, b) => b.lastMessageTime.getTime() - a.lastMessageTime.getTime())
    .slice(0, 3);

  const reminders = (() => {
    const pool = [...mockLeads]
      .filter((l) => l.nextAction || l.reminderDue)
      .sort((a, b) => {
        const au = a.urgency === "high" ? 0 : a.urgency === "medium" ? 1 : 2;
        const bu = b.urgency === "high" ? 0 : b.urgency === "medium" ? 1 : 2;
        return au - bu;
      });
    const picked = pool.slice(0, 3);
    return picked.length ? picked : mockLeads.slice(0, 3);
  })();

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
        <p className="title-line nexis-today-hub-hero-sub" style={{ marginBottom: 0 }}>
          Operational snapshot — upper tiles summarize pipeline health; lower panels show activity and reminders (mock MVP).
        </p>
      </div>

      <div className="nexis-kpi-row nexis-hub-kpi-row">
        <div className="nexis-kpi-card nexis-hub-stat-card">
          <div className="nexis-hub-stat-title">Active leads</div>
          <div className="nexis-hub-stat-sub muted">Unified Gmail + SMS capture</div>
          <div className="nexis-hub-stat-value">{activeLeads}</div>
          <div className="nexis-hub-stat-footer">
            <span className="nexis-pill nexis-pill-ref-neutral">Gmail {gmailCount}</span>
            <span className="nexis-pill nexis-pill-ref-neutral">SMS {smsCount}</span>
            {waCount > 0 ? <span className="nexis-pill nexis-pill-ref-neutral">WhatsApp {waCount}</span> : null}
          </div>
        </div>

        <div className="nexis-kpi-card nexis-hub-stat-card">
          <div className="nexis-hub-stat-title">Serious momentum</div>
          <div className="nexis-hub-stat-sub muted">Interested / Hot stage</div>
          <div className="nexis-hub-stat-value">{seriousMomentum}</div>
          <div className="nexis-hub-stat-footer">
            <Link href="/inbox" className="nexis-hub-inline-link">
              Review pipeline lanes
            </Link>
          </div>
        </div>

        <div className="nexis-kpi-card nexis-hub-stat-card">
          <div className="nexis-hub-stat-title">Follow-ups today</div>
          <div className="nexis-hub-stat-sub muted">Reminder queue preview</div>
          <div className="nexis-hub-stat-value">{followUpsToday}</div>
          <div className="nexis-hub-stat-footer">
            <Link href="/inbox" className="nexis-btn-outline nexis-hub-open-queue">
              Open queue
            </Link>
          </div>
        </div>

        <div className="nexis-kpi-card nexis-hub-stat-card nexis-hub-stat-card--prose">
          <div className="nexis-hub-stat-title">AI drafting</div>
          <div className="nexis-hub-stat-sub muted">Gmail drafts + SMS snippets</div>
          <p className="nexis-hub-ai-copy muted">
            Nexis previews channel-aware replies — sending stays on your Gmail / handset (mock MVP).
          </p>
        </div>
      </div>

      <div className="nexis-today-hub-split">
        <div className="profile-stack nexis-hub-panel">
          <div className="nexis-hub-panel-head">
            <div className="nexis-hub-panel-title">Today&apos;s activity</div>
            <div className="nexis-hub-panel-sub muted">Operational signal only — integrations are mocked.</div>
          </div>
          <div className="nexis-hub-panel-body">
            {activities.map((lead) => {
              const ch = lastChannel(lead);
              return (
                <div key={lead.id} className="nexis-hub-activity-card">
                  <div className="nexis-hub-activity-top">
                    {channelIcon(ch)}
                    <div className="nexis-hub-activity-main">
                      <div className="nexis-hub-activity-title-row">
                        <span className="nexis-hub-activity-title">{activityTitle(ch)}</span>
                        <time className="nexis-hub-activity-ts muted" dateTime={lead.lastMessageTime.toISOString()}>
                          {formatActivityTs(lead.lastMessageTime)}
                        </time>
                      </div>
                      <p className="nexis-hub-activity-snippet muted">&quot;{lead.lastMessage}&quot;</p>
                    </div>
                  </div>
                  <Link href={`/lead/${lead.id}`} className="nexis-btn-outline nexis-hub-card-btn">
                    Lead detail
                  </Link>
                </div>
              );
            })}
          </div>
        </div>

        <div className="profile-stack nexis-hub-panel">
          <div className="nexis-hub-panel-head">
            <div className="nexis-hub-panel-title">Next reminders</div>
            <div className="nexis-hub-panel-sub muted">Surface what needs a human ping next.</div>
          </div>
          <div className="nexis-hub-panel-body">
            {reminders.map((lead) => (
              <div key={lead.id} className="nexis-hub-reminder-card">
                <div className="nexis-hub-reminder-title-row">
                  <span className="nexis-hub-reminder-title">{lead.nextAction ?? "Follow up with lead"}</span>
                  <span className={priorityClass(lead.urgency)}>{priorityLabel(lead.urgency)}</span>
                </div>
                <p className="nexis-hub-reminder-meta muted">{dueLine(lead)}</p>
                <Link href={`/lead/${lead.id}`} className="nexis-hub-inline-link nexis-hub-reminder-link">
                  Open timeline
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
