import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import { requireSession, resolveDateParam } from "@/lib/route-helpers";

export async function GET() {
  const denied = await requireSession();
  if (denied) return denied;
  const measurements = await getStore().getMeasurements(24);
  return NextResponse.json({ measurements });
}

export async function POST(req: Request) {
  const denied = await requireSession();
  if (denied) return denied;

  const body = (await req.json()) as {
    date?: string;
    weight_kg: number;
    waist_in?: number | null;
    thigh_in?: number | null;
    note?: string;
  };

  const weight = Number(body.weight_kg);
  if (!Number.isFinite(weight) || weight <= 20 || weight > 300) {
    return NextResponse.json({ error: "Valid weight_kg required" }, { status: 400 });
  }

  const date = await resolveDateParam(body.date);
  const measurement = await getStore().addMeasurement({
    date,
    weight_kg: weight,
    waist_in: body.waist_in != null ? Number(body.waist_in) : null,
    thigh_in: body.thigh_in != null ? Number(body.thigh_in) : null,
    note: body.note ?? "",
  });

  return NextResponse.json({ measurement });
}
