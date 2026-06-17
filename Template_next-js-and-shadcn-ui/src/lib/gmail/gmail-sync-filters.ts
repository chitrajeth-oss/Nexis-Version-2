import { isIgnoredSenderOrDomain } from "@/lib/gmail/ignored-senders";
import type { GmailMessageFull, GmailPayload } from "@/lib/gmail/google-api";

function decodeBase64Url(data: string): string {
  const pad = data.length % 4 === 0 ? "" : "=".repeat(4 - (data.length % 4));
  const b64 = data.replace(/-/g, "+").replace(/_/g, "/") + pad;
  return Buffer.from(b64, "base64").toString("utf8");
}

function extractPlainTextBody(payload?: GmailPayload): string {
  if (!payload) {
    return "";
  }
  if (payload.mimeType === "text/plain" && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  if (payload.parts) {
    for (const p of payload.parts) {
      const inner = extractPlainTextBody(p);
      if (inner) {
        return inner;
      }
    }
  }
  return "";
}

function headerMap(msg: GmailMessageFull): Map<string, string> {
  const m = new Map<string, string>();
  for (const h of msg.payload?.headers ?? []) {
    if (h.name && h.value) {
      m.set(h.name.toLowerCase(), h.value);
    }
  }
  return m;
}

/** Nexis-accepted real-estate inquiry phrases (subject + body + snippet). */
const ACCEPTED_REAL_ESTATE_KEYWORDS: { label: string; test: (text: string) => boolean }[] = [
  { label: "real estate query", test: (t) => t.includes("real estate query") },
  { label: "property query", test: (t) => t.includes("property query") },
  { label: "property inquiry", test: (t) => t.includes("property inquiry") },
  { label: "found the following property", test: (t) => t.includes("found the following property") },
  { label: "real estate", test: (t) => /\breal estate\b/.test(t) },
  { label: "property", test: (t) => /\bproperty\b/.test(t) },
  { label: "interested in condo", test: (t) => t.includes("interested in condo") },
  { label: "interested in house", test: (t) => t.includes("interested in house") },
  { label: "interested in property", test: (t) => t.includes("interested in property") },
  { label: "viewing", test: (t) => /\bviewing\b/.test(t) },
  { label: "showing", test: (t) => /\bshowing\b/.test(t) },
  { label: "schedule a viewing", test: (t) => t.includes("schedule a viewing") },
  { label: "book a showing", test: (t) => t.includes("book a showing") },
  { label: "open house", test: (t) => t.includes("open house") },
  { label: "property details", test: (t) => t.includes("property details") },
  { label: "listing", test: (t) => /\blisting\b/.test(t) },
  { label: "MLS", test: (t) => /\bmls\b/i.test(t) },
  { label: "buyer", test: (t) => /\bbuyer\b/.test(t) },
  { label: "seller", test: (t) => /\bseller\b/.test(t) },
  { label: "rental", test: (t) => /\brental\b/.test(t) },
  { label: "rent", test: (t) => /\brent\b/.test(t) },
  { label: "lease", test: (t) => /\blease\b/.test(t) },
  { label: "mortgage", test: (t) => /\bmortgage\b/.test(t) },
  { label: "pre-approval", test: (t) => t.includes("pre-approval") || t.includes("preapproval") },
  { label: "offer", test: (t) => /\boffer\b/.test(t) },
  { label: "closing", test: (t) => /\bclosing\b/.test(t) },
  { label: "condo fees", test: (t) => t.includes("condo fees") },
  { label: "oak street condo", test: (t) => t.includes("oak street") && t.includes("condo") },
  { label: "condo", test: (t) => /\bcondo\b/.test(t) && /\b(street|st|ave|road|dr|ln|blvd|unit|#)\b/.test(t) },
];

/** @deprecated Use {@link isIgnoredSenderOrDomain} from `@/lib/gmail/ignored-senders`. */
export function isIgnoredSender(senderEmail: string, senderDisplayName?: string | null): boolean {
  return isIgnoredSenderOrDomain(senderEmail, senderDisplayName);
}

export { isIgnoredSenderOrDomain, NEXIS_IGNORED_SENDER_ENTRIES } from "@/lib/gmail/ignored-senders";

export type NexisLeadFilterMessage = {
  subject: string;
  body: string;
  snippet?: string;
};

function filterCorpus(message: NexisLeadFilterMessage): string {
  return [message.subject, message.snippet ?? "", message.body].join("\n").toLowerCase();
}

/**
 * Returns matched keyword labels when the message looks like a real-estate inquiry; otherwise null.
 */
export function getRealEstateLeadMatchReason(message: NexisLeadFilterMessage): string | null {
  const corpus = filterCorpus(message);
  const matched = ACCEPTED_REAL_ESTATE_KEYWORDS.filter((k) => k.test(corpus)).map((k) => k.label);
  if (matched.length === 0) {
    return null;
  }
  return `keywords: ${matched.join(", ")}`;
}

/**
 * True only when the email clearly matches Nexis accepted real-estate inquiry keywords.
 */
export function isRealEstateLeadEmail(message: NexisLeadFilterMessage): boolean {
  return getRealEstateLeadMatchReason(message) !== null;
}

export function buildThreadCorpus(messages: GmailMessageFull[]): string {
  const parts: string[] = [];
  for (const m of messages) {
    const h = headerMap(m);
    parts.push(h.get("subject") ?? "");
    parts.push(m.snippet ?? "");
    parts.push(extractPlainTextBody(m.payload).slice(0, 2000));
  }
  return parts.join("\n");
}

/** `leads.source` for accepted Gmail real-estate threads (current). */
export const GMAIL_LEAD_SOURCE = "gmail" as const;

/** `leads.lead_source_type` for accepted Gmail threads (current). */
export const GMAIL_LEAD_SOURCE_TYPE = "gmail" as const;

/** @deprecated Legacy value — still eligible on dashboard. */
export const QUALIFIED_GMAIL_LEAD_SOURCE = "gmail_real_estate" as const;

/** @deprecated Legacy value — still eligible on dashboard. */
export const GMAIL_FILTERED_LEAD_SOURCE_TYPE = "gmail_filtered" as const;

export function isGmailSyncedLeadSource(source: string | null, sourceType: string | null): boolean {
  const s = source ?? "";
  const t = sourceType ?? "";
  return (
    s === GMAIL_LEAD_SOURCE ||
    t === GMAIL_LEAD_SOURCE_TYPE ||
    s === QUALIFIED_GMAIL_LEAD_SOURCE ||
    t === GMAIL_FILTERED_LEAD_SOURCE_TYPE
  );
}

export const MANUAL_LEAD_SOURCE_TYPE = "manual" as const;
export const IMPORT_LEAD_SOURCE_TYPE = "import" as const;

/**
 * Thread qualifies for sync only if sender is allowed and RE keywords match.
 */
export function shouldSyncThreadForNexis(params: {
  primarySenderEmail: string;
  primarySenderDisplayName?: string | null;
  firstSubject: string;
  threadSnippet: string;
  corpus: string;
}): { accept: boolean; leadQualityReason: string | null; rejectReason: string | null } {
  if (isIgnoredSenderOrDomain(params.primarySenderEmail, params.primarySenderDisplayName)) {
    return {
      accept: false,
      leadQualityReason: null,
      rejectReason: `ignored sender/domain: ${params.primarySenderEmail}`,
    };
  }
  const reason = getRealEstateLeadMatchReason({
    subject: params.firstSubject,
    snippet: params.threadSnippet,
    body: params.corpus,
  });
  if (!reason) {
    return {
      accept: false,
      leadQualityReason: null,
      rejectReason: "no real-estate keywords in subject/body/snippet",
    };
  }
  return { accept: true, leadQualityReason: reason, rejectReason: null };
}

export type DashboardLeadRow = {
  source: string | null;
  lead_source_type: string | null;
  lead_quality_reason: string | null;
  email: string;
  name: string | null;
};

/** Legacy permissive sync — never show on dashboard. */
const HIDDEN_LEAD_SOURCES = new Set(["gmail_sync", "gmail_sync_archived"]);

/** Today / Inbox / Pipeline / Follow-up — manual/import or qualified Gmail only. */
export function isLeadEligibleForDashboard(row: DashboardLeadRow): boolean {
  if (isIgnoredSenderOrDomain(row.email, row.name)) {
    return false;
  }

  const sourceType = row.lead_source_type ?? "";
  const source = row.source ?? "";

  if (HIDDEN_LEAD_SOURCES.has(source)) {
    return false;
  }

  if (sourceType === MANUAL_LEAD_SOURCE_TYPE || source === "manual") {
    return true;
  }
  if (sourceType === IMPORT_LEAD_SOURCE_TYPE || source === "import") {
    return true;
  }

  if (isGmailSyncedLeadSource(source, sourceType)) {
    return true;
  }

  return false;
}
