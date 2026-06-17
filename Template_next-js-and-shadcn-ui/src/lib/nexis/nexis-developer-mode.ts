/** True when `?debug=1` is in the URL (client-only). */
export function isNexisDeveloperModeFromUrl(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return new URLSearchParams(window.location.search).get("debug") === "1";
}

export const GMAIL_LAST_SYNCED_STORAGE_KEY = "nexis-gmail-last-synced-at";

export function readLastGmailSyncedAt(): Date | null {
  if (typeof window === "undefined") {
    return null;
  }
  const raw = window.localStorage.getItem(GMAIL_LAST_SYNCED_STORAGE_KEY);
  if (!raw) {
    return null;
  }
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function writeLastGmailSyncedAt(d: Date): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(GMAIL_LAST_SYNCED_STORAGE_KEY, d.toISOString());
}

export function formatLastSyncedAt(d: Date): string {
  return d.toLocaleString("en-US", { dateStyle: "short", timeStyle: "short" });
}
