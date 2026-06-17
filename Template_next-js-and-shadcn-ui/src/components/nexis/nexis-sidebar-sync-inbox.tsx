"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { notifyInboxRefresh } from "@/components/nexis/nexis-inbox-refresh-listener";
import type { GmailSyncResult } from "@/lib/gmail/gmail-sync";
import { formatGmailSyncBannerLine, formatGmailSyncSummary } from "@/lib/gmail/gmail-sync-summary";
import { writeLastGmailSyncedAt } from "@/lib/nexis/nexis-developer-mode";

type GmailSyncJson = GmailSyncResult & {
  ok?: boolean;
  error?: string;
};

type SyncLabel = "idle" | "syncing" | "done" | "error";

export function NexisSidebarSyncInbox() {
  const router = useRouter();
  const [label, setLabel] = useState<SyncLabel>("idle");
  const [statusLine, setStatusLine] = useState<string | null>(null);
  const syncInFlight = useRef(false);
  const resetTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimer.current !== null) {
        window.clearTimeout(resetTimer.current);
      }
    };
  }, []);

  const runSync = useCallback(async () => {
    if (syncInFlight.current) {
      return;
    }
    syncInFlight.current = true;
    setLabel("syncing");
    setStatusLine(null);

    try {
      const res = await fetch("/api/gmail/sync", { method: "POST", credentials: "include" });
      const json = (await res.json()) as GmailSyncJson;

      if (!res.ok) {
        const message = json.error ?? "Couldn't sync Gmail right now.";
        if (res.status === 401 || res.status === 400) {
          router.push("/settings#gmail-connect");
          return;
        }
        setLabel("error");
        setStatusLine(message);
        resetTimer.current = window.setTimeout(() => {
          setLabel("idle");
          setStatusLine(null);
        }, 4000);
        return;
      }

      const syncedAt = new Date();
      writeLastGmailSyncedAt(syncedAt);
      if (typeof console !== "undefined") {
        console.info("[nexis gmail-sync]\n" + formatGmailSyncSummary(json));
      }
      notifyInboxRefresh();
      router.refresh();
      setLabel("done");
      setStatusLine(formatGmailSyncBannerLine(json, syncedAt));
      resetTimer.current = window.setTimeout(() => {
        setLabel("idle");
        setStatusLine(null);
      }, 5000);
    } catch {
      setLabel("error");
      setStatusLine("Couldn't sync Gmail right now. Try again in a moment.");
      resetTimer.current = window.setTimeout(() => {
        setLabel("idle");
        setStatusLine(null);
      }, 4000);
    } finally {
      syncInFlight.current = false;
    }
  }, [router]);

  const buttonText =
    label === "syncing" ? "Syncing…" : label === "done" ? "Synced" : label === "error" ? "Sync failed" : "Sync Inbox";

  return (
    <div className="sidebar-sync-inbox-wrap">
      <button
        type="button"
        className={`sidebar-sync-inbox${label === "syncing" ? " sidebar-sync-inbox--syncing" : ""}`}
        title={statusLine ?? (label === "syncing" ? "Syncing inbox from Gmail…" : "Sync inbox from Gmail")}
        aria-label={label === "syncing" ? "Syncing inbox from Gmail" : "Sync inbox from Gmail"}
        aria-busy={label === "syncing"}
        disabled={label === "syncing"}
        onClick={() => void runSync()}
      >
        <span className="sidebar-sync-inbox-icon" aria-hidden>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 4v6h6M20 20v-6h-6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M20 9a8 8 0 00-14.5-2M4 15a8 8 0 0014.5 2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        {buttonText}
      </button>
      {statusLine ? (
        <p
          className={`sidebar-sync-inbox-status${label === "error" ? " sidebar-sync-inbox-status--error" : ""}`}
          role="status"
          aria-live="polite"
        >
          {statusLine}
        </p>
      ) : null}
    </div>
  );
}
