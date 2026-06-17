import { createHmac, timingSafeEqual } from "node:crypto";

export type GmailOAuthStatePayload = {
  ownerId: string;
  exp: number;
};

export function signGmailOAuthState(payload: GmailOAuthStatePayload, secret: string): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyGmailOAuthState(token: string, secret: string): GmailOAuthStatePayload {
  const lastDot = token.lastIndexOf(".");
  if (lastDot <= 0) {
    throw new Error("Invalid OAuth state");
  }
  const body = token.slice(0, lastDot);
  const sig = token.slice(lastDot + 1);
  const expected = createHmac("sha256", secret).update(body).digest("base64url");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new Error("Invalid OAuth state signature");
  }
  const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as GmailOAuthStatePayload;
  if (typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
    throw new Error("OAuth state expired");
  }
  if (typeof parsed.ownerId !== "string" || parsed.ownerId.length < 10) {
    throw new Error("Invalid OAuth state payload");
  }
  return parsed;
}
