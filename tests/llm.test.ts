import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { generateCoachReply } from "@/lib/llm";
import type { DailyLog, UserProfile } from "@/lib/types";

const profile: UserProfile = {
  id: 1,
  onboarded: true,
  name: "Ananya",
  height_cm: 160,
  start_weight_kg: 70,
  current_weight_kg: 68,
  target_weight_kg: 60,
  diet_type: "veg",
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

const todayLog: DailyLog = {
  date: "2026-12-05",
  steps: 4200,
  steps_source: "shortcut",
  steps_synced_at: "2026-12-05T09:00:00Z",
  water_glasses: 3,
  last_water_at: "2026-12-05T08:00:00Z",
  energy_mood: "lazy",
  workout_status: "pending",
  streak_protected: false,
  updated_at: "2026-12-05T09:00:00Z",
};

describe("generateCoachReply fallback", () => {
  const prevKey = process.env.LLM_API_KEY;

  beforeEach(() => {
    delete process.env.LLM_API_KEY;
  });

  afterEach(() => {
    if (prevKey) process.env.LLM_API_KEY = prevKey;
  });

  it("responds empathetically in Hinglish with live stats when no API key is configured", async () => {
    const res = await generateCoachReply({
      message: "Aaj bahut lazy lag raha hai, workout karne ka mann nahi hai",
      history: [],
      profile,
      todayLog,
      streak: 4,
    });
    expect(res.provider).toBe("offline-coach");
    expect(res.reply).toContain("4,200");
    expect(res.reply.toLowerCase()).toContain("5-min");
  });

  it("handles English mode when language_mode is english", async () => {
    const res = await generateCoachReply({
      message: "Having sweet cravings tonight",
      history: [],
      profile: { ...profile, language_mode: "english" },
      todayLog,
      streak: 2,
    });
    expect(res.provider).toBe("offline-coach");
    expect(res.reply.length).toBeGreaterThan(20);
  });
});
