export async function exchangeGoogleAuthCode(params: {
  code: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}) {
  const body = new URLSearchParams({
    code: params.code,
    client_id: params.clientId,
    client_secret: params.clientSecret,
    redirect_uri: params.redirectUri,
    grant_type: "authorization_code",
  });
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google token exchange failed (${res.status}): ${text}`);
  }
  return (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
    scope?: string;
    token_type: string;
  };
}

export async function refreshGoogleAccessToken(params: {
  refreshToken: string;
  clientId: string;
  clientSecret: string;
}) {
  const body = new URLSearchParams({
    refresh_token: params.refreshToken,
    client_id: params.clientId,
    client_secret: params.clientSecret,
    grant_type: "refresh_token",
  });
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google token refresh failed (${res.status}): ${text}`);
  }
  return (await res.json()) as {
    access_token: string;
    expires_in: number;
    scope?: string;
    token_type: string;
    refresh_token?: string;
  };
}

export async function fetchGoogleUserInfo(
  accessToken: string,
): Promise<{ email: string | null; name: string | null }> {
  const res = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    return { email: null, name: null };
  }
  const json = (await res.json()) as { email?: string; name?: string };
  return { email: json.email ?? null, name: json.name ?? null };
}

export async function fetchGooglePrimaryEmail(accessToken: string): Promise<string | null> {
  const info = await fetchGoogleUserInfo(accessToken);
  return info.email;
}

/** Primary mailbox address; works with `gmail.readonly` (unlike userinfo, which often needs extra scopes). */
export async function fetchGmailProfileEmailAddress(accessToken: string): Promise<string | null> {
  const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/profile", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gmail profile failed (${res.status}): ${text.slice(0, 240)}`);
  }
  const json = (await res.json()) as { emailAddress?: string };
  const addr = json.emailAddress?.trim();
  return addr && addr.includes("@") ? addr : null;
}

export type GmailThreadListResponse = {
  threads?: { id: string; historyId?: string; snippet?: string }[];
  nextPageToken?: string;
};

export async function listGmailThreads(accessToken: string, maxResults: number, pageToken?: string) {
  const qs = new URLSearchParams({ maxResults: String(maxResults) });
  if (pageToken) {
    qs.set("pageToken", pageToken);
  }
  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/threads?${qs}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gmail list threads failed (${res.status}): ${text}`);
  }
  return (await res.json()) as GmailThreadListResponse;
}

/** Thread ids Gmail still shows as unread in the inbox (matches Gmail UI). */
export async function listGmailUnreadThreadIds(accessToken: string, maxResults = 200): Promise<Set<string>> {
  const ids = new Set<string>();
  let pageToken: string | undefined;

  while (ids.size < maxResults) {
    const batch = Math.min(100, maxResults - ids.size);
    const qs = new URLSearchParams({
      maxResults: String(batch),
      q: "is:unread in:inbox",
    });
    if (pageToken) {
      qs.set("pageToken", pageToken);
    }

    const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/threads?${qs}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Gmail list unread threads failed (${res.status}): ${text}`);
    }

    const json = (await res.json()) as GmailThreadListResponse;
    for (const thread of json.threads ?? []) {
      if (thread.id) {
        ids.add(thread.id);
      }
    }

    pageToken = json.nextPageToken;
    if (!pageToken || !(json.threads?.length)) {
      break;
    }
  }

  return ids;
}

export type GmailThreadFull = {
  id: string;
  historyId?: string;
  snippet?: string;
  messages?: GmailMessageFull[];
};

export type GmailMessageFull = {
  id: string;
  threadId?: string;
  internalDate?: string;
  snippet?: string;
  labelIds?: string[];
  payload?: GmailPayload;
};

export type GmailPayload = {
  mimeType?: string;
  headers?: { name?: string; value?: string }[];
  body?: { data?: string; size?: number };
  parts?: GmailPayload[];
};

export function encodeBase64UrlUtf8(input: string): string {
  return Buffer.from(input, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export type GmailSendMessageResponse = {
  id: string;
  threadId: string;
  labelIds?: string[];
};

export async function sendGmailRawMessage(
  accessToken: string,
  params: { raw: string; threadId: string },
): Promise<GmailSendMessageResponse> {
  const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw: params.raw, threadId: params.threadId }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gmail send failed (${res.status}): ${text.slice(0, 400)}`);
  }
  return (await res.json()) as GmailSendMessageResponse;
}

export async function getGmailThreadFull(accessToken: string, threadId: string): Promise<GmailThreadFull> {
  const res = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/threads/${encodeURIComponent(threadId)}?format=full`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gmail get thread failed (${res.status}): ${text}`);
  }
  return (await res.json()) as GmailThreadFull;
}
