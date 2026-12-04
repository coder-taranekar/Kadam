import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import { requireSession } from "@/lib/route-helpers";

export async function POST(req: Request) {
  const denied = await requireSession();
  if (denied) return denied;

  const body = (await req.json()) as {
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
  };

  if (!body.endpoint || !body.keys?.p256dh || !body.keys?.auth) {
    return NextResponse.json({ error: "Invalid push subscription payload" }, { status: 400 });
  }

  const sub = await getStore().savePushSubscription({
    endpoint: body.endpoint,
    p256dh: body.keys.p256dh,
    auth: body.keys.auth,
    user_agent: req.headers.get("user-agent") ?? "",
  });

  return NextResponse.json({ ok: true, subscription: sub });
}
