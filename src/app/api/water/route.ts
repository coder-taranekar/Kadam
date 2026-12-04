import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import { requireSession, resolveDateParam } from "@/lib/route-helpers";

export async function POST(req: Request) {
  const denied = await requireSession();
  if (denied) return denied;

  const body = (await req.json()) as { delta?: number; date?: string };
  const delta = Number(body.delta ?? 1);
  if (!Number.isFinite(delta)) {
    return NextResponse.json({ error: "Invalid delta" }, { status: 400 });
  }

  const store = getStore();
  const date = await resolveDateParam(body.date);
  const existing = await store.getDailyLog(date);
  const nextGlasses = Math.max(0, (existing?.water_glasses ?? 0) + Math.round(delta));

  const log = await store.upsertDailyLog(date, {
    water_glasses: nextGlasses,
    last_water_at: delta > 0 ? new Date().toISOString() : (existing?.last_water_at ?? null),
  });

  return NextResponse.json({ log });
}
