import { describe, it, expect } from "vitest";
import {
  mergeSyncedSteps,
  computeStreak,
  shouldSendWaterReminder,
  buildReminderCopy,
} from "@/lib/fitness-logic";
import type { DailyLog, UserProfile } from "@/lib/types";

const baseProfile: UserProfile = {
  id: 1,
  onboarded: true,
  name: "Riya",
  height_cm: 162,
  start_weight_kg: 68,
  current_weight_kg: 66.5,
  target_weight_kg: 58,
  diet_type: "eggetarian",
  dislikes: [],
  fitness_level: "beginner",
  language_mode: "hinglish",
  step_goal: 10000,
  water_goal_glasses: 10,
  reminder_start_hour: 8,
  reminder_end_hour: 22,
  reminder_interval_mins: 90,
  timezone: "Asia/Kolkata",
  grace_freezes_remaining: 1,
  updated_at: "2026-12-05T00:00:00Z",
};

function makeLog(date: string, overrides: Partial<DailyLog> = {}): DailyLog {
  return {
    date,
    steps: 0,
    steps_source: "manual",
    steps_synced_at: null,
    water_glasses: 0,
    last_water_at: null,
    energy_mood: null,
    workout_status: "pending",
    streak_protected: false,
    updated_at: `${date}T10:00:00Z`,
    ...overrides,
  };
}

describe("mergeSyncedSteps", () => {
  it("never lets an Apple Shortcut sync overwrite a higher existing step count", () => {
    expect(mergeSyncedSteps(5000, 4200, "shortcut")).toBe(5000);
    expect(mergeSyncedSteps(5000, 7800, "shortcut")).toBe(7800);
  });

  it("handles manual_add and manual_set cleanly without negatives", () => {
    expect(mergeSyncedSteps(3000, 1000, "manual_add")).toBe(4000);
    expect(mergeSyncedSteps(5000, 2500, "manual_set")).toBe(2500);
    expect(mergeSyncedSteps(1000, -500, "manual_set")).toBe(0);
  });
});

describe("computeStreak", () => {
  it("counts consecutive completed/lazy/rest/10K-step days and supports one weekly grace freeze", () => {
    const logs: DailyLog[] = [
      makeLog("2026-12-05", { workout_status: "lazy_completed", steps: 4500 }),
      makeLog("2026-12-04", { workout_status: "pending", steps: 2000 }), // 1 missed day -> protected by grace
      makeLog("2026-12-03", { workout_status: "completed", steps: 6000 }),
      makeLog("2026-12-02", { workout_status: "pending", steps: 10200 }), // hit 10k steps
    ];

    const res = computeStreak(logs, "2026-12-05", 10000, 1);
    expect(res.activeToday).toBe(true);
    expect(res.usedGrace).toBe(true);
    expect(res.currentStreak).toBe(3);
  });

  it("keeps yesterday streak alive when today is still pending", () => {
    const logs: DailyLog[] = [
      makeLog("2026-12-05", { workout_status: "pending", steps: 1200 }),
      makeLog("2026-12-04", { workout_status: "completed", steps: 8200 }),
      makeLog("2026-12-03", { workout_status: "rest", steps: 5000 }),
    ];

    const res = computeStreak(logs, "2026-12-05", 10000, 1);
    expect(res.activeToday).toBe(false);
    expect(res.currentStreak).toBe(2);
  });
});

describe("shouldSendWaterReminder", () => {
  it("skips outside active hours in Asia/Kolkata", () => {
    // 06:30 IST = 01:00Z -> before 8am start
    const earlyMorning = new Date("2026-12-05T01:00:00Z");
    expect(shouldSendWaterReminder(baseProfile, null, null, earlyMorning).send).toBe(false);

    // 23:00 IST = 17:30Z -> after 22pm end
    const lateNight = new Date("2026-12-05T17:30:00Z");
    expect(shouldSendWaterReminder(baseProfile, null, null, lateNight).send).toBe(false);
  });

  it("skips when water goal is already reached or water was logged recently", () => {
    const midday = new Date("2026-12-05T08:00:00Z"); // 13:30 IST
    const fullLog = makeLog("2026-12-05", { water_glasses: 10 });
    expect(shouldSendWaterReminder(baseProfile, fullLog, null, midday).send).toBe(false);

    const recentDrink = makeLog("2026-12-05", {
      water_glasses: 4,
      last_water_at: "2026-12-05T07:30:00Z", // 30 mins ago (< 90 min interval)
    });
    expect(shouldSendWaterReminder(baseProfile, recentDrink, null, midday).send).toBe(false);
  });

  it("sends when inside active window, goal incomplete, and cooldown elapsed", () => {
    const midday = new Date("2026-12-05T08:00:00Z"); // 13:30 IST
    const partialLog = makeLog("2026-12-05", {
      water_glasses: 3,
      last_water_at: "2026-12-05T06:00:00Z", // 120 mins ago
    });
    const decision = shouldSendWaterReminder(baseProfile, partialLog, "2026-12-05T05:30:00Z", midday);
    expect(decision.send).toBe(true);

    const copy = buildReminderCopy(baseProfile, partialLog);
    expect(copy.title.length).toBeGreaterThan(0);
    expect(copy.body).toContain("3/10");
  });

  it("sends on aligned cron tick even if previous push finished 2 minutes late", () => {
    const profile60 = { ...baseProfile, reminder_interval_mins: 60 };
    const tick = new Date("2026-12-05T08:00:00Z"); // 13:30 IST
    const lastNotified = "2026-12-05T07:02:00Z"; // 58 mins ago (within 5-min cron jitter grace)
    expect(shouldSendWaterReminder(profile60, null, lastNotified, tick).send).toBe(true);
  });
});
