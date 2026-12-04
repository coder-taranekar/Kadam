import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import { requireSession } from "@/lib/route-helpers";
import { getDefaultPlanForLevel } from "@/lib/catalog";
import type { UserProfile } from "@/lib/types";

export async function PATCH(req: Request) {
  const denied = await requireSession();
  if (denied) return denied;

  const body = (await req.json()) as Partial<UserProfile>;
  const store = getStore();
  const prev = await store.getProfile();
  const updated = await store.updateProfile(body);

  if (body.fitness_level && body.fitness_level !== prev.fitness_level) {
    await store.saveWorkoutPlans(getDefaultPlanForLevel(body.fitness_level));
  }

  return NextResponse.json({ profile: updated });
}
