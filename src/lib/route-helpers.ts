import { NextResponse } from "next/server";
import { isRequestAuthenticated, getTodayDateKey } from "@/lib/auth";
import { getStore } from "@/lib/db";

export async function requireSession(): Promise<NextResponse | null> {
  const ok = await isRequestAuthenticated();
  if (!ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

export async function resolveDateParam(dateInput?: string | null): Promise<string> {
  if (dateInput && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    return dateInput;
  }
  const profile = await getStore().getProfile();
  return getTodayDateKey(profile.timezone || "Asia/Kolkata");
}
