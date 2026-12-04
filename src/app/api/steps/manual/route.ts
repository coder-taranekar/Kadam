import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import { requireSession, resolveDateParam } from "@/lib/route-helpers";

export async function POST(req: Request) {
  const denied = await requireSession();
  if (denied) return denied;

  let body: { steps?: number | string; mode?: "add" | "set"; date?: string };
  try {
    body = (await req.json()) as { steps?: number | string; mode?: "add" | "set"; date?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (body.steps === null || body.steps === undefined || String(body.steps).trim() === "") {
    return NextResponse.json({ error: "Invalid steps value" }, { status: 400 });
  }

  const amount = Number(body.steps);
  if (!Number.isFinite(amount)) {
    return NextResponse.json({ error: "Invalid steps value" }, { status: 400 });
  }

  const date = await resolveDateParam(body.date);
  const log = await getStore().syncDailySteps(
    date,
    amount,
    body.mode === "set" ? "manual_set" : "manual_add"
  );

  return NextResponse.json({ log });
}
