export const INBOX_REFRESH_EVENT = "nexis-inbox-refresh";
export const INBOX_THREAD_READ_EVENT = "nexis-inbox-thread-read";
export const INBOX_READ_SESSION_KEY = "nexis-inbox-read-threads";

export type InboxThreadReadDetail = {
  leadId: string;
  messageId: string;
};

export function inboxReadKey(leadId: string, messageId: string): string {
  return `${leadId}:${messageId}`;
}

export function readInboxThreadKeysFromSession(): Set<string> {
  if (typeof window === "undefined") {
    return new Set();
  }
  try {
    const raw = window.sessionStorage.getItem(INBOX_READ_SESSION_KEY);
    if (!raw) {
      return new Set();
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return new Set();
    }
    return new Set(parsed.filter((v): v is string => typeof v === "string"));
  } catch {
    return new Set();
  }
}

export function rememberInboxThreadRead(detail: InboxThreadReadDetail): void {
  if (typeof window === "undefined") {
    return;
  }
  const keys = readInboxThreadKeysFromSession();
  keys.add(inboxReadKey(detail.leadId, detail.messageId));
  window.sessionStorage.setItem(INBOX_READ_SESSION_KEY, JSON.stringify([...keys]));
}

export function isInboxThreadReadInSession(
  thread: { leadId: string; messageId: string; emailUnread: boolean },
  readKeys: Set<string>,
): boolean {
  if (!thread.emailUnread) {
    return true;
  }
  return readKeys.has(inboxReadKey(thread.leadId, thread.messageId));
}

export function countUnreadInboxThreads(
  threads: { leadId: string; messageId: string; emailUnread: boolean }[],
  readKeys: Set<string>,
): number {
  return threads.filter((t) => t.emailUnread && !readKeys.has(inboxReadKey(t.leadId, t.messageId))).length;
}
