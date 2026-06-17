/**
 * MVP blocklist for Gmail sync + dashboard.
 * Add email local parts, display names, or domain fragments to exclude unwanted leads.
 */
export const NEXIS_IGNORED_SENDER_ENTRIES = [
  // Manual exclusions (MVP test)
  "mk1600",
  // Product / marketing / platform
  "bolt.new",
  "supabase",
  "github",
  "vercel",
  "google",
  "stripe",
  "linkedin",
  "notion",
  "figma",
  "mailchimp",
  "substack",
  "noreply",
  "no-reply",
  "notification",
  "updates",
  "billing",
  "support",
  "newsletter",
  "marketing",
] as const;

/** Exact email local-part matches (before @). */
export const NEXIS_IGNORED_EMAIL_LOCAL_PARTS = new Set<string>(["mk1600"]);

/**
 * Returns true when this sender should be skipped for sync and hidden on the dashboard.
 * Checks email, domain, local part, and display name against the blocklist.
 */
export function isIgnoredSenderOrDomain(senderEmail: string, senderName?: string | null): boolean {
  const email = senderEmail.trim().toLowerCase();
  if (!email.includes("@")) {
    return true;
  }

  const at = email.lastIndexOf("@");
  const local = at > 0 ? email.slice(0, at) : email;
  const domain = at > 0 ? email.slice(at + 1) : "";

  if (NEXIS_IGNORED_EMAIL_LOCAL_PARTS.has(local)) {
    return true;
  }

  const haystacks = [email, local, domain];
  if (senderName?.trim()) {
    haystacks.push(senderName.trim().toLowerCase());
  }

  for (const h of haystacks) {
    for (const entry of NEXIS_IGNORED_SENDER_ENTRIES) {
      if (h === entry || h.includes(entry)) {
        return true;
      }
    }
  }

  return false;
}
