import { NextResponse } from "next/server";
import { createSessionCookieValue, SESSION_COOKIE_NAME } from "@/lib/auth";
import { getStore } from "@/lib/db";
import { requireSession, resolveDateParam } from "@/lib/route-helpers";
import { computeStreak } from "@/lib/fitness-logic";
import { getMealsForDay } from "@/lib/catalog";
import type { EnergyMood } from "@/lib/types";

export async function GET(req: Request) {
  const denied = await requireSession();
  if (denied) return denied;

  try {
    const url = new URL(req.url);
    const store = getStore();
    const profile = await store.getProfile();
    const date = await resolveDateParam(url.searchParams.get("date"));

    const [todayLogRaw, recentLogs, plans, mealLogs, measurements, pushSubs] = await Promise.all([
      store.getDailyLog(date),
      store.listRecentLogs(90),
      store.getWorkoutPlans(),
      store.getMealLogs(date),
      store.getMeasurements(12),
      store.getPushSubscriptions(),
    ]);

    const todayLog = todayLogRaw ?? (await store.upsertDailyLog(date, {}));
    const streak = computeStreak(recentLogs, date, profile.step_goal, profile.grace_freezes_remaining);

    const daySeed = Number(date.replace(/-/g, "")) % 10;
    const suggestedMeals = getMealsForDay(profile.diet_type, profile.dislikes, daySeed);

    const res = NextResponse.json({
      date,
      profile,
      todayLog,
      streak,
      plans,
      suggestedMeals,
      mealLogs,
      measurements,
      pushConfigured: Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY),
      pushSubscribedCount: pushSubs.length,
      shortcutConfigured: Boolean(process.env.STEPS_SYNC_TOKEN?.trim()),
      llmConfigured: Boolean(process.env.LLM_API_KEY?.trim()),
    });

    // Refresh 30-day rolling TTL on active dashboard loads.
    try {
      res.cookies.set(SESSION_COOKIE_NAME, createSessionCookieValue(), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 30 * 24 * 60 * 60,
      });
    } catch {
      // Ignore when running outside configured secret context in tests
    }
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load dashboard" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const denied = await requireSession();
  if (denied) return denied;

  const body = (await req.json()) as { energy_mood?: EnergyMood | null; date?: string };
  const date = await resolveDateParam(body.date);
  const log = await getStore().upsertDailyLog(date, {
    energy_mood: body.energy_mood ?? null,
  });
  return NextResponse.json({ log });
}
