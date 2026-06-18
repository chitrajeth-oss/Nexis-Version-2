"use client";

import { useCallback, useEffect, useState } from "react";

import { NexisWordmarkLogo } from "@/components/nexis/nexis-brand-logo";
import type { GmailSyncResult } from "@/lib/gmail/gmail-sync";
import { formatGmailSyncSummary } from "@/lib/gmail/gmail-sync-summary";
import {
  formatLastSyncedAt,
  GMAIL_LAST_SYNCED_STORAGE_KEY,
  isNexisDeveloperModeFromUrl,
  readLastGmailSyncedAt,
  writeLastGmailSyncedAt,
} from "@/lib/nexis/nexis-developer-mode";
import {
  isClassicBrandLogo,
  notifyNexisPreferencesChanged,
  writeNexisPreferences,
} from "@/lib/nexis-preferences";
import {
  DEFAULT_REPLY_TEMPLATE,
  readReplyTemplate,
  writeReplyTemplate,
} from "@/lib/nexis/reply-template";

function friendlyConnectError(code: string): string {
  if (code.includes("access_denied")) {
    return "Gmail connection was cancelled. You can try again anytime.";
  }
  if (
    code.includes("fetch failed") ||
    code.includes("profiles upsert") ||
    code.includes("gmail_connections upsert") ||
    code.includes("storage_unavailable")
  ) {
    return "Google sign-in worked, but Nexis could not save your connection. Your database link in .env.local may be wrong or offline — fix Supabase URL/keys, restart the app, then click Reconnect Gmail.";
  }
  if (code.includes("owner_mismatch")) {
    return "Connection session expired. Click Connect Gmail again in the same browser window (don't use a private window mid-flow).";
  }
  if (code.includes("missing_refresh_token")) {
    return "Google did not grant ongoing access. Click Reconnect Gmail and approve all requested permissions.";
  }
  return "We couldn't connect Gmail. Please try again.";
}

