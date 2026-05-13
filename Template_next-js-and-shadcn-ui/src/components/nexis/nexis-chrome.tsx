"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { Fragment, Suspense } from "react";

import { NexisPreferenceSync } from "@/components/nexis/nexis-preference-sync";
import { CMA_WORKSPACE_HAWTHORNE } from "@/data/cma-workspace";

type NavSubItem = {
  href: string;
  label: string;
  workspace: string;
};

type NavItem = {
  href: string;
  label: string;
  icon: ReactNode;
  match: (pathname: string) => boolean;
  chevron?: boolean;
  subitems?: NavSubItem[];
};

function matchLeadPath(p: string) {
  return p === "/lead" || /^\/lead\/[^/]+$/.test(p);
}

function matchCrmPath(p: string) {
  return p === "/crm" || p.startsWith("/crm/");
}

const nav: NavItem[] = [
  { href: "/today", label: "Dashboard", icon: <IconDashboard />, match: (p) => p === "/today" },
  { href: "/inbox", label: "Leads Inbox", icon: <IconInbox />, match: (p) => p === "/inbox" },
  { href: "/crm", label: "Lead 1", icon: <IconCrm />, match: matchCrmPath },
  { href: "/lead", label: "Lead 2", icon: <IconLead />, match: matchLeadPath },
  { href: "/follow-up", label: "Follow-up Queue", icon: <IconClipboard />, match: (p) => p.startsWith("/follow-up") },
  { href: "/pipeline", label: "Pipeline", icon: <IconPipeline />, match: (p) => p.startsWith("/pipeline") },
  {
    href: "/contacts",
    label: "Contacts",
    icon: <IconContacts />,
    match: (p) => p.startsWith("/contacts"),
  },
  {
    href: "/property-interest",
    label: "Property Interest",
    icon: <IconPropertyInterest />,
    match: (p) => p.startsWith("/property-interest"),
  },
  {
    href: "/comps",
    label: "Comps / CMA",
    icon: <IconShield />,
    match: (p) => p.startsWith("/comps"),
    chevron: true,
    subitems: [
      {
        href: `/comps?workspace=${CMA_WORKSPACE_HAWTHORNE.id}`,
        label: CMA_WORKSPACE_HAWTHORNE.sidebarLabel,
        workspace: CMA_WORKSPACE_HAWTHORNE.id,
      },
    ],
  },
  { href: "/templates", label: "Templates & Replies", icon: <IconTemplates />, match: (p) => p.startsWith("/templates") },
  { href: "/settings", label: "Settings", icon: <IconSettings />, match: (p) => p === "/settings" },
];

function isSubActive(searchParams: URLSearchParams, sub: NavSubItem) {
  const ws = searchParams.get("workspace");
  if (sub.workspace === CMA_WORKSPACE_HAWTHORNE.id) {
    return ws === CMA_WORKSPACE_HAWTHORNE.id || ws === null;
  }
  return ws === sub.workspace;
}

function NexisSidebarNavItems() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <>
      {nav.map((item) => {
        const active = item.match(pathname);
        const className = `nav-row${active ? " active" : ""}${item.chevron ? " nav-row--with-chevron" : ""}`;
        return (
          <Fragment key={item.href}>
            <Link href={item.href} className={className}>
              <span className="nav-row-inner">
                {item.icon}
                <span className="nav-row-label">{item.label}</span>
              </span>
              {item.chevron ? (
                <span className="nav-row-chevron" aria-hidden>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              ) : null}
            </Link>
            {item.subitems && item.match(pathname)
              ? item.subitems.map((sub) => {
                  const subActive = isSubActive(searchParams, sub);
                  return (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      className={`nav-row nav-row--sub${subActive ? " active" : ""}`}
                    >
                      <span className="nav-row-label">{sub.label}</span>
                    </Link>
                  );
                })
              : null}
          </Fragment>
        );
      })}
    </>
  );
}

