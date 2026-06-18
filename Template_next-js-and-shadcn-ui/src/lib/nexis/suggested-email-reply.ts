import type { Lead, Message } from "@/data/leads";
import { replySubjectFromOriginal } from "@/lib/gmail/gmail-reply-mime";
import { buildContextualEmailDraft } from "@/lib/nexis/ai-email-draft";
import { parseEmailContent, primaryInboxEmailMessage } from "@/lib/nexis/email-message-view";

/** Reply subject for the email being answered (message subject wins over stored thread subject). */
export function suggestedReplySubject(
  replyTo?: Message | null,
  gmailSubject?: string | null,
): string {
  if (replyTo) {
    const { subject } = parseEmailContent(replyTo);
    return replySubjectFromOriginal(subject);
  }
  return replySubjectFromOriginal(gmailSubject);
}

/** Fast client-side fallback while the AI draft loads. */
export function buildSuggestedEmailReply(lead: Lead, replyTo?: Message | null): string {
  const target = replyTo ?? primaryInboxEmailMessage(lead);
  if (!target) {
    const first = lead.name.trim().split(/\s+/)[0] || "there";
    return `Hi ${first},\n\nThanks for reaching out. I'll review your message and get back to you shortly.\n\nBest,\nAgent`;
  }

  const { subject, body } = parseEmailContent(target);
  return buildContextualEmailDraft({
    leadName: lead.name,
    propertyInterest: lead.propertyInterest,
    stage: lead.stage,
    subject,
    inboundBody: body,
  });
}
