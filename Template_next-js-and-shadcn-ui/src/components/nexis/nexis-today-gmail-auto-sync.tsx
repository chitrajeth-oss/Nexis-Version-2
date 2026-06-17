"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import type { GmailSyncResult } from "@/lib/gmail/gmail-sync";
import { formatGmailSyncBannerLine, formatGmailSyncSummary } from "@/lib/gmail/gmail-sync-summary";
import {
  isNexisDeveloperModeFromUrl,
  writeLastGmailSyncedAt,
} from "@/lib/nexis/nexis-developer-mode";

const POLL_MS = 60_000;

type GmailSyncJson = GmailSyncResult & {
  ok?: boolean;
  error?: string;
};

type GmailStatusJson = {
  connected?: boolean;
  googleEmail?: string | null;
  error?: string;
};

/** Background Gmail sync on /today; connect prompt when not linked. */
export function NexisTodayGmailAutoSync() {
  const router = useRouter();
  const [developerMode, setDeveloperMode] = useState(false);
  const [gmailConnected, setGmailConnected] = useState<boolean | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [bannerLine, setBannerLine] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const syncInFlight = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    setDeveloperMode(isNexisDeveloperModeFromUrl());
  }, []);

  const checkStatus = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch("/api/gmail/status", { credentials: "include" });
      const json = (await res.json()) as GmailStatusJson;
      if (!res.ok) {
        setGmailConnected(false);
        return false;
      }
      const connected = Boolean(json.connected);
      setGmailConnected(connected);
      return connected;
    } catch {
      setGmailConnected(false);
      return false;
    }
  }, []);

  const runSync = useCallback(async () => {
    if (syncInFlight.current) {
      return;
    }
    syncInFlight.current = true;
    if (developerMode) {
      setSyncing(true);
    }
    setError(null);

    try {
      const res = await fetch("/api/gmail/sync", { method: "POST", credentials: "include" });
      const json = (await res.json()) as GmailSyncJson;

      if (!res.ok) {
        if (developerMode) {
          setError(json.error ?? `Sync failed (${res.status})`);
        }
        return;
      }

      const syncedAt = new Date();
      writeLastGmailSyncedAt(syncedAt);
      if (developerMode) {
        setBannerLine(formatGmailSyncBannerLine(json, syncedAt));
      }
      if (typeof console !== "undefined") {
        console.info("[nexis gmail-sync]\n" + formatGmailSyncSummary(json));
      }
      router.refresh();
    } catch (e) {
      if (developerMode) {
        setError(e instanceof Error ? e.message : "Sync request failed.");
      }
    } finally {
      if (mounted.current && developerMode) {
        setSyncing(false);
      }
      syncInFlight.current = false;
    }
  }, [developerMode, router]);

  useEffect(() => {
    mounted.current = true;

    async function syncIfConnected() {
      const connected = await checkStatus();
      if (!connected || !mounted.current) {
        return;
      }
      await runSync();
    }

    void syncIfConnected();

    const intervalId = window.setInterval(() => {
      void syncIfConnected();
    }, POLL_MS);

    return () => {
      mounted.current = false;
      window.clearInterval(intervalId);
    };
  }, [checkStatus, runSync]);

  if (gmailConnected === null) {
    return null;
  }

  if (gmailConnected === false) {
    return (
      <section className="nexis-gmail-connect-prompt card" aria-label="Connect Gmail">
        <p className="nexis-gmail-connect-prompt__text">
          Connect Gmail to find real estate leads in your inbox. Nexis never auto-sends replies.
        </p>
        <div className="nexis-gmail-connect-prompt__actions">
          <a className="nexis-btn-primary" href="/api/gmail/connect">
            Connect Gmail
          </a>
          <Link href="/settings#gmail-connect" className="link-teal">
            Settings
          </Link>
        </div>
      </section>
    );
  }

  if (!developerMode) {
    return null;
  }

  if (syncing) {
    return (
      <p className="nexis-gmail-sync-banner" role="status" aria-live="polite">
        Syncing Gmail…
      </p>
    );
  }

  if (error) {
    return (
      <p className="nexis-gmail-sync-banner nexis-gmail-sync-banner--error" role="status" aria-live="polite">
        Sync failed: {error}
      </p>
    );
  }

  if (!bannerLine) {
    return null;
  }

  return (
    <p className="nexis-gmail-sync-banner muted" role="status" aria-live="polite">
      {bannerLine}
    </p>
  );
}
