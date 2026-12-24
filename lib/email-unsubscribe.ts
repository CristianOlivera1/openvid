import { createHmac, timingSafeEqual } from "node:crypto";

const PURPOSE = "openvid:email-unsubscribe:v1";

export function signUnsubscribe(userId: string): string {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");
  return createHmac("sha256", key)
    .update(`${PURPOSE}:${userId}`)
    .digest("base64url");
}

export function isValidUnsubscribe(userId: string, signature: string): boolean {
  const expected = Buffer.from(signUnsubscribe(userId));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export function buildUnsubscribeUrl(baseUrl: string, userId: string): string {
  const params = new URLSearchParams({ id: userId, sig: signUnsubscribe(userId) });
  return `${baseUrl}/api/email/unsubscribe?${params}`;
}
