import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import { requireSession, resolveDateParam } from "@/lib/route-helpers";
import { mergeSyncedSteps } from "@/lib/fitness-logic";

export async function POST(req: Request) {
  const denied = await requireSession();
  if (denied) return denied;

  const body = (await req.json()) as { steps?: number; mode?: "add" | "set"; date?: string };
  const amount = Number(body.steps);
  if (!Number.isFinite(amount)) {
    return NextResponse.json({ error: "Invalid steps value" }, { status: 400 });
  }

  const store = getStore();
  const date = await resolveDateParam(body.date);
  const existing = await store.getDailyLog(date);
  const merged = mergeSyncedSteps(
    existing?.steps ?? 0,
    amount,
    body.mode === "set" ? "manual_set" : "manual_add"
  );

  const log = await store.upsertDailyLog(date, {
    steps: merged,
    steps_source: "manual",
  });

  return NextResponse.json({ log });
}
