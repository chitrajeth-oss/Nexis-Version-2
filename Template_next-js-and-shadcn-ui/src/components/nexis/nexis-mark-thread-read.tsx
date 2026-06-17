"use client";

import { notifyInboxRefresh } from "@/components/nexis/nexis-inbox-refresh-listener";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export function NexisMarkThreadRead({
  leadId,
  gmailMessageId,
}: {
  leadId: string;
  gmailMessageId: string;
}) {
  const router = useRouter();
  const markedRef = useRef(false);

  useEffect(() => {
    if (markedRef.current) {
      return;
    }
    markedRef.current = true;

    void (async () => {
      try {
        const res = await fetch("/api/nexis/mark-thread-read", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leadId, gmailMessageId }),
        });
        if (!res.ok) {
          return;
        }
        notifyInboxRefresh({ leadId, messageId: gmailMessageId });
        router.refresh();
      } catch {
        // ignore — unread badge may lag until next navigation
      }
    })();
  }, [gmailMessageId, leadId, router]);

  return null;
}
