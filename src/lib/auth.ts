import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "kadam_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function getSessionSecret(): string | null {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    return null;
  }
  return "dev-only-insecure-session-secret";
}

function requireSessionSecret(): string {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error("SESSION_SECRET must be set in production");
  }
  return secret;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/** Verify the configured personal app passcode (defaults to 1234 only outside production). */
export function verifyPasscode(input: string): boolean {
  const configured = process.env.APP_PASSCODE?.trim();
  const expected =
    configured && configured.length > 0
      ? configured
      : process.env.NODE_ENV === "production"
        ? ""
        : "1234";
  if (!expected || !input) return false;
  return safeEqual(input.trim(), expected);
}

/** Create an HMAC-signed session cookie token containing issued timestamp. */
export function createSessionCookieValue(issuedAtMs: number = Date.now()): string {
  const payload = String(issuedAtMs);
  const sig = crypto
    .createHmac("sha256", requireSessionSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

/** Validate signature and 30-day rolling TTL on a session cookie value. */
export function verifySessionCookieValue(token: string | undefined): boolean {
  if (!token) return false;
  const secret = getSessionSecret();
  if (!secret) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const issuedAt = Number(payload);
  if (!Number.isFinite(issuedAt) || issuedAt <= 0) return false;
  if (Date.now() - issuedAt > SESSION_TTL_MS) return false;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
  return safeEqual(sig, expectedSig);
}

/** Check incoming Bearer or x-sync-token header against an expected secret; fails closed if secret unset. */
export function verifyBearerToken(
  authHeader: string | null,
  expected: string | undefined,
  altHeader?: string | null
): boolean {
  const secret = expected?.trim();
  if (!secret) return false;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const provided = authHeader.slice("Bearer ".length).trim();
    if (provided && safeEqual(provided, secret)) return true;
  }
  if (altHeader && altHeader.trim()) {
    return safeEqual(altHeader.trim(), secret);
  }
  return false;
}

/** Verify current request session cookie via Next.js cookies(). */
export async function isRequestAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return verifySessionCookieValue(store.get(SESSION_COOKIE_NAME)?.value);
}

/** Format YYYY-MM-DD in the user's configured IANA timezone (defaults to Asia/Kolkata). */
export function getTodayDateKey(timezone: string = "Asia/Kolkata", now: Date = new Date()): string {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(now);
}

/** Return the local hour (0-23) in the user's configured IANA timezone. */
export function getHourInTimezone(timezone: string = "Asia/Kolkata", now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "0";
  const hour = Number(hourStr);
  return hour === 24 ? 0 : hour;
}