export function NexisChrome({ children, fontClassName }: { children: ReactNode; fontClassName: string }) {
  return (
    <div className={`nexis-app ${fontClassName}`}>
      <aside className="sidebar" aria-label="Main navigation">
        <div className="sidebar-brand-row">
          <Link href="/today" className="sidebar-brand-link" title="Nexis home" aria-label="Nexis home">
            <span className="sidebar-brand">
              <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <g stroke="currentColor" strokeLinecap="butt" strokeLinejoin="miter">
                  <path strokeWidth="4.1" d="M8 3.5V28.5" />
                  <path strokeWidth="4.1" d="M24 3.5V28.5" />
                  <path strokeWidth="4" d="M10.2 3.5L21.8 28.5" />
                  <path strokeWidth="1.35" d="M10.2 28.5L21.8 3.5" />
                </g>
              </svg>
            </span>
            <span className="sidebar-brand-text">Nexis</span>
          </Link>
        </div>

        <div className="sidebar-quick-row">
          <button type="button" className="sidebar-quick-create" title="V1 placeholder">
            <span className="sidebar-quick-create-icon" aria-hidden>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v8M8 12h8" strokeLinecap="round" />
              </svg>
            </span>
            Quick Create
          </button>
          <Link href="/inbox" className="sidebar-mail-btn" aria-label="Open mail" title="Leads Inbox">
            <IconInbox />
          </Link>
        </div>

        <nav className="sidebar-nav">
          <Suspense fallback={null}>
            <NexisSidebarNavItems />
          </Suspense>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-promo">
            <div className="sidebar-promo-title">Looking for something more?</div>
            <p className="sidebar-promo-body muted">
              Open an issue or do reach out to me on{" "}
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                className="sidebar-promo-x"
                aria-label="X (Twitter)"
              >
                <IconXLogo />
              </a>
              .
            </p>
          </div>
          <div className="sidebar-user">
            <div className="sidebar-user-avatar" aria-hidden>
              N
            </div>
            <div className="sidebar-user-text">
              <div className="sidebar-user-name">Mani Dev Ai</div>
              <div className="sidebar-user-email muted">hello@manidevai.com</div>
            </div>
            <button type="button" className="sidebar-user-menu" aria-label="Account menu" title="V1 placeholder">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="12" cy="5" r="1.5" />
                <circle cx="12" cy="12" r="1.5" />
                <circle cx="12" cy="19" r="1.5" />
              </svg>
            </button>
          </div>
        </div>
      </aside>

      <div className="shell">
        <header className="topbar">
          <div className="search-wrap">
            <div className="search">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-4-4" />
              </svg>
              <input type="search" placeholder="Search threads (V1)" readOnly aria-label="Global search" />
              <span className="kbd-group" aria-label="Keyboard shortcut Command K">
                <span className="kbd">⌘</span>
                <span className="kbd">K</span>
              </span>
            </div>
          </div>
          <div className="topbar-actions">
            <button className="icon-btn" type="button" aria-label="Create" title="V1 placeholder">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
            <span className="topbar-vr" aria-hidden="true" />
            <button className="upgrade" type="button" title="V1 placeholder">
              Upgrade
            </button>
            <span className="topbar-vr" aria-hidden="true" />
            <div className="topbar-icon-group">
              <button className="icon-btn" type="button" aria-label="Phone" title="V1 placeholder">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 3h4l2 6-3 2a12 12 0 006 6l2-3 6 2v4a2 2 0 01-2 2C9 20 4 15 4 8a2 2 0 012-2z" />
                </svg>
              </button>
              <button className="icon-btn" type="button" aria-label="Help" title="V1 placeholder">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M9 9a3 3 0 116 0c0 2-3 2-3 4M12 17h.01" />
                </svg>
              </button>
              <Link className="icon-btn" href="/settings" aria-label="Settings" title="Settings">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                  />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </Link>
              <button className="icon-btn" type="button" aria-label="Notifications" title="V1 placeholder">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 8a6 6 0 1112 0c0 4 2 4 2 6H4c0-2 2-2 2-6z" />
                  <path d="M10 18a2 2 0 004 0" />
                </svg>
              </button>
            </div>
            <span className="topbar-vr" aria-hidden="true" />
            <button className="user-pill" type="button" title="V1 placeholder">
              <span className="user-avatar">A</span>
              <span>Agent</span>
            </button>
          </div>
        </header>

        <div className="main">
          <Suspense fallback={null}>
            <NexisPreferenceSync />
          </Suspense>
          {children}
        </div>
      </div>
    </div>
  );
}

function IconXLogo() {
  return (
    <svg className="sidebar-promo-x-svg" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path
        fill="currentColor"
        d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
      />
    </svg>
  );
}

function IconCrm() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 6.5h7V12H4V6.5zM13 6.5h7V12h-7V6.5zM4 13.5h7V19H4v-5.5zM13 13.5h7V19h-7v-5.5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconDashboard() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-5v-7H10v7H5a1 1 0 01-1-1v-9.5z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

function IconLead() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="9" r="4" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M6 20v-1a4 4 0 014-4h4a4 4 0 014 4v1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconInbox() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3 7l9 6 9-6" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function IconClipboard() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 4h6l1 2h3a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h3l1-2z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M9 4v2h6V4" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 11h8M8 15h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconPipeline() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 19V5M12 19v-7M18 19V9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconContacts() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 0008zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconPropertyInterest() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-4v-8h-6v8H5a1 1 0 01-1-1v-9.5z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="12" cy="9" r="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function IconShield() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V7l8-4z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

function IconTemplates() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="18" height="10" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="3" y="15" width="8" height="6" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="13" y="15" width="8" height="6" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function IconSettings() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}
