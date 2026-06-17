"use client";

import type { InboxThreadReadDetail } from "@/lib/nexis/inbox-read-state";
import {
  INBOX_REFRESH_EVENT,
  INBOX_THREAD_READ_EVENT,
  rememberInboxThreadRead,
} from "@/lib/nexis/inbox-read-state";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function NexisInboxRefreshListener() {
  const router = useRouter();

  useEffect(() => {
    const onRefresh = () => {
      router.refresh();
    };

    const onThreadRead = (event: Event) => {
      const detail = (event as CustomEvent<InboxThreadReadDetail>).detail;
      if (detail?.leadId && detail?.messageId) {
        rememberInboxThreadRead(detail);
      }
      router.refresh();
    };

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        router.refresh();
      }
    };

    window.addEventListener(INBOX_REFRESH_EVENT, onRefresh);
    window.addEventListener(INBOX_THREAD_READ_EVENT, onThreadRead);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener(INBOX_REFRESH_EVENT, onRefresh);
      window.removeEventListener(INBOX_THREAD_READ_EVENT, onThreadRead);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [router]);

  return null;
}

export function notifyInboxRefresh(detail?: InboxThreadReadDetail): void {
  if (typeof window === "undefined") {
    return;
  }
  if (detail) {
    rememberInboxThreadRead(detail);
    window.dispatchEvent(new CustomEvent(INBOX_THREAD_READ_EVENT, { detail }));
  }
  window.dispatchEvent(new CustomEvent(INBOX_REFRESH_EVENT));
}
