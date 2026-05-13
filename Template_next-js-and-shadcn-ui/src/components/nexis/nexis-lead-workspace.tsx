"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { NexisCopy } from "@/components/nexis/nexis-copy";
import type { Lead, LeadTodo, Message } from "@/data/leads";
import {
  buildCompsHrefForLead,
  channelLabel,
  leadPropertyList,
  mockLeads,
} from "@/data/leads";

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

function stageLabel(lead: Lead): string {
  if (lead.stage === "new") return "New lead";
  if (lead.stage === "active") return "Active";
  if (lead.stage === "follow-up") return "Follow-up";
  if (lead.stage === "qualified") return "Qualified";
  if (lead.status === "waiting") return "Awaiting reply";
  if (lead.status === "stale") return "Nurture";
  return "In pipeline";
}

function defaultTasks(lead: Lead): LeadTodo[] {
  const base: LeadTodo[] = [];
  if (lead.nextAction) {
    base.push({ id: "nx-default", label: lead.nextAction, due: "Next", done: false });
  }
  base.push({ id: "nx-touch", label: "Log touchpoint after outreach", done: false });
  return base;
}

function mergeTasks(lead: Lead): LeadTodo[] {
  if (lead.tasks?.length) {
    return lead.tasks.map((t) => ({ ...t }));
  }
  return defaultTasks(lead);
}

function leadPager(lead: Lead) {
  const ordered = [...mockLeads].sort((a, b) => a.name.localeCompare(b.name));
  const idx = ordered.findIndex((l) => l.id === lead.id);
  return {
    index: idx >= 0 ? idx + 1 : 1,
    total: ordered.length,
    prev: idx > 0 ? ordered[idx - 1] : undefined,
    next: idx >= 0 && idx < ordered.length - 1 ? ordered[idx + 1] : undefined,
  };
}

type CenterTab = "activity" | "tasks" | "messages";

