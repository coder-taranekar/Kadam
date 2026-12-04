import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import { requireSession } from "@/lib/route-helpers";
import { isVapidConfigured, sendWebPush } from "@/lib/push";

export async function POST() {
  const denied = await requireSession();
  if (denied) return denied;

  if (!isVapidConfigured()) {
    return NextResponse.json(
      { error: "Web Push VAPID keys are not configured on the server yet." },
      { status: 400 }
    );
  }

  const store = getStore();
  const subs = await store.getPushSubscriptions();
  if (subs.length === 0) {
    return NextResponse.json(
      { error: "No subscribed iPhone/browser found. Tap Enable Reminders first." },
      { status: 400 }
    );
  }

  const profile = await store.getProfile();
  const results = await Promise.all(
    subs.map((sub) =>
      sendWebPush(sub, {
        title: `Hey ${profile.name}! Reminders are live`,
        body: "Water aur workout nudges ab seedha yahan aayenge.",
        url: "/",
      })
    )
  );

  const sent = results.filter((r) => r.ok).length;
  return NextResponse.json({ sent, total: subs.length });
}
