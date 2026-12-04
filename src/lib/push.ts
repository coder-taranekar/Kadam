import webpush from "web-push";
import { getStore } from "@/lib/db";
import type { PushSubscriptionRecord } from "@/lib/types";

export function isVapidConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() && process.env.VAPID_PRIVATE_KEY?.trim());
}

export async function sendWebPush(
  sub: PushSubscriptionRecord,
  payload: { title: string; body: string; url?: string }
): Promise<{ ok: boolean; gone?: boolean; error?: string }> {
  if (!isVapidConfigured()) {
    return { ok: false, error: "VAPID keys not configured" };
  }

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT?.trim() || "mailto:coach@example.com",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!.trim(),
    process.env.VAPID_PRIVATE_KEY!.trim()
  );

  try {
    await webpush.sendNotification(
      {
        endpoint: sub.endpoint,
        keys: { p256dh: sub.p256dh, auth: sub.auth },
      },
      JSON.stringify(payload)
    );
    await getStore().markPushNotified(sub.endpoint, new Date().toISOString());
    return { ok: true };
  } catch (err) {
    const statusCode = (err as { statusCode?: number }).statusCode;
    if (statusCode === 404 || statusCode === 410) {
      await getStore().deletePushSubscription(sub.endpoint);
      return { ok: false, gone: true, error: "Subscription expired" };
    }
    return { ok: false, error: err instanceof Error ? err.message : "Push failed" };
  }
}