export function NexisLeadWorkspace({ lead }: { lead: Lead }) {
  const messages = useMemo(() => sortedMessages(lead.messages), [lead.messages]);
  const drafts = useMemo(() => replyDrafts(lead), [lead]);
  const properties = useMemo(() => leadPropertyList(lead), [lead]);
  const pager = useMemo(() => leadPager(lead), [lead]);

  const [tab, setTab] = useState<CenterTab>("activity");
  const [tasks, setTasks] = useState<LeadTodo[]>(() => mergeTasks(lead));

  useEffect(() => {
    setTasks(mergeTasks(lead));
    setTab("activity");
  }, [lead.id]);

  const monthFormatter = useMemo(
    () => new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }),
    [],
  );
  const stampFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }),
    [],
  );
  const anchor = messages[messages.length - 1]?.timestamp ?? lead.lastMessageTime;

  const toggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const openTasks = tasks.filter((t) => !t.done).length;

  return (
    <div className="nexis-lead-ws nexis-main-tint">
      <div className="nexis-lead-ws__col nexis-lead-ws__col--profile">
        <div className="nexis-lead-ws__crumbs">
          <Link href="/inbox" className="nexis-lead-ws__crumb-link">
            Inbox
          </Link>
          <span className="nexis-lead-ws__crumb-sep" aria-hidden>
            /
          </span>
          <span className="nexis-lead-ws__crumb-current">Lead</span>
        </div>

        <div className="nexis-lead-ws__pager">
          <span className="nexis-lead-ws__pager-label muted">
            Person {pager.index} of {pager.total}
          </span>
          <span className="nexis-lead-ws__pager-nav">
            {pager.prev ? (
              <Link href={`/lead/${pager.prev.id}`} className="nexis-lead-ws__pager-btn" aria-label="Previous lead">
                ‹
              </Link>
            ) : (
              <span className="nexis-lead-ws__pager-btn nexis-lead-ws__pager-btn--off" aria-hidden>
                ‹
              </span>
            )}
            {pager.next ? (
              <Link href={`/lead/${pager.next.id}`} className="nexis-lead-ws__pager-btn" aria-label="Next lead">
                ›
              </Link>
            ) : (
              <span className="nexis-lead-ws__pager-btn nexis-lead-ws__pager-btn--off" aria-hidden>
                ›
              </span>
            )}
          </span>
        </div>

        <div className="nexis-lead-ws__card nexis-lead-ws__card--profile">
          <div className="nexis-lead-ws__profile-head">
            <div className="nexis-lead-ws__identity">
              <div className="nexis-lead-ws__avatar" aria-hidden>
                {initials(lead.name)}
              </div>
              <div className="nexis-lead-ws__identity-text">
                <div className="nexis-lead-ws__name-row">
                  <h1 className="nexis-lead-ws__title">{lead.name}</h1>
                  <span className="nexis-lead-ws__badge">{stageLabel(lead)}</span>
                </div>
                {lead.company ? <p className="nexis-lead-ws__company muted">{lead.company}</p> : null}
                <p className="nexis-lead-ws__source muted">{lead.source ?? "Lead"}</p>
              </div>
            </div>

            <div className="nexis-lead-ws__quick-actions">
              <button type="button" className="nexis-lead-ws__qa" aria-label="Call" title="V1 placeholder">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 3h4l2 6-3 2a12 12 0 006 6l2-3 6 2v4a2 2 0 01-2 2C9 20 4 15 4 8a2 2 0 012-2z" />
                </svg>
              </button>
              <button type="button" className="nexis-lead-ws__qa" aria-label="Message" title="V1 placeholder">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 5h16v11H8l-4 3V5z" />
                </svg>
              </button>
              <button type="button" className="nexis-lead-ws__qa" aria-label="Email" title="V1 placeholder">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="1" />
                  <path d="M3 7l9 6 9-6" />
                </svg>
              </button>
              <button type="button" className="nexis-lead-ws__qa" aria-label="Note" title="V1 placeholder">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 4h14v12l-4 4H5z" />
                  <path d="M9 8h6M9 12h4" />
                </svg>
              </button>
              <Link
                href={buildCompsHrefForLead(lead.id, lead.propertyInterest ?? "Comps")}
                className="nexis-lead-ws__qa"
                aria-label="Open comps"
                title="Comps / CMA"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 19V5" />
                  <path d="M4 14h4l3-5 4 8 3-3h6" />
                </svg>
              </Link>
            </div>
          </div>

          <div className="nexis-lead-ws__contact-block">
            {lead.phone ? (
              <div className="nexis-lead-ws__contact-row">
                <span className="nexis-lead-ws__contact-label muted">Phone</span>
                <span className="nexis-lead-ws__contact-value">{lead.phone}</span>
              </div>
            ) : null}
            <div className="nexis-lead-ws__contact-row">
              <span className="nexis-lead-ws__contact-label muted">Email</span>
              <span className="nexis-lead-ws__contact-value nexis-lead-ws__contact-value--with-copy">
                <span className="nexis-lead-ws__email-text">{lead.email}</span>
                <NexisCopy text={lead.email} label="Copy" />
              </span>
            </div>
            {lead.address ? (
              <div className="nexis-lead-ws__contact-row">
                <span className="nexis-lead-ws__contact-label muted">Address</span>
                <span className="nexis-lead-ws__contact-value">{lead.address}</span>
              </div>
            ) : null}
          </div>
        </div>

        <section className="nexis-lead-ws__card">
          <div className="nexis-lead-ws__card-head">
            <h2 className="nexis-lead-ws__card-title">Property interests</h2>
            <p className="nexis-lead-ws__card-sub muted">Open comps &amp; CMA for each.</p>
          </div>
          {properties.length ? (
            <ul className="nexis-lead-ws__prop-list">
              {properties.map((p) => (
                <li key={p.id}>
                  <Link href={buildCompsHrefForLead(lead.id, p.title)} className="nexis-lead-ws__prop-link">
                    <span className="nexis-lead-ws__prop-title">{p.title}</span>
                    {p.line2 ? <span className="nexis-lead-ws__prop-meta muted">{p.line2}</span> : null}
                    <span className="nexis-lead-ws__prop-chev" aria-hidden>
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="nexis-lead-ws__empty muted">No saved properties yet.</p>
          )}
          <button type="button" className="nexis-lead-ws__ghost-btn" disabled>
            + Add a property <span className="muted">(V1)</span>
          </button>
        </section>

        <section className="nexis-lead-ws__card">
          <div className="nexis-lead-ws__card-head">
            <h2 className="nexis-lead-ws__card-title">At a glance</h2>
          </div>
          <dl className="nexis-lead-ws__dl">
            <div className="nexis-lead-ws__dl-row">
              <dt className="muted">Budget</dt>
              <dd>{lead.budgetHint ?? "—"}</dd>
            </div>
            <div className="nexis-lead-ws__dl-row">
              <dt className="muted">Timeline</dt>
              <dd>{lead.timelineHint ?? "—"}</dd>
            </div>
            <div className="nexis-lead-ws__dl-row">
              <dt className="muted">Tags</dt>
              <dd className="nexis-lead-ws__tags">
                {(lead.tags ?? []).map((t) => (
                  <span key={t} className="nexis-pill">
                    {t}
                  </span>
                ))}
                {!lead.tags?.length ? "—" : null}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <div className="nexis-lead-ws__col nexis-lead-ws__col--main">
        <div className="nexis-lead-ws__card nexis-lead-ws__card--stretch">
          <div className="nexis-lead-ws__tabs" role="tablist" aria-label="Lead workspace">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "activity"}
              className={`nexis-lead-ws__tab${tab === "activity" ? " nexis-lead-ws__tab--active" : ""}`}
              onClick={() => setTab("activity")}
            >
              Activity
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "tasks"}
              className={`nexis-lead-ws__tab${tab === "tasks" ? " nexis-lead-ws__tab--active" : ""}`}
              onClick={() => setTab("tasks")}
            >
              Tasks
              {openTasks ? <span className="nexis-lead-ws__tab-count">{openTasks}</span> : null}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "messages"}
              className={`nexis-lead-ws__tab${tab === "messages" ? " nexis-lead-ws__tab--active" : ""}`}
              onClick={() => setTab("messages")}
            >
              Messages
            </button>
          </div>

          {tab === "activity" ? (
            <div className="nexis-lead-ws__panel">
              <div className="nexis-lead-ws__panel-toolbar">
                <input type="search" className="nexis-lead-ws__search" placeholder="Search timeline (V1)" readOnly aria-label="Search timeline" />
              </div>
              <div className="nexis-lead-ws__timeline">
                <div className="nexis-lead-ws__month-label">{monthFormatter.format(anchor)}</div>
                {messages.map((m) => (
                  <article key={m.id} className="nexis-lead-ws__tl-item">
                    <div className="nexis-lead-ws__tl-head">
                      <span>
                        <strong>{channelLabel(m.channel)}</strong>
                        <span className="muted"> · {m.from === "lead" ? "Lead" : "You"}</span>
                      </span>
                      <time dateTime={m.timestamp.toISOString()} className="muted">
                        {stampFormatter.format(m.timestamp)}
                      </time>
                    </div>
                    <p className="nexis-lead-ws__tl-body">{m.content}</p>
                  </article>
                ))}
              </div>
            </div>
          ) : null}

          {tab === "tasks" ? (
            <div className="nexis-lead-ws__panel">
              <p className="nexis-lead-ws__panel-intro muted">Check off as you go — local preview only (not saved).</p>
              <ul className="nexis-lead-ws__task-list">
                {tasks.map((t) => (
                  <li key={t.id} className="nexis-lead-ws__task-row">
                    <label className="nexis-lead-ws__task-label">
                      <input type="checkbox" checked={t.done} onChange={() => toggleTask(t.id)} className="nexis-lead-ws__task-check" />
                      <span className={t.done ? "nexis-lead-ws__task-done" : undefined}>{t.label}</span>
                    </label>
                    {t.due ? <span className="nexis-lead-ws__task-due muted">{t.due}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {tab === "messages" ? (
            <div className="nexis-lead-ws__panel">
              <p className="nexis-lead-ws__panel-intro muted">Latest thread preview — compose is placeholder.</p>
              <div className="nexis-lead-ws__compose">
                <textarea readOnly rows={4} placeholder="Type a message… (V1)" className="nexis-lead-ws__textarea" aria-label="Message composer" />
                <div className="nexis-lead-ws__compose-actions">
                  <button type="button" className="nexis-lead-ws__primary-btn" disabled>
                    Send
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="nexis-lead-ws__col nexis-lead-ws__col--rail">
        <section className="nexis-lead-ws__card">
          <div className="nexis-lead-ws__card-head">
            <h2 className="nexis-lead-ws__card-title">Where we&apos;re at</h2>
          </div>
          <div className="nexis-lead-ws__pipeline">
            <div className="nexis-lead-ws__pipe-step nexis-lead-ws__pipe-step--on">
              <span className="nexis-lead-ws__pipe-dot" />
              <div>
                <div className="nexis-lead-ws__pipe-label">{stageLabel(lead)}</div>
                <div className="muted nexis-lead-ws__pipe-meta">Stage · {lead.stage ?? lead.status}</div>
              </div>
            </div>
            <div className="nexis-lead-ws__pipe-step">
              <span className="nexis-lead-ws__pipe-dot nexis-lead-ws__pipe-dot--muted" />
              <div>
                <div className="nexis-lead-ws__pipe-label">Next touch</div>
                <div className="muted nexis-lead-ws__pipe-meta">{lead.nextAction ?? "Define a next step"}</div>
              </div>
            </div>
          </div>
          {lead.reminderLabel || lead.reminderDue ? (
            <div className="nexis-lead-ws__reminder">
              <span className="nexis-lead-ws__reminder-label">Reminder</span>
              <span>
                {lead.reminderLabel ?? "—"}
                {lead.reminderDue ? <span className="muted"> · {lead.reminderDue.toLocaleString()}</span> : null}
              </span>
            </div>
          ) : null}
        </section>

        <section className="nexis-lead-ws__card">
          <div className="nexis-lead-ws__card-head">
            <h2 className="nexis-lead-ws__card-title">Next responses</h2>
            <p className="nexis-lead-ws__card-sub muted">Copy a draft — no auto-send.</p>
          </div>
          <div className="nexis-lead-ws__drafts">
            {drafts.map((d) => (
              <div key={d.label} className="nexis-lead-ws__draft">
                <div className="nexis-lead-ws__draft-head">
                  <strong>{d.label}</strong>
                  <NexisCopy text={d.body} />
                </div>
                <pre className="nexis-lead-ws__draft-body">{d.body}</pre>
              </div>
            ))}
          </div>
        </section>

        <section className="nexis-lead-ws__card">
          <div className="nexis-lead-ws__card-head">
            <h2 className="nexis-lead-ws__card-title">Quick SMS</h2>
            <p className="nexis-lead-ws__card-sub muted">{lead.phone ?? "No phone on file"}</p>
          </div>
          <textarea readOnly rows={3} className="nexis-lead-ws__textarea" placeholder="Texting preview (V1)…" aria-label="SMS preview" />
        </section>

        <section className="nexis-lead-ws__card nexis-lead-ws__card--ai">
          <div className="nexis-lead-ws__ai-head">
            <span className="nexis-lead-ws__card-title">Keep handy</span>
            <span className="nexis-lead-ws__ai-badge">AI</span>
          </div>
          <p className="nexis-lead-ws__ai-body">{lead.aiSummary ?? "No summary yet."}</p>
          <button type="button" className="nexis-lead-ws__ghost-btn" disabled>
            Ask a follow-up question <span className="muted">(V1)</span>
          </button>
        </section>

        <section className="nexis-lead-ws__card">
          <div className="nexis-lead-ws__card-head">
            <h2 className="nexis-lead-ws__card-title">Agent notes</h2>
          </div>
          <textarea defaultValue={lead.notes ?? ""} rows={4} className="nexis-lead-ws__textarea" placeholder="Private notes (not saved)" aria-label="Agent notes" />
        </section>
      </div>
    </div>
  );
}
