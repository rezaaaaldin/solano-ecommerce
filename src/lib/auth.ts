import crypto from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "solano_admin_session";
export const CUSTOMER_COOKIE = "solano_customer_session";

// shortcut: fallback dev secret for local demo; set SOLANO_AUTH_SECRET in production env.
const AUTH_SECRET = process.env.SOLANO_AUTH_SECRET || "solano-ops-local-hmac-secret-2026-v1";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: "admin" | "customer";
  exp: number;
}

export function hashPassword(password: string, salt?: string): string {
  const s = salt ?? crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, s, 32).toString("hex");
  return `${s}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, original] = stored.split(":");
  if (!salt || !original) return false;
  const candidate = crypto.scryptSync(password, salt, 32).toString("hex");
  const a = Buffer.from(original, "hex");
  const b = Buffer.from(candidate, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function signSession(payload: Omit<SessionPayload, "exp">, ttlSeconds = 60 * 60 * 24 * 7): string {
  const full: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = crypto.createHmac("sha256", AUTH_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined, expectedRole: "admin" | "customer"): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", AUTH_SECRET).update(encoded).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const data = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (data.role !== expectedRole) return null;
    if (data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return verifySessionToken(store.get(ADMIN_COOKIE)?.value, "admin");
}

export async function getCustomerSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return verifySessionToken(store.get(CUSTOMER_COOKIE)?.value, "customer");
}
