"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { NexisLeadsEmptyState } from "@/components/nexis/nexis-leads-empty-state";import type { Lead } from "@/data/leads";
import {
  contactInitials,
  mapLeadToListItem,
  sourceLabel,
  statusBadgeLabel,
} from "@/lib/nexis/contacts-view";
import { leadContactThreadPath } from "@/lib/nexis/lead-routes";

export type NexisContactsWorkspaceProps = {
  leads: Lead[];
  initialLeadId?: string | null;
};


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

function IconSearch() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" strokeLinecap="round" />
    </svg>
  );
}

function IconTrash() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M4 7h16M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M10 11v6M14 11v6M6 7l1 12a1 1 0 001 1h8a1 1 0 001-1l1-12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconAddContact({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <circle cx="9.5" cy="8" r="3" fill="currentColor" />
      <path d="M4.5 18.5c0-2.8 2.2-5 5-5s5 2.2 5 5" fill="currentColor" />
      <path d="M17.5 9v4.5M15.25 11.25h4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function AddContactButton({ className = "" }: { className?: string }) {  return (
    <button
      type="button"
      className={`nexis-contacts__head-icon${className ? ` ${className}` : ""}`}
      aria-label="Add contact"
      title="Add contact (V1 preview)"
    >
      <IconAddContact />
    </button>
  );
}

function IconContactSilhouette() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="8.5" r="3.5" fill="#94a3b8" />
      <path d="M5 19.5c0-3.5 3.1-6.5 7-6.5s7 3 7 6.5" fill="#94a3b8" />
    </svg>
  );
}

function matchesContactSearch(lead: Lead, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) {
    return true;
  }
  const haystack = [lead.name, lead.email, lead.company, lead.phone, lead.address]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

function formatLastActivity(d: Date): string {
  return d.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}

function copyEmail(email: string) {
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    void navigator.clipboard.writeText(email);
  }
}

function contactsPageHref(leadId: string): string {
  return `/contacts?id=${encodeURIComponent(leadId)}`;
}

