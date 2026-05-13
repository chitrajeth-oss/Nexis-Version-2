/**
 * Browser-persisted Nexis UI choices (Today / Inbox options).
 * Read/write only from client components.
 */

export const NEXIS_PREFS_STORAGE_KEY = "nexis-v1-preferences";

export type NexisPreferences = {
  todayView?: "hub" | "queue";
  todayCardsPlain?: boolean;
  inboxCardsPlain?: boolean;
  /** Saved channel filter for Inbox: all | email | text | whatsapp */
  inboxChannel?: string;
  /** Saved inbox chip: all | waiting | hot | followup */
  inboxChip?: string;
  /** Comps / CMA page: classic (A), tinted multi-tone (B), or nav-harmonized blue (C). */
  cmaShell?: "classic" | "premium" | "blue";
  /** Sidebar brand: legacy mark or N+X wordmark (localStorage). */
  brandLogo?: "classic" | "wordmark";
};

export function readNexisPreferences(): NexisPreferences {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(NEXIS_PREFS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as NexisPreferences;
  } catch {
    return {};
  }
}

/** True only when the user explicitly chose the legacy sidebar mark in Settings. */
export function isClassicBrandLogo(): boolean {
  return readNexisPreferences().brandLogo === "classic";
}

export function writeNexisPreferences(patch: Partial<NexisPreferences>): void {
  if (typeof window === "undefined") return;
  try {
    const prev = readNexisPreferences();
    const next = { ...prev, ...patch };
    window.localStorage.setItem(NEXIS_PREFS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore quota / private mode */
  }
}

export const NEXIS_PREFS_CHANGED_EVENT = "nexis-preferences-changed";

export function notifyNexisPreferencesChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(NEXIS_PREFS_CHANGED_EVENT));
}
