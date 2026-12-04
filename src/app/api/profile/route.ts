import { NextResponse } from "next/server";
import { getTodayDateKey } from "@/lib/auth";
import { getStore } from "@/lib/db";
import { requireSession } from "@/lib/route-helpers";
import { getDefaultPlanForLevel } from "@/lib/catalog";
import type { UserProfile } from "@/lib/types";

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(n)));
}

export async function PATCH(req: Request) {
  const denied = await requireSession();
  if (denied) return denied;

  let body: Partial<UserProfile>;
  try {
    body = (await req.json()) as Partial<UserProfile>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const patch: Partial<UserProfile> = {};
  if (typeof body.onboarded === "boolean") patch.onboarded = body.onboarded;
  if (typeof body.name === "string" && body.name.trim()) patch.name = body.name.trim().slice(0, 60);
  if (typeof body.height_cm === "number" && Number.isFinite(body.height_cm)) patch.height_cm = clamp(body.height_cm, 100, 250);
  if (typeof body.start_weight_kg === "number" && Number.isFinite(body.start_weight_kg)) patch.start_weight_kg = Math.min(300, Math.max(25, body.start_weight_kg));
  if (typeof body.current_weight_kg === "number" && Number.isFinite(body.current_weight_kg)) patch.current_weight_kg = Math.min(300, Math.max(25, body.current_weight_kg));
  if (typeof body.target_weight_kg === "number" && Number.isFinite(body.target_weight_kg)) patch.target_weight_kg = Math.min(300, Math.max(25, body.target_weight_kg));
  if (body.diet_type === "veg" || body.diet_type === "eggetarian" || body.diet_type === "nonveg") patch.diet_type = body.diet_type;
  if (Array.isArray(body.dislikes)) patch.dislikes = body.dislikes.map((s) => String(s).trim()).filter(Boolean).slice(0, 20);
  if (body.fitness_level === "beginner" || body.fitness_level === "intermediate") patch.fitness_level = body.fitness_level;
  if (body.language_mode === "hinglish" || body.language_mode === "english") patch.language_mode = body.language_mode;
  if (typeof body.step_goal === "number" && Number.isFinite(body.step_goal)) patch.step_goal = clamp(body.step_goal, 1000, 50000);
  if (typeof body.water_goal_glasses === "number" && Number.isFinite(body.water_goal_glasses)) patch.water_goal_glasses = clamp(body.water_goal_glasses, 1, 30);
  if (typeof body.reminder_start_hour === "number" && Number.isFinite(body.reminder_start_hour)) patch.reminder_start_hour = clamp(body.reminder_start_hour, 0, 23);
  if (typeof body.reminder_end_hour === "number" && Number.isFinite(body.reminder_end_hour)) patch.reminder_end_hour = clamp(body.reminder_end_hour, 1, 24);
  if (typeof body.reminder_interval_mins === "number" && Number.isFinite(body.reminder_interval_mins)) patch.reminder_interval_mins = clamp(body.reminder_interval_mins, 30, 360);
  if (typeof body.timezone === "string" && body.timezone.trim()) {
    try {
      new Intl.DateTimeFormat("en-CA", { timeZone: body.timezone.trim() });
      patch.timezone = body.timezone.trim();
    } catch {
      return NextResponse.json({ error: "Invalid timezone" }, { status: 400 });
    }
  }

  const store = getStore();
  const prev = await store.getProfile();
  const updated = await store.updateProfile(patch);

  if (patch.fitness_level && patch.fitness_level !== prev.fitness_level) {
    await store.saveWorkoutPlans(getDefaultPlanForLevel(patch.fitness_level));
  }

  const dietChanged = patch.diet_type && patch.diet_type !== prev.diet_type;
  const dislikesChanged =
    patch.dislikes && JSON.stringify(patch.dislikes) !== JSON.stringify(prev.dislikes);
  if (dietChanged || dislikesChanged) {
    const today = getTodayDateKey(updated.timezone || "Asia/Kolkata");
    await store.clearPlannedMealLogs(today);
  }

  return NextResponse.json({ profile: updated });
}
