import type { DailyLog, UserProfile } from "@/lib/types";
import { getHourInTimezone } from "@/lib/auth";

/**
 * Merge step counts cleanly:
 * - Apple Shortcuts (`shortcut`) never overwrites a higher same-day step total.
 * - `manual_add` increments existing steps.
 * - `manual_set` replaces existing steps explicitly.
 */
export function mergeSyncedSteps(
  existing: number,
  incoming: number,
  source: "shortcut" | "manual_add" | "manual_set"
): number {
  const cleanExisting = Math.max(0, Math.round(existing));
  const cleanIncoming = Math.round(incoming);

  if (source === "shortcut") {
    return Math.max(cleanExisting, Math.max(0, cleanIncoming));
  }
  if (source === "manual_add") {
    return Math.max(0, cleanExisting + cleanIncoming);
  }
  return Math.max(0, cleanIncoming);
}

function isActiveDay(log: DailyLog | undefined, stepGoal: number): boolean {
  if (!log) return false;
  return (
    log.workout_status === "completed" ||
    log.workout_status === "lazy_completed" ||
    log.workout_status === "rest" ||
    log.steps >= stepGoal
  );
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

/**
 * Compute consecutive active streak walking backward from today.
 * Allows at most 1 missed gap to be bridged by `graceRemaining` (without resetting on a pending today).
 */
export function computeStreak(
  logs: DailyLog[],
  todayDate: string,
  stepGoal: number,
  graceRemaining: number
): { currentStreak: number; activeToday: boolean; usedGrace: boolean } {
  const byDate = new Map(logs.map((l) => [l.date, l]));
  const todayLog = byDate.get(todayDate);
  const activeToday = isActiveDay(todayLog, stepGoal);

  let streak = 0;
  let usedGrace = false;
  let graceLeft = Math.max(0, graceRemaining);

  // Start at today if active today; otherwise count streak ending yesterday so morning pending doesn't zero it out.
  let cursor = activeToday ? todayDate : shiftDateKey(todayDate, -1);

  for (let i = 0; i < 90; i++) {
    const log = byDate.get(cursor);
    if (isActiveDay(log, stepGoal)) {
      streak++;
    } else if (graceLeft > 0 && streak > 0) {
      // Allow bridging a single missed day when there is an active streak adjacent to it.
      graceLeft--;
      usedGrace = true;
    } else {
      break;
    }
    cursor = shiftDateKey(cursor, -1);
  }

  return { currentStreak: streak, activeToday, usedGrace };
}

/** Decide whether a water reminder push notification should be sent right now. */
export function shouldSendWaterReminder(
  profile: UserProfile,
  log: DailyLog | null,
  lastNotifiedAt: string | null,
  now: Date = new Date()
): { send: boolean; reason: string } {
  const hour = getHourInTimezone(profile.timezone || "Asia/Kolkata", now);
  if (hour < profile.reminder_start_hour || hour >= profile.reminder_end_hour) {
    return { send: false, reason: "outside_active_window" };
  }

  const glasses = log?.water_glasses ?? 0;
  if (glasses >= profile.water_goal_glasses) {
    return { send: false, reason: "goal_reached" };
  }

  const cooldownMs = Math.max(30, profile.reminder_interval_mins) * 60 * 1000;
  const notifyCooldownMs = Math.max(25 * 60 * 1000, cooldownMs - 5 * 60 * 1000);
  const nowMs = now.getTime();

  if (log?.last_water_at) {
    const elapsed = nowMs - new Date(log.last_water_at).getTime();
    if (elapsed < cooldownMs) {
      return { send: false, reason: "drank_recently" };
    }
  }

  if (lastNotifiedAt) {
    const elapsed = nowMs - new Date(lastNotifiedAt).getTime();
    if (elapsed < notifyCooldownMs) {
      return { send: false, reason: "notified_recently" };
    }
  }

  return { send: true, reason: "due" };
}

/** Build a warm Hinglish or English hydration nudge based on current progress. */
export function buildReminderCopy(
  profile: UserProfile,
  log: DailyLog | null
): { title: string; body: string } {
  const glasses = log?.water_glasses ?? 0;
  const goal = profile.water_goal_glasses;
  const name = profile.name || "Friend";

  if (profile.language_mode === "english") {
    return {
      title: `Hydration check, ${name}`,
      body: `You're at ${glasses}/${goal} glasses today. Take 30 seconds for one glass right now.`,
    };
  }

  return {
    title: `Paani time, ${name}!`,
    body: `Abhi ${glasses}/${goal} glasses hue hain. Bas 1 glass pi lo aur app mein tap kar do!`,
  };
}
