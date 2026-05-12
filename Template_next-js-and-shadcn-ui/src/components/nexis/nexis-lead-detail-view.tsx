import Link from "next/link";

import type { Lead, Message } from "@/data/leads";
import { MOCK_COMPS, channelLabel } from "@/data/leads";

import { NexisCopy } from "@/components/nexis/nexis-copy";

function initials(name: string) {
  const p = name.trim().split(/\s+/);
  const a = p[0]?.[0] ?? "?";
  const b = p[1]?.[0] ?? "";
  return (a + b).toUpperCase();
}

function sortedMessages(messages: Message[]) {
  return [...messages].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}

function replyDrafts(lead: Lead): { label: string; body: string }[] {
  const lastLeadMsg =
    [...lead.messages].filter((m) => m.from === "lead").sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())[0]
      ?.content ?? lead.lastMessage;
  const short = lastLeadMsg.length > 100 ? `${lastLeadMsg.slice(0, 100)}…` : lastLeadMsg;
  const first = lead.name.split(" ")[0] ?? "there";
  return [
    {
      label: "Email",
      body: `Hi ${first},\n\nThanks for your note: “${short}”. I’ll pull the latest on ${lead.propertyInterest ?? "the property"} and follow up with specifics shortly.\n\nBest,\nAgent`,
    },
    {
      label: "SMS",
      body: `Hi ${first} — got your message. I can send ${lead.budgetHint ? `options around ${lead.budgetHint}` : "a short list"} or book a tour. Want a few times?`,
    },
    {
      label: "WhatsApp",
      body: `Hi ${first}, thanks for texting. I’m on it — will reply with details shortly. If easier, say “call” and I’ll ring you.`,
    },
  ];
}

