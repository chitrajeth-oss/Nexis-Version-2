function foldHeaderValue(value: string): string {
  return value.replace(/\r?\n/g, " ").trim();
}

function encodeSubjectUtf8(subject: string): string {
  if (/^[\x00-\x7F]*$/.test(subject)) {
    return subject;
  }
  const b64 = Buffer.from(subject, "utf8").toString("base64");
  return `=?UTF-8?B?${b64}?=`;
}

/** Build RFC 2822 plain-text MIME for Gmail `messages.send` raw payload. */
export function buildGmailReplyMime(params: {
  fromEmail: string;
  toEmail: string;
  subject: string;
  body: string;
  inReplyTo?: string | null;
  references?: string | null;
}): string {
  const subject = params.subject.trim().startsWith("Re:")
    ? params.subject.trim()
    : `Re: ${params.subject.trim() || "(no subject)"}`;

  const lines = [
    `From: ${foldHeaderValue(params.fromEmail)}`,
    `To: ${foldHeaderValue(params.toEmail)}`,
    `Subject: ${encodeSubjectUtf8(subject)}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 7bit",
  ];

  const inReplyTo = params.inReplyTo?.trim();
  if (inReplyTo) {
    const wrapped = inReplyTo.startsWith("<") ? inReplyTo : `<${inReplyTo}>`;
    lines.push(`In-Reply-To: ${wrapped}`);
    const refs = params.references?.trim() || inReplyTo;
    const refsWrapped = refs.includes("<") ? refs : `<${refs}>`;
    lines.push(`References: ${refsWrapped}`);
  }

  const body = params.body.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\n/g, "\r\n");
  return `${lines.join("\r\n")}\r\n\r\n${body}`;
}

export function messageIdFromStoredHeaders(headers: Record<string, string> | null | undefined): string | null {
  if (!headers) {
    return null;
  }
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === "message-id" && v?.trim()) {
      return v.trim();
    }
  }
  return null;
}

export function replySubjectFromOriginal(original: string | null | undefined): string {
  const s = (original ?? "").trim();
  if (!s) {
    return "Re: (no subject)";
  }
  return s.toLowerCase().startsWith("re:") ? s : `Re: ${s}`;
}