export function NexisSettingsForm() {
  const [brandLogo, setBrandLogo] = useState<"classic" | "wordmark">(() =>
    typeof window !== "undefined" && isClassicBrandLogo() ? "classic" : "wordmark",
  );
  const [gmailMock, setGmailMock] = useState(true);
  const [smsMock, setSmsMock] = useState(true);
  const [gmailNotice, setGmailNotice] = useState<string | null>(null);
  const [gmailSyncBusy, setGmailSyncBusy] = useState(false);
  const [gmailSyncDetails, setGmailSyncDetails] = useState<string | null>(null);
  const [gmailStatusLoading, setGmailStatusLoading] = useState(true);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [gmailSendEnabled, setGmailSendEnabled] = useState(false);
  const [gmailGoogleEmail, setGmailGoogleEmail] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [developerMode, setDeveloperMode] = useState(false);
  const [template, setTemplate] = useState(DEFAULT_REPLY_TEMPLATE);

  useEffect(() => {
    setBrandLogo(isClassicBrandLogo() ? "classic" : "wordmark");
    setDeveloperMode(isNexisDeveloperModeFromUrl());
    setLastSyncedAt(readLastGmailSyncedAt());
    setTemplate(readReplyTemplate());
  }, []);

  const onTemplateChange = (value: string) => {
    setTemplate(value);
    writeReplyTemplate(value);
  };

  const loadGmailStatus = useCallback(async () => {
    setGmailStatusLoading(true);
    try {
      const res = await fetch("/api/gmail/status", { credentials: "include" });
      const json = (await res.json()) as {
        connected?: boolean;
        googleEmail?: string | null;
        sendEnabled?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setGmailConnected(false);
        setGmailSendEnabled(false);
        setGmailGoogleEmail(null);
        return false;
      }
      setGmailConnected(Boolean(json.connected));
      setGmailSendEnabled(Boolean(json.sendEnabled));
      setGmailGoogleEmail(json.googleEmail ?? null);
      return Boolean(json.connected);
    } finally {
      setGmailStatusLoading(false);
    }
  }, []);

  const runBackgroundSync = useCallback(async () => {
    setGmailSyncBusy(true);
    try {
      const res = await fetch("/api/gmail/sync", { method: "POST", credentials: "include" });
      const json = (await res.json()) as GmailSyncResult & { ok?: boolean; error?: string };
      if (!res.ok) {
        setGmailNotice(json.error ?? "We couldn't refresh your leads right now. Try reconnecting Gmail.");
        return;
      }
      const syncedAt = new Date();
      setLastSyncedAt(syncedAt);
      writeLastGmailSyncedAt(syncedAt);
      if (developerMode) {
        setGmailSyncDetails(formatGmailSyncSummary(json));
      }
      if (typeof console !== "undefined") {
        console.info("[nexis gmail-sync]\n" + formatGmailSyncSummary(json));
      }
    } catch {
      setGmailNotice("We couldn't refresh your leads right now. Try again in a moment.");
    } finally {
      setGmailSyncBusy(false);
    }
  }, [developerMode]);

  useEffect(() => {
    void loadGmailStatus();
  }, [loadGmailStatus]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get("gmail") === "connected") {
      setGmailNotice("Gmail is connected. Nexis will keep your real estate leads up to date.");
      void loadGmailStatus().then((connected) => {
        if (connected) {
          void runBackgroundSync();
        }
      });
    }
    if (params.get("gmail") === "connected_local") {
      setGmailNotice(
        "Gmail is connected. Syncing your inbox now — real estate leads will appear in Inbox shortly.",
      );
      void loadGmailStatus().then((connected) => {
        if (connected) {
          void runBackgroundSync();
        }
      });
    }
    const err = params.get("gmail_error");
    if (err) {
      setGmailNotice(friendlyConnectError(err));
    }
    if (params.get("gmail") || err) {
      const url = new URL(window.location.href);
      url.searchParams.delete("gmail");
      url.searchParams.delete("gmail_error");
      window.history.replaceState({}, "", url.pathname + url.search);
    }
  }, [loadGmailStatus, runBackgroundSync]);

  useEffect(() => {
    if (gmailStatusLoading || !gmailConnected) {
      return;
    }
    void runBackgroundSync();
    // Refresh leads once when Settings opens with an active connection.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: run when connected flips true
  }, [gmailConnected, gmailStatusLoading]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === GMAIL_LAST_SYNCED_STORAGE_KEY) {
        setLastSyncedAt(readLastGmailSyncedAt());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function applyBrandLogo(next: "classic" | "wordmark") {
    setBrandLogo(next);
    writeNexisPreferences({ brandLogo: next });
    notifyNexisPreferencesChanged();
  }

  const connectLabel = gmailConnected ? "Reconnect Gmail" : "Connect Gmail";
  const connectClass = gmailConnected ? "nexis-btn-outline" : "nexis-btn-primary";

  return (
    <div className="nexis-panel">
      <div className="nexis-page-head">
        <h2>Settings</h2>
        <p className="muted">Logo and templates below. Connect Gmail first to load your leads.</p>
      </div>

      <section id="gmail-connect" className="nexis-settings-group nexis-gmail-connect nexis-gmail-connect--card card">
        <h3>Gmail</h3>
        <p className="muted nexis-gmail-connect__intro">
          Connect your inbox so Nexis can surface real estate leads and send replies you approve first.
        </p>

        <ul className="nexis-gmail-connect__permissions">
          <li>
            <strong>Read Gmail</strong> — find and organize real estate leads
          </li>
          <li>
            <strong>Send Gmail</strong> — send reviewed replies from Nexis
          </li>
          <li>
            <strong>Draft Gmail</strong> — save replies before sending
          </li>
        </ul>

        <p className="nexis-gmail-connect__trust">Nexis never auto-sends. You always review before sending.</p>

        <dl className="nexis-gmail-connect__status">
          <div>
            <dt>Gmail connected</dt>
            <dd>
              {gmailStatusLoading
                ? "Checking…"
                : gmailConnected
                  ? gmailGoogleEmail ?? "Yes"
                  : "Not connected"}
            </dd>
          </div>
          <div>
            <dt>Sending enabled</dt>
            <dd>{gmailStatusLoading ? "Checking…" : gmailSendEnabled ? "Yes" : "No"}</dd>
          </div>
          <div>
            <dt>Last synced at</dt>
            <dd>
              {gmailSyncBusy
                ? "Updating now…"
                : lastSyncedAt
                  ? formatLastSyncedAt(lastSyncedAt)
                  : gmailConnected
                    ? "Not yet"
                    : "—"}
            </dd>
          </div>
        </dl>

        {gmailConnected && !gmailSendEnabled && !gmailStatusLoading ? (
          <p className="nexis-gmail-connect__warn" role="status">
            Reconnect Gmail to enable reply sending.
          </p>
        ) : null}

        {gmailNotice ? (
          <p className="nexis-gmail-connect__notice muted" role="status">
            {gmailNotice}
          </p>
        ) : null}

        <div className="nexis-gmail-connect__actions">
          <a className={connectClass} href="/api/gmail/connect">
            {connectLabel}
          </a>
        </div>

        {developerMode && gmailSyncDetails ? (
          <details className="nexis-sync-details nexis-sync-details--dev">
            <summary>Developer: sync details</summary>
            <pre className="nexis-sync-details__body muted">{gmailSyncDetails}</pre>
          </details>
        ) : null}
      </section>

      <div className="nexis-settings-group">
        <h3>Brand & logo</h3>
        <p className="muted" style={{ marginBottom: 8 }}>
          Sidebar home link — saved in this browser (<code>localStorage</code>). The stylized Nexis wordmark (original mark +
          “Nexis” with orange accent on <strong>x</strong>) is the default; choose Classic for plain “Nexis” text.
        </p>
        <div className="fields">
          <label className="nexis-toggle-row">
            <span>Original mark + Nexis (accent on x) — default</span>
            <input
              className="nexis-check"
              type="radio"
              name="nexis-brand-logo"
              checked={brandLogo === "wordmark"}
              onChange={() => applyBrandLogo("wordmark")}
            />
          </label>
          <label className="nexis-toggle-row">
            <span>Classic — plain “Nexis” (no accent on x)</span>
            <input
              className="nexis-check"
              type="radio"
              name="nexis-brand-logo"
              checked={brandLogo === "classic"}
              onChange={() => applyBrandLogo("classic")}
            />
          </label>
        </div>
        <div className="nexis-settings-brand-preview">
          <div className="nexis-settings-brand-preview-label">Sidebar (horizontal)</div>
          <NexisWordmarkLogo layout="horizontal" />
        </div>
        <div className="nexis-settings-brand-preview">
          <div className="nexis-settings-brand-preview-label">Stacked (headers, splash)</div>
          <NexisWordmarkLogo layout="stacked" />
        </div>
      </div>

      <div className="nexis-settings-group">
        <h3>Channel mocks</h3>
        <p className="muted" style={{ marginBottom: 8 }}>
          Simulated channels for UI demos. Live Gmail is optional — use Gmail below.
        </p>
        <div className="fields">
          <label className="nexis-toggle-row">
            <span>Gmail (mock inbox)</span>
            <input className="nexis-check" type="checkbox" checked={gmailMock} onChange={(e) => setGmailMock(e.target.checked)} />
          </label>
          <label className="nexis-toggle-row">
            <span>SMS (mock)</span>
            <input className="nexis-check" type="checkbox" checked={smsMock} onChange={(e) => setSmsMock(e.target.checked)} />
          </label>
        </div>
      </div>

      <div className="nexis-settings-group">
        <h3>Default reply template</h3>
        <p className="muted" style={{ marginBottom: 8 }}>
          Used as a starting point for AI drafts (manual copy/send only in V1).
        </p>
        <div className="activity-search" style={{ height: "auto", alignItems: "stretch" }}>
          <textarea value={template} onChange={(e) => onTemplateChange(e.target.value)} rows={6} aria-label="Default template" />
        </div>
      </div>
    </div>
  );
}