export function NexisLeadDetailView({ lead }: { lead: Lead }) {
  const messages = sortedMessages(lead.messages);
  const monthFormatter = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
  const stampFormatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  const anchor = messages[messages.length - 1]?.timestamp ?? lead.lastMessageTime;
  const drafts = replyDrafts(lead);
  const compsParams = new URLSearchParams();
  if (lead.id === "9") compsParams.set("workspace", "hawthorne");
  if (lead.propertyInterest) compsParams.set("subject", lead.propertyInterest);
  const compsQuery = compsParams.toString();
  const compsHref = compsQuery ? `/comps?${compsQuery}` : "/comps";

  return (
    <div className="cols">
      <div className="col-profile">
        <div className="breadcrumb-row">
          <div className="breadcrumb">
            <Link href="/inbox">‹ Inbox</Link>
          </div>
          <button type="button" className="breadcrumb-actions">
            Actions <span aria-hidden="true">▾</span>
          </button>
        </div>

        <div className="profile-stack">
          <div className="profile-head">
            <div className="identity">
              <div className="avatar-lg" aria-hidden="true">
                {initials(lead.name)}
              </div>
              <div>
                <h1>{lead.name}</h1>
                <div className="title-line">{lead.source ?? "Lead thread"}</div>
                <div className="email-row">
                  <span>{lead.email}</span>
                </div>
              </div>
            </div>
            <div className="quick-actions">
              <div className="qa-item">
                <button className="qa" type="button" aria-label="Note" title="V1 placeholder">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 4h14v12l-4 4H5z" />
                    <path d="M9 8h6M9 12h4" />
                  </svg>
                </button>
                <span className="qa-label">Note</span>
              </div>
              <div className="qa-item">
                <button className="qa" type="button" aria-label="Email" title="V1 placeholder">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="1" />
                    <path d="M3 7l9 6 9-6" />
                  </svg>
                </button>
                <span className="qa-label">Email</span>
              </div>
              <div className="qa-item">
                <button className="qa" type="button" aria-label="Call" title="V1 placeholder">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 3h4l2 6-3 2a12 12 0 006 6l2-3 6 2v4a2 2 0 01-2 2C9 20 4 15 4 8a2 2 0 012-2z" />
                  </svg>
                </button>
                <span className="qa-label">Call</span>
              </div>
              <div className="qa-item">
                <button className="qa" type="button" aria-label="Task" title="V1 placeholder">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 4h14v4H5zM5 10h10M5 14h14M5 18h8" />
                  </svg>
                </button>
                <span className="qa-label">Task</span>
              </div>
              <div className="qa-item">
                <Link className="qa" href={compsHref} aria-label="Comps" title="Open comps">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 19V5" />
                    <path d="M4 14h4l3-5 4 8 3-3h6" />
                  </svg>
                </Link>
                <span className="qa-label">Comps</span>
              </div>
              <div className="qa-item">
                <button className="qa" type="button" aria-label="More" title="V1 placeholder">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="6" cy="12" r="1.5" />
                    <circle cx="12" cy="12" r="1.5" />
                    <circle cx="18" cy="12" r="1.5" />
                  </svg>
                </button>
                <span className="qa-label">More</span>
              </div>
            </div>
          </div>

          <div className="section open">
            <div className="section-h">
              <span className="section-h-left">
                <svg className="chev" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
                Thread summary
              </span>
            </div>
            <div className="section-body">
              <dl className="fields">
                <div className="field">
                  <dt>Stage</dt>
                  <dd>{lead.stage ?? lead.status}</dd>
                </div>
                <div className="field">
                  <dt>Tags</dt>
                  <dd>
                    {(lead.tags ?? []).map((t) => (
                      <span key={t} className="nexis-pill">
                        {t}
                      </span>
                    ))}
                    {!lead.tags?.length && "—"}
                  </dd>
                </div>
                <div className="field">
                  <dt>Property interest</dt>
                  <dd>{lead.propertyInterest ?? "—"}</dd>
                </div>
                <div className="field">
                  <dt>Budget / timeline</dt>
                  <dd>
                    {lead.budgetHint ?? "—"} · {lead.timelineHint ?? "—"}
                  </dd>
                </div>
                <div className="field">
                  <dt>Next action</dt>
                  <dd>{lead.nextAction ?? "—"}</dd>
                </div>
                <div className="field">
                  <dt>Reminder</dt>
                  <dd>
                    {lead.reminderLabel ? `${lead.reminderLabel}` : "—"}
                    {lead.reminderDue && (
                      <span className="muted"> · due {lead.reminderDue.toLocaleString()}</span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="section open">
            <div className="section-h">
              <span className="section-h-left">
                <svg className="chev" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
                Agent notes
              </span>
            </div>
            <div className="section-body">
              <div className="activity-search" style={{ height: "auto", alignItems: "stretch" }}>
                <textarea defaultValue={lead.notes ?? ""} rows={4} placeholder="Private notes (V1 — not saved)" aria-label="Agent notes" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="col-activity">
        <div className="record-tabs-outer">
          <div className="record-tabs-bar">
            <div className="record-tab">Overview</div>
            <div className="record-tab active">Thread</div>
            <div className="record-tab">Intelligence</div>
          </div>
          <div className="record-panel">
            <div className="tab-toolbar">
              <div className="activity-search">
                <input type="search" placeholder="Search in thread" readOnly aria-label="Search in thread" />
              </div>
              <button type="button" className="collapse-all">
                Collapse all
              </button>
            </div>
            <div className="subtabs" role="tablist">
              <button type="button" className="subtab active">
                Activity
              </button>
              <button type="button" className="subtab">
                Notes
              </button>
              <button type="button" className="subtab">
                Emails
              </button>
              <button type="button" className="subtab">
                SMS
              </button>
              <button type="button" className="subtab">
                WhatsApp
              </button>
            </div>
            <div className="timeline">
              <div className="month-label">{monthFormatter.format(anchor)}</div>
              {messages.map((m) => (
                <article key={m.id} className="tl-item">
                  <div className="tl-title-row">
                    <span className="tl-title-main">
                      <strong>{channelLabel(m.channel)}</strong> <span className="tl-by">{m.from === "lead" ? "Lead" : "You"}</span>
                    </span>
                    <time className="tl-time" dateTime={m.timestamp.toISOString()}>
                      {stampFormatter.format(m.timestamp)}
                    </time>
                  </div>
                  <div className="tl-body">{m.content}</div>
                </article>
              ))}
            </div>

            <div className="nexis-page-head" style={{ marginTop: 16 }}>
              <h2 style={{ fontSize: 16 }}>Suggested replies (manual copy)</h2>
              <p className="muted">V1: drafts only — no auto-send.</p>
            </div>
            {drafts.map((d) => (
              <div key={d.label} className="nexis-draft">
                <div className="nexis-draft-head">
                  <strong style={{ color: "var(--text-slate)" }}>{d.label}</strong>
                  <NexisCopy text={d.body} />
                </div>
                <div className="tl-body" style={{ whiteSpace: "pre-wrap" }}>
                  {d.body}
                </div>
              </div>
            ))}

            <div className="nexis-page-head" style={{ marginTop: 16 }}>
              <h2 style={{ fontSize: 16 }}>Follow-up reminder</h2>
              <p className="muted">Set a timer (mock UI).</p>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="collapse-all">
                24 hours
              </button>
              <button type="button" className="collapse-all">
                3 days
              </button>
              <button type="button" className="collapse-all">
                Snooze
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="col-related">
        <div className="breeze-wrap">
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <svg className="chev" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
            <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text-slate)" }}>Thread summary</span>
          </div>
          <div className="ai-gradient-frame">
            <div className="ai-card-inner">
              <div className="ai-title">
                Lead summary{" "}
                <span className="ai-badge">
                  <svg viewBox="0 0 24 24" width="10" height="10" aria-hidden="true">
                    <path fill="#fff" d="M12 2l2 6h6l-5 4 2 6-5-4-5 4 2-6-5-4h6l2-6z" />
                  </svg>{" "}
                  AI
                </span>
              </div>
              <div className="ai-generated">Generated from latest messages (V1 mock)</div>
              <div className="ai-body">{lead.aiSummary ?? "No summary yet."}</div>
              <button type="button" className="ask-btn">
                + Ask a question
              </button>
            </div>
          </div>
        </div>

        <div className="related">
          <div className="section open">
            <div className="section-h-row">
              <button type="button" className="section-toggle">
                <svg className="chev" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
                Comps ({MOCK_COMPS.length})
              </button>
              <Link className="breadcrumb-actions" href={compsHref}>
                Open
              </Link>
            </div>
            <div className="section-body">
              <p className="related-blurb">Mock MLS comparables for demos. Export to PDF in a later step.</p>
            </div>
          </div>
          <div className="section open">
            <div className="section-h-row">
              <button type="button" className="section-toggle">
                <svg className="chev" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
                Reminders (0)
              </button>
            </div>
            <div className="section-body">
              <p className="related-blurb">Snooze and overdue flags surface on Today when set (V1 mock).</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
