import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import { requireSession } from "@/lib/route-helpers";
import type { WorkoutPlanDay } from "@/lib/types";

export async function GET() {
  const denied = await requireSession();
  if (denied) return denied;
  const plans = await getStore().getWorkoutPlans();
  return NextResponse.json({ plans });
}

export async function PUT(req: Request) {
  const denied = await requireSession();
  if (denied) return denied;
  const body = (await req.json()) as { plans?: WorkoutPlanDay[] };
  if (!Array.isArray(body.plans)) {
    return NextResponse.json({ error: "plans array required" }, { status: 400 });
  }
  const saved = await getStore().saveWorkoutPlans(body.plans);
  return NextResponse.json({ plans: saved });
}
