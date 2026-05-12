"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type NavItem = {
  href: string;
  label: string;
  icon: ReactNode;
  match: (pathname: string) => boolean;
};

const nav: NavItem[] = [
  { href: "/today", label: "Today", icon: <IconToday />, match: (p) => p === "/today" },
  { href: "/inbox", label: "Inbox", icon: <IconInbox />, match: (p) => p === "/inbox" },
  { href: "/lead", label: "Lead detail", icon: <IconLead />, match: (p) => p.startsWith("/lead") },
  { href: "/comps", label: "Comps", icon: <IconComps />, match: (p) => p === "/comps" },
  { href: "/settings", label: "Settings", icon: <IconSettings />, match: (p) => p === "/settings" },
];

export function NexisChrome({ children, fontClassName }: { children: ReactNode; fontClassName: string }) {
  const pathname = usePathname();

  return (
    <div className={`nexis-app ${fontClassName}`}>
      <aside className="sidebar" aria-label="Main navigation">
        <div className="sidebar-brand-row">
          <Link href="/today" className="sidebar-brand" title="Nexis" aria-label="Nexis home">
            <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <g stroke="currentColor" strokeLinecap="butt" strokeLinejoin="miter">
                <path strokeWidth="4.1" d="M8 3.5V28.5" />
                <path strokeWidth="4.1" d="M24 3.5V28.5" />
                <path strokeWidth="4" d="M10.2 3.5L21.8 28.5" />
                <path strokeWidth="1.35" d="M10.2 28.5L21.8 3.5" />
              </g>
            </svg>
          </Link>
        </div>
        <nav className="sidebar-nav">
          {nav.map((item) => {
            const active = item.match(pathname);
            const className = `nav-row${active ? " active" : ""}`;
            return (
              <Link key={item.href} href={item.href} className={className}>
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-foot">
          <button className="sidebar-collapse" type="button" aria-label="Collapse navigation" disabled title="V1 placeholder">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </button>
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

        <div className="main">{children}</div>
      </div>
    </div>
  );
}

function IconToday() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="4" width="6" height="6" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="14" y="4" width="6" height="6" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="4" y="14" width="6" height="6" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="14" y="14" width="6" height="6" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" />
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

function IconLead() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6 20v-1a4 4 0 014-4h4a4 4 0 014 4v1" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function IconComps() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 19V5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4 14h4l3-5 4 8 3-3h6" fill="none" stroke="currentColor" strokeWidth="1.5" />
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
