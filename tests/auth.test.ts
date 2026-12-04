import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  verifyPasscode,
  createSessionCookieValue,
  verifySessionCookieValue,
  verifyBearerToken,
  getTodayDateKey,
} from "@/lib/auth";

describe("auth utilities", () => {
  const prevEnv = { ...process.env };

  beforeEach(() => {
    process.env.APP_PASSCODE = "2468";
    process.env.SESSION_SECRET = "super-secret-session-key-123456789";
    process.env.STEPS_SYNC_TOKEN = "iphone-shortcut-secret";
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    process.env = { ...prevEnv };
  });

  it("verifies exact passcode and rejects wrong passcode", () => {
    expect(verifyPasscode("2468")).toBe(true);
    expect(verifyPasscode("0000")).toBe(false);
    expect(verifyPasscode("")).toBe(false);
  });

  it("creates and verifies signed session cookies, rejecting tampered tokens", () => {
    const token = createSessionCookieValue();
    expect(verifySessionCookieValue(token)).toBe(true);
    expect(verifySessionCookieValue(token + "x")).toBe(false);
    expect(verifySessionCookieValue("tampered.signature")).toBe(false);
    expect(verifySessionCookieValue(undefined)).toBe(false);
  });

  it("rejects expired session cookies", () => {
    const expiredToken = createSessionCookieValue(Date.now() - 31 * 24 * 60 * 60 * 1000);
    expect(verifySessionCookieValue(expiredToken)).toBe(false);
  });

  it("returns false (never throws 500) when SESSION_SECRET is missing in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    delete process.env.SESSION_SECRET;
    expect(() => verifySessionCookieValue(`${Date.now()}.deadbeef`)).not.toThrow();
    expect(verifySessionCookieValue(`${Date.now()}.deadbeef`)).toBe(false);
  });

  it("verifies bearer tokens safely and fails closed when expected secret is missing", () => {
    expect(verifyBearerToken("Bearer iphone-shortcut-secret", process.env.STEPS_SYNC_TOKEN)).toBe(true);
    expect(verifyBearerToken("Bearer wrong", process.env.STEPS_SYNC_TOKEN)).toBe(false);
    expect(verifyBearerToken(null, process.env.STEPS_SYNC_TOKEN)).toBe(false);
    expect(verifyBearerToken("Bearer anything", "")).toBe(false);
    expect(verifyBearerToken("Bearer anything", undefined)).toBe(false);
  });

  it("formats YYYY-MM-DD date key in Asia/Kolkata timezone", () => {
    // 2026-12-05T19:00:00Z is 2026-12-06T00:30:00+05:30 in IST
    const utcEvening = new Date("2026-12-05T19:00:00Z");
    expect(getTodayDateKey("Asia/Kolkata", utcEvening)).toBe("2026-12-06");
  });
});
