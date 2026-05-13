"use client";

import { useEffect, useLayoutEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { readNexisPreferences, writeNexisPreferences } from "@/lib/nexis-preferences";

function mergeTodayUrl(sp: URLSearchParams, prefs: ReturnType<typeof readNexisPreferences>) {
  const p = new URLSearchParams(sp.toString());
  let changed = false;
  if (!p.has("view") && prefs.todayView === "hub") {
    p.set("view", "hub");
    changed = true;
  }
  if (!p.has("cards") && prefs.todayCardsPlain) {
    p.set("cards", "plain");
    changed = true;
  }
  return { p, changed };
}

function mergeInboxUrl(sp: URLSearchParams, prefs: ReturnType<typeof readNexisPreferences>) {
  const p = new URLSearchParams(sp.toString());
  let changed = false;
  if (!p.has("cards") && prefs.inboxCardsPlain) {
    p.set("cards", "plain");
    changed = true;
  }
  const ch = prefs.inboxChannel;
  if (!p.has("channel") && ch && ch !== "all") {
    p.set("channel", ch);
    changed = true;
  }
  const chip = prefs.inboxChip;
  if (!p.has("inbox") && chip && chip !== "all") {
    p.set("inbox", chip);
    changed = true;
  }
  return { p, changed };
}

function mergeCompsUrl(sp: URLSearchParams, prefs: ReturnType<typeof readNexisPreferences>) {
  const p = new URLSearchParams(sp.toString());
  let changed = false;
  if (!p.has("shell")) {
    if (prefs.cmaShell === "classic") {
      p.set("shell", "classic");
      changed = true;
    } else if (prefs.cmaShell === "blue") {
      p.set("shell", "blue");
      changed = true;
    }
  }
  return { p, changed };
}

/**
 * Restores saved query defaults on /today, /inbox, and /comps, and writes the current URL back to localStorage.
 */
export function NexisPreferenceSync() {
  const pathname = usePathname();
  const router = useRouter();
  const sp = useSearchParams();

  useLayoutEffect(() => {
    const prefs = readNexisPreferences();
    if (pathname === "/today") {
      const { p, changed } = mergeTodayUrl(sp, prefs);
      if (changed) {
        const q = p.toString();
        router.replace(q ? `/today?${q}` : "/today");
      }
      return;
    }
    if (pathname === "/inbox") {
      const { p, changed } = mergeInboxUrl(sp, prefs);
      if (changed) {
        const q = p.toString();
        router.replace(q ? `/inbox?${q}` : "/inbox");
      }
      return;
    }
    if (pathname.startsWith("/comps")) {
      const { p, changed } = mergeCompsUrl(sp, prefs);
      if (changed) {
        const q = p.toString();
        router.replace(q ? `/comps?${q}` : "/comps");
      }
    }
  }, [pathname, router, sp]);

  useEffect(() => {
    if (pathname === "/today") {
      writeNexisPreferences({
        todayView: sp.get("view") === "hub" ? "hub" : "queue",
        todayCardsPlain: sp.get("cards") === "plain",
      });
      return;
    }
    if (pathname === "/inbox") {
      writeNexisPreferences({
        inboxCardsPlain: sp.get("cards") === "plain",
        inboxChannel: sp.get("channel") ?? "all",
        inboxChip: sp.get("inbox") ?? "all",
      });
      return;
    }
    if (pathname.startsWith("/comps")) {
      writeNexisPreferences({
        cmaShell:
          sp.get("shell") === "classic" ? "classic" : sp.get("shell") === "blue" ? "blue" : "premium",
      });
    }
  }, [pathname, sp]);

  return null;
}
