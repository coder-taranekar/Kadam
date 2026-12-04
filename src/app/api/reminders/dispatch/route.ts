import { NextResponse } from "next/server";
import { verifyBearerToken, getTodayDateKey } from "@/lib/auth";
import { getStore } from "@/lib/db";
import { buildReminderCopy, shouldSendWaterReminder } from "@/lib/fitness-logic";
import { isVapidConfigured, sendWebPush } from "@/lib/push";

async function handleDispatch(req: Request) {
  const url = new URL(req.url);
  const querySecret = url.searchParams.get("secret");
  const authorized = verifyBearerToken(
    req.headers.get("authorization"),
    process.env.CRON_SECRET,
    req.headers.get("x-cron-secret") || querySecret
  );
  if (!authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isVapidConfigured()) {
    return NextResponse.json({ sent: 0, skippedReason: "vapid_not_configured" });
  }

  const store = getStore();
  const profile = await store.getProfile();
  const today = getTodayDateKey(profile.timezone || "Asia/Kolkata");
  const [todayLog, subs] = await Promise.all([
    store.getDailyLog(today),
    store.getPushSubscriptions(),
  ]);

  if (subs.length === 0) {
    return NextResponse.json({ sent: 0, skippedReason: "no_subscriptions" });
  }

  const now = new Date();
  let sent = 0;
  let lastReason = "none";

  for (const sub of subs) {
    const decision = shouldSendWaterReminder(profile, todayLog, sub.last_notified_at, now);
    lastReason = decision.reason;
    if (!decision.send) continue;
    const copy = buildReminderCopy(profile, todayLog);
    const res = await sendWebPush(sub, { ...copy, url: "/" });
    if (res.ok) sent++;
  }

  return NextResponse.json({ sent, totalSubscriptions: subs.length, reason: lastReason });
}

export async function GET(req: Request) {
  return handleDispatch(req);
}

export async function POST(req: Request) {
  return handleDispatch(req);
}