export function NexisContactsWorkspace({ leads, initialLeadId }: NexisContactsWorkspaceProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(initialLeadId ?? null);
  const [removedIds, setRemovedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setSelectedId(initialLeadId ?? null);
  }, [initialLeadId]);
  const visibleLeads = useMemo(
    () => leads.filter((lead) => !removedIds.has(lead.id)),
    [leads, removedIds],
  );

  const filteredLeads = useMemo(() => {
    return visibleLeads.filter((lead) => matchesContactSearch(lead, searchQuery));
  }, [visibleLeads, searchQuery]);

  const listItems = useMemo(() => filteredLeads.map(mapLeadToListItem), [filteredLeads]);

  const selected = useMemo(() => {
    if (!filteredLeads.length) {
      return null;
    }
    if (selectedId) {
      return filteredLeads.find((l) => l.id === selectedId) ?? filteredLeads[0];
    }
    return filteredLeads[0];
  }, [filteredLeads, selectedId]);

  const selectLead = useCallback((leadId: string) => {
    setSelectedId(leadId);
  }, []);

  const removeLead = useCallback(
    (leadId: string) => {
      setRemovedIds((prev) => new Set(prev).add(leadId));
      if (selectedId === leadId) {
        const remaining = visibleLeads.filter((lead) => lead.id !== leadId);
        setSelectedId(remaining[0]?.id ?? null);
      }
    },
    [selectedId, visibleLeads],
  );
  const contactThreadHref = useCallback((lead: Lead) => leadContactThreadPath(lead), []);

  if (!leads.length) {
    return (
      <NexisLeadsEmptyState message="No leads yet. Go to Settings and sync Gmail, or add a lead." />
    );
  }

  const badge = selected ? statusBadgeLabel(selected.status) : "";
  const selectedThreadHref = selected ? contactThreadHref(selected) : "/contacts";

  return (
    <div className="nexis-contacts nexis-main-tint">
      <div className="nexis-contacts__search-row">
        <div className="activity-search nexis-contacts__search">
          <input
            type="search"
            placeholder="Search leads by name or email"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search leads"
          />
          <span className="search-icon" aria-hidden>
            <IconSearch />
          </span>
        </div>
      </div>

      <div className="nexis-contacts__layout nexis-contacts__layout--with-rail">
        <aside className="nexis-contacts__rail card" aria-label="Contact List">
          <div className="nexis-contacts__rail-head muted">
            <span className="nexis-contacts__rail-head-label nexis-contacts__rail-head-label--inline-add">
              Contact List ({listItems.length}
              {searchQuery.trim() ? ` of ${visibleLeads.length}` : ""})
              <span className="nexis-contacts__rail-head-icons">
                <AddContactButton />
              </span>            </span>
          </div>
          {listItems.length === 0 ? (
            <p className="muted nexis-contacts__rail-empty">No leads match your search.</p>
          ) : (
            <ul className="nexis-contacts__rail-list nexis-contacts__rail-list--records">
              {listItems.map((item) => {
                const active = selected ? item.id === selected.id : false;
                return (
                  <li
                    key={item.id}
                    className={`nexis-contacts__rail-row${active ? " nexis-contacts__rail-row--active" : ""}`}
                  >
                    <Link                      href={contactsPageHref(item.id)}
                      scroll={false}
                      className="nexis-contacts__rail-item"
                      aria-current={active ? "true" : undefined}
                      aria-label={`View ${item.name}`}
                      onClick={() => selectLead(item.id)}
                    >
                      <span className="nexis-contacts__rail-avatar nexis-contacts__rail-avatar--silhouette" aria-hidden>
                        <IconContactSilhouette />
                      </span>
                      <span className="nexis-contacts__rail-text">
                        <span className="nexis-contacts__rail-name">{item.name}</span>
                        <span className="nexis-contacts__rail-email">{item.email}</span>
                      </span>
                    </Link>
                    <button
                      type="button"
                      className="nexis-contacts__rail-delete"
                      aria-label={`Delete ${item.name}`}
                      title={`Delete ${item.name}`}
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        removeLead(item.id);
                      }}
                    >
                      <IconTrash />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        {selected ? (
        <section className="nexis-contacts__profile card" aria-label={`${selected.name} profile`}>
          <div className="nexis-contacts__breadcrumb muted">
            <span>Leads</span>
            <span className="nexis-contacts__bc-sep" aria-hidden>
              /
            </span>
            <span>{selected.name}</span>
          </div>

          <div className="nexis-contacts__hero">
            <div className="nexis-contacts__avatar-wrap">
              <span className="nexis-contacts__avatar nexis-contacts__avatar--initials" aria-hidden>
                {contactInitials(selected.name)}
              </span>
            </div>
            <div className="nexis-contacts__hero-text">
              <div className="nexis-contacts__name-row">
                <h1 className="nexis-contacts__name">{selected.name}</h1>
                <Link href={selectedThreadHref} className="nexis-btn-primary nexis-contacts__inbox-btn">
                  Inbox
                </Link>
              </div>
              <span className="nexis-contacts__badge">
                <span className="nexis-contacts__badge-dot" aria-hidden />
                {badge}
              </span>
            </div>
          </div>

          <div className="nexis-contacts__actions" role="toolbar" aria-label="Contact actions">
            <button type="button" className="nexis-contacts__icon-btn" aria-label="Call" disabled={!selected.phone}>
              <IconPhone />
            </button>
            <button type="button" className="nexis-contacts__icon-btn" aria-label="Message">
              <IconMail />
            </button>
            <Link href={selectedThreadHref} className="nexis-contacts__icon-btn" aria-label="Open email thread">
              <IconMail />
            </Link>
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
                <span>{selected.email}</span>
                <button
                  type="button"
                  className="nexis-contacts__copy link-teal"
                  title="Copy email"
                  aria-label="Copy email"
                  onClick={() => copyEmail(selected.email)}
                >
                  Copy
                </button>
              </div>
            </div>
            <Link href="/property-interest" className="link-teal nexis-contacts__add-link">
              + Add a property
            </Link>
          </div>

          <div className="nexis-contacts__section nexis-contacts__section--meta">
            <div className="nexis-contacts__meta-stack">
              <div>
                <div className="nexis-contacts__label muted">Last activity</div>
                <div className="nexis-contacts__meta-val">{formatLastActivity(selected.lastMessageTime)}</div>
              </div>
              <div>
                <div className="nexis-contacts__label muted">Lead source</div>
                <div className="nexis-contacts__meta-val nexis-contacts__meta-val--with-icon">
                  <span className="nexis-contacts__g-mark" aria-hidden>
                    G
                  </span>
                  {sourceLabel(selected.source)}
                </div>
              </div>
            </div>
          </div>
        </section>
        ) : (
          <section className="nexis-contacts__profile card nexis-contacts__profile--empty">
            <p className="muted">Search for a lead by name or email to view their details.</p>
          </section>
        )}
      </div>
    </div>
  );
}