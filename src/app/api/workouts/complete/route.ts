import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import { requireSession, resolveDateParam } from "@/lib/route-helpers";

export async function POST(req: Request) {
  const denied = await requireSession();
  if (denied) return denied;

  const body = (await req.json()) as {
    date?: string;
    plan_title?: string;
    mode?: "normal" | "lazy" | "rest";
    completed_exercises?: string[];
    duration_mins?: number;
  };

  const date = await resolveDateParam(body.date);
  const store = getStore();
  const mode = body.mode === "lazy" ? "lazy" : "normal";

  let session = null;
  if (body.mode !== "rest") {
    session = await store.logWorkoutSession({
      date,
      plan_title: body.plan_title || (mode === "lazy" ? "5-Min Lazy-Day Rescue" : "Daily Routine"),
      mode,
      completed_exercises: body.completed_exercises ?? [],
      duration_mins: Math.max(1, Number(body.duration_mins ?? (mode === "lazy" ? 5 : 20))),
    });
  }

  const status =
    body.mode === "rest" ? "rest" : mode === "lazy" ? "lazy_completed" : "completed";
  const log = await store.upsertDailyLog(date, { workout_status: status });

  return NextResponse.json({ log, session });
}
