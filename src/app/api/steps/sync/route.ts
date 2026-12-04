import { NextResponse } from "next/server";
import { verifyBearerToken } from "@/lib/auth";
import { getStore } from "@/lib/db";
import { resolveDateParam } from "@/lib/route-helpers";
import { mergeSyncedSteps } from "@/lib/fitness-logic";

export async function POST(req: Request) {
  const ok = verifyBearerToken(
    req.headers.get("authorization"),
    process.env.STEPS_SYNC_TOKEN,
    req.headers.get("x-sync-token")
  );
  if (!ok) {
    return NextResponse.json({ error: "Invalid sync token" }, { status: 401 });
  }

  let body: { steps?: number | string; date?: string } = {};
  try {
    body = (await req.json()) as { steps?: number | string; date?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsedSteps = Number(body.steps);
  if (!Number.isFinite(parsedSteps) || parsedSteps < 0) {
    return NextResponse.json({ error: "Valid non-negative steps number required" }, { status: 400 });
  }

  const store = getStore();
  const date = await resolveDateParam(body.date);
  const existing = await store.getDailyLog(date);
  const merged = mergeSyncedSteps(existing?.steps ?? 0, parsedSteps, "shortcut");

  const log = await store.upsertDailyLog(date, {
    steps: merged,
    steps_source: "shortcut",
    steps_synced_at: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true, log });
}
