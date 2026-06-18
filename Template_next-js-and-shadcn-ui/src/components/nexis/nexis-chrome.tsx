"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { Fragment, Suspense, useEffect, useState } from "react";

import { NexisClassicMark, NexisWordmarkLogo } from "@/components/nexis/nexis-brand-logo";
import { NexisLeadSearch } from "@/components/nexis/nexis-lead-search";
import { NexisPreferenceSync } from "@/components/nexis/nexis-preference-sync";
import { NexisSidebarSyncInbox } from "@/components/nexis/nexis-sidebar-sync-inbox";
import { NexisTopbarIconGroup } from "@/components/nexis/nexis-topbar-icon-group";
import {
  isClassicBrandLogo,
  NEXIS_PREFS_CHANGED_EVENT,
} from "@/lib/nexis-preferences";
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
  match: (pathname: string, searchParams: URLSearchParams) => boolean;
  chevron?: boolean;
  subitems?: NavSubItem[];
};

function isLeadEmailFromContacts(searchParams: URLSearchParams): boolean {
  return searchParams.get("from") === "contacts";
}

function getLeadIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/leads\/([^/]+)/);
  return match?.[1] ?? null;
}

function isLeadInboxPage(pathname: string, searchParams: URLSearchParams): boolean {
  return pathname.startsWith("/leads/") && isLeadEmailFromContacts(searchParams);
}

function leadInboxNavHref(pathname: string): string {
  const leadId = getLeadIdFromPath(pathname);
  if (!leadId) {
    return "/contacts";
  }
  return `/leads/${encodeURIComponent(leadId)}?from=contacts`;
}

const nav: NavItem[] = [
  {
    href: "/inbox",
    label: "Dashboard",
    icon: <IconInbox />,
    match: (p, sp) =>
      (p === "/inbox" || p === "/today" || p.startsWith("/leads/")) &&
      !isLeadEmailFromContacts(sp) &&
      p !== "/follow-up",
  },
  {
    href: "/follow-up",
    label: "Follow-Ups",
    icon: <IconFollowUp />,
    match: (p) => p === "/follow-up" || p.startsWith("/follow-up/"),
  },
  {
    href: "/contacts",
    label: "Leads",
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
  const showLeadInbox = isLeadInboxPage(pathname, searchParams);
  const leadInboxHref = leadInboxNavHref(pathname);

  return (
    <>
      {nav.map((item) => {
        const active = item.match(pathname, searchParams);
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
            {item.href === "/contacts" && showLeadInbox ? (
              <Link href={leadInboxHref} className="nav-row active" aria-current="page">
                <span className="nav-row-inner">
                  <IconInbox />
                  <span className="nav-row-label">Lead Inbox</span>
                </span>
              </Link>
            ) : null}
            {item.subitems && item.match(pathname, searchParams)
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

function IconHelpMgmt() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9 9a3 3 0 116 0c0 2-3 2-3 4M12 17h.01" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconGearMgmt() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.063-.374-.313-.686-.645-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconMembersMgmt() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="9" cy="7" r="4" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconUpgradeMgmt() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M14 2v6h6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="17" cy="7" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function SidebarBrand() {
  /** N+X wordmark is the default unless the user explicitly chose “Classic” in Settings. */
  const [brandLogo, setBrandLogo] = useState<"classic" | "wordmark">(() =>
    typeof window !== "undefined" && isClassicBrandLogo() ? "classic" : "wordmark",
  );

  useEffect(() => {
    const sync = () => {
      setBrandLogo(isClassicBrandLogo() ? "classic" : "wordmark");
    };
    sync();
    window.addEventListener(NEXIS_PREFS_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(NEXIS_PREFS_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (brandLogo === "wordmark") {
    return (
      <div className="sidebar-brand-row">
        <Link
          href="/inbox"
          className="sidebar-brand-link sidebar-brand-link--wordmark"
          title="Nexis home"
          aria-label="Nexis home"
        >
          <NexisWordmarkLogo layout="horizontal" />
        </Link>
      </div>
    );
  }

  return (
    <div className="sidebar-brand-row">
      <Link href="/inbox" className="sidebar-brand-link" title="Nexis home" aria-label="Nexis home">
        <NexisClassicMark />
        <span className="sidebar-brand-text">Nexis</span>
      </Link>
    </div>
  );
}

function SidebarManagement() {
  const pathname = usePathname();
  const rows: { href: string; label: string; icon: ReactNode; active: boolean }[] = [
    { href: "/settings", label: "Settings", icon: <IconGearMgmt />, active: pathname === "/settings" },
    { href: "/faq", label: "FAQ", icon: <IconHelpMgmt />, active: pathname === "/faq" },
    { href: "/members", label: "Members", icon: <IconMembersMgmt />, active: pathname.startsWith("/members") },
    { href: "/upgrade", label: "Upgrade", icon: <IconUpgradeMgmt />, active: pathname.startsWith("/upgrade") },
  ];

  return (
    <div className="sidebar-mgmt" aria-label="Management">
      <div className="sidebar-mgmt-title">Management</div>
      {rows.map((row) => (
        <Link key={row.href} href={row.href} className={`nav-row${row.active ? " active" : ""}`}>
          <span className="nav-row-inner">
            {row.icon}
            <span className="nav-row-label">{row.label}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

function TopbarBrandAffordance() {
  const [sidebarClassic, setSidebarClassic] = useState(() =>
    typeof window !== "undefined" ? isClassicBrandLogo() : false,
  );

  useEffect(() => {
    const sync = () => setSidebarClassic(isClassicBrandLogo());
    sync();
    window.addEventListener(NEXIS_PREFS_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(NEXIS_PREFS_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (!sidebarClassic) return null;

  return (
    <Link href="/inbox" className="topbar-brand" title="Nexis home" aria-label="Nexis home">
      <NexisWordmarkLogo layout="horizontal" />
    </Link>
  );
}

export function NexisChrome({
  children,
  fontClassName,
  ownerWelcomeName = "Agent",
  ownerUserName = "Agent",
  ownerEmail = null,
}: {
  children: ReactNode;
  fontClassName: string;
  ownerWelcomeName?: string;
  ownerUserName?: string;
  ownerEmail?: string | null;
}) {
  return (
    <div className={`nexis-app ${fontClassName}`}>
      <aside className="sidebar" aria-label="Main navigation">
        <SidebarBrand />

        <div className="sidebar-quick-row">
          <NexisSidebarSyncInbox />
          <Link href="/inbox" className="sidebar-mail-btn" aria-label="Open mail" title="Leads Inbox">
            <IconInbox />
          </Link>
        </div>

        <nav className="sidebar-nav">
          <Suspense fallback={null}>
            <NexisSidebarNavItems />
          </Suspense>
          <SidebarManagement />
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
              {ownerWelcomeName.charAt(0).toUpperCase()}
            </div>
            <div className="sidebar-user-text">
              <div className="sidebar-user-name">{ownerUserName}</div>
              <div className="sidebar-user-email muted">{ownerEmail ?? "Connect Gmail in Settings"}</div>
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
          <TopbarBrandAffordance />
          <NexisLeadSearch />
          <div className="topbar-actions">
            <button className="upgrade" type="button" title="V1 placeholder">
              Upgrade
            </button>
            <span className="topbar-vr" aria-hidden="true" />
            <NexisTopbarIconGroup />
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

function IconDashboard() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-5v-7H10v7H5a1 1 0 01-1-1v-9.5z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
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

function IconFollowUp() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 7v5l3 2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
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
