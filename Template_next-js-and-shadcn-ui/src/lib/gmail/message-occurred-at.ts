const SYNC_WINDOW_MS = 48 * 60 * 60 * 1000;

export function parseRfc2822Date(raw: string | null | undefined): Date | null {
  if (!raw?.trim()) {
    return null;
  }
  const parsed = new Date(raw.trim());
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Headers from Gmail sync are stored with lowercase keys (`date`). */
export function headerSentDateFromRecord(headers: Record<string, string> | null | undefined): Date | null {
  if (!headers) {
    return null;
  }
  const raw = headers.date ?? headers.Date ?? headers.DATE;
  return parseRfc2822Date(raw);
}

export function occurredAtIsoFromGmailMessage(
  msg: { internalDate?: string | null },
  headers: Map<string, string>,
): string {
  if (msg.internalDate != null) {
    const ms = Number(msg.internalDate);
    if (!Number.isNaN(ms) && ms > 0) {
      return new Date(ms).toISOString();
    }
  }

  const fromHeader = parseRfc2822Date(headers.get("date"));
  if (fromHeader) {
    return fromHeader.toISOString();
  }

  return new Date().toISOString();
}

function parseDateFromEmailBody(text: string | null | undefined): Date | null {
  if (!text?.trim()) {
    return null;
  }

  const lines = text.split(/\r?\n/).slice(0, 40);
  for (const line of lines) {
    const onWrote = line.match(/\bOn\s+(.+?)\s+wrote:/i);
    if (!onWrote) {
      continue;
    }
    const normalized = onWrote[1].replace(/\s+at\s+/gi, " ");
    const parsed = new Date(normalized);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  return null;
}

/**
 * Resolve when an email was sent/received for display.
 * Corrects rows where occurred_at was stamped at Gmail sync time instead of the real message date.
 */
export function resolveStoredMessageTimestamp(m: {
  occurred_at?: string | null;
  headers?: Record<string, string> | null;
  created_at?: string | null;
  body_text?: string | null;
  snippet?: string | null;
}): Date | null {
  const fromHeader = headerSentDateFromRecord(m.headers);
  const fromOccurred = parseRfc2822Date(m.occurred_at);
  const fromCreated = parseRfc2822Date(m.created_at);

  if (fromHeader && fromOccurred) {
    const differsFromHeader = Math.abs(fromHeader.getTime() - fromOccurred.getTime()) > 60 * 60 * 1000;
    const nearInsert =
      fromCreated != null &&
      Math.abs(fromOccurred.getTime() - fromCreated.getTime()) < SYNC_WINDOW_MS;

    // Sync often wrote occurred_at = insert time; trust the RFC Date header instead.
    if (differsFromHeader && (nearInsert || fromHeader.getTime() < fromOccurred.getTime())) {
      return fromHeader;
    }
  }

  if (fromOccurred) {
    return fromOccurred;
  }
  if (fromHeader) {
    return fromHeader;
  }
  if (fromCreated) {
    return fromCreated;
  }

  return parseDateFromEmailBody(m.body_text ?? m.snippet);
}
