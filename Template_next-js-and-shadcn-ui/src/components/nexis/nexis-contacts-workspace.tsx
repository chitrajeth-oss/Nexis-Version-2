"use client";

import Link from "next/link";
import { useState } from "react";

import { MOCK_CONTACT, MOCK_CONTACT_EMAILS } from "@/data/contacts-mock";

const TABS = [
  { id: "activity", label: "Activity" },
  { id: "tasks", label: "Tasks" },
  { id: "emails", label: "Emails" },
  { id: "communications", label: "Communications" },
  { id: "documents", label: "Documents" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function IconCopy() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M6 16H5a2 2 0 01-2-2V5a2 2 0 012-2h9a2 2 0 012 2v1" />
    </svg>
  );
}

function IconPhone() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M6 3h4l2 6-3 2a12 12 0 006 6l2-3 6 2v4a2 2 0 01-2 2C9 20 4 15 4 8a2 2 0 012-2z" strokeLinejoin="round" />
    </svg>
  );
}

function IconMail() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="3" y="5" width="18" height="14" rx="1" />
      <path d="M3 7l9 6 9-6" />
    </svg>
  );
}

function IconCalendar() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="4" y="5" width="16" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M4 11h16" strokeLinecap="round" />
    </svg>
  );
}

function IconMore() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
    </svg>
  );
}

function IconChevronDown() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function NexisContactsWorkspace() {
  const [tab, setTab] = useState<TabId>("emails");

  return (
    <div className="nexis-contacts nexis-main-tint">
      <div className="nexis-contacts__layout">
        <section className="nexis-contacts__profile card">
          <div className="nexis-contacts__breadcrumb muted">
            <span>Contacts</span>
            <span className="nexis-contacts__bc-sep" aria-hidden>
              /
            </span>
            <span>{MOCK_CONTACT.name}</span>
          </div>

          <div className="nexis-contacts__hero">
            <div className="nexis-contacts__avatar-wrap">
              <img
                src={MOCK_CONTACT.avatarUrl}
                alt=""
                className="nexis-contacts__avatar"
                referrerPolicy="no-referrer"
                width={72}
                height={72}
              />
            </div>
            <div className="nexis-contacts__hero-text">
              <h1 className="nexis-contacts__name">{MOCK_CONTACT.name}</h1>
              <p className="nexis-contacts__company muted">{MOCK_CONTACT.company}</p>
              <span className="nexis-contacts__badge">
                <span className="nexis-contacts__badge-dot" aria-hidden />
                {MOCK_CONTACT.badge}
              </span>
            </div>
          </div>

          <div className="nexis-contacts__actions" role="toolbar" aria-label="Contact actions">
            <button type="button" className="nexis-contacts__icon-btn" aria-label="Call">
              <IconPhone />
            </button>
            <button type="button" className="nexis-contacts__icon-btn" aria-label="Message">
              <IconMail />
            </button>
            <button type="button" className="nexis-contacts__icon-btn" aria-label="Email">
              <IconMail />
            </button>
            <button type="button" className="nexis-contacts__icon-btn" aria-label="Schedule">
              <IconCalendar />
            </button>
            <button type="button" className="nexis-contacts__icon-btn" aria-label="More">
              <IconMore />
            </button>
          </div>

          <div className="nexis-contacts__section">
            <h2 className="nexis-contacts__section-title">Contact info</h2>
            <div className="nexis-contacts__field">
              <span className="nexis-contacts__label muted">Email</span>
              <div className="nexis-contacts__field-row">
                <span>{MOCK_CONTACT.email}</span>
                <button type="button" className="nexis-contacts__copy" title="Copy email" aria-label="Copy email">
                  <IconCopy />
                </button>
              </div>
            </div>
            <div className="nexis-contacts__field">
              <span className="nexis-contacts__label muted">Phone</span>
              <div>
                {MOCK_CONTACT.phone}{" "}
                <span className="muted">({MOCK_CONTACT.phoneLabel})</span>
              </div>
            </div>
            <div className="nexis-contacts__field">
              <span className="nexis-contacts__label muted">Address</span>
              <div>
                {MOCK_CONTACT.addressLines.map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </div>
            </div>
            <Link href="/property-interest" className="link-teal nexis-contacts__add-link">
              + Add a property
            </Link>
          </div>

          <div className="nexis-contacts__section nexis-contacts__section--meta">
            <div className="nexis-contacts__meta-stack">
              <div>
                <div className="nexis-contacts__label muted">Date created</div>
                <div className="nexis-contacts__meta-val">{MOCK_CONTACT.created}</div>
              </div>
              <div>
                <div className="nexis-contacts__label muted">Lead source</div>
                <div className="nexis-contacts__meta-val nexis-contacts__meta-val--with-icon">
                  <span className="nexis-contacts__g-mark" aria-hidden>
                    G
                  </span>
                  {MOCK_CONTACT.leadSource}
                </div>
              </div>
              <div>
                <div className="nexis-contacts__label muted">Assigned to</div>
                <button type="button" className="nexis-contacts__pill-btn">
                  <span className="nexis-contacts__mini-avatar" aria-hidden>
                    J
                  </span>
                  {MOCK_CONTACT.assignedTo}
                  <IconChevronDown />
                </button>
              </div>
              <div>
                <div className="nexis-contacts__label muted">Lead status</div>
                <button type="button" className="nexis-contacts__pill-btn">
                  {MOCK_CONTACT.badge}
                  <IconChevronDown />
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="nexis-contacts__panel card">
          <div className="nexis-contacts__tabs" role="tablist" aria-label="Contact workspace">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`nexis-contacts__tab${tab === t.id ? " nexis-contacts__tab--active" : ""}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="nexis-contacts__tab-body">
            {tab === "emails" ? (
              <>
                <h2 className="nexis-contacts__emails-h">Emails ({MOCK_CONTACT_EMAILS.length})</h2>
                <ul className="nexis-contacts__email-list">
                  {MOCK_CONTACT_EMAILS.map((row) => (
                    <li key={row.id} className="nexis-contacts__email-item">
                      <div className="nexis-contacts__email-avatar" aria-hidden>
                        {row.avatarUrl ? (
                          <img src={row.avatarUrl} alt="" referrerPolicy="no-referrer" width={40} height={40} />
                        ) : (
                          row.initials
                        )}
                      </div>
                      <div className="nexis-contacts__email-main">
                        <div className="nexis-contacts__email-top">
                          <span className="nexis-contacts__email-from">{row.sender}</span>
                          <span className="nexis-contacts__email-to muted">{row.toLine}</span>
                        </div>
                        <div className="nexis-contacts__email-subject">{row.subject}</div>
                        <div className="nexis-contacts__email-preview muted">{row.preview}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="muted nexis-contacts__placeholder">
                <strong className="nexis-contacts__ph-strong">{TABS.find((x) => x.id === tab)?.label}</strong> — V1
                placeholder. Wire timeline, tasks, or files here.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
