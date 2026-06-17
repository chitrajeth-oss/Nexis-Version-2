/** Gmail OAuth scopes requested on connect (space-separated in authorize URL). */
export const GMAIL_OAUTH_SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/gmail.compose",
] as const;

export const GMAIL_OAUTH_SCOPE_STRING = GMAIL_OAUTH_SCOPES.join(" ");

export function hasGmailSendScope(scope: string | null | undefined): boolean {
  if (!scope?.trim()) {
    return false;
  }
  const s = scope.toLowerCase();
  return s.includes("gmail.send") || s.includes("gmail.compose");
}
