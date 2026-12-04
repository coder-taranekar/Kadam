import { NextResponse } from "next/server";
import { getStore } from "@/lib/db";
import { requireSession, resolveDateParam } from "@/lib/route-helpers";
import { computeStreak } from "@/lib/fitness-logic";
import { generateCoachReply } from "@/lib/llm";

export async function GET() {
  const denied = await requireSession();
  if (denied) return denied;
  const messages = await getStore().getChatMessages(40);
  return NextResponse.json({ messages });
}

export async function POST(req: Request) {
  const denied = await requireSession();
  if (denied) return denied;

  const body = (await req.json()) as { message?: string; date?: string };
  const text = (body.message ?? "").trim();
  if (!text) {
    return NextResponse.json({ error: "Message required" }, { status: 400 });
  }

  const store = getStore();
  const profile = await store.getProfile();
  const date = await resolveDateParam(body.date);
  const [recentLogs, history, existingLog] = await Promise.all([
    store.listRecentLogs(90),
    store.getChatMessages(20),
    store.getDailyLog(date),
  ]);

  const todayLog = existingLog ?? (await store.upsertDailyLog(date, {}));
  const streak = computeStreak(recentLogs, date, profile.step_goal, profile.grace_freezes_remaining);

  const userMsg = await store.addChatMessage("user", text);
  const { reply, provider } = await generateCoachReply({
    message: text,
    history,
    profile,
    todayLog,
    streak: streak.currentStreak,
  });
  const replyMsg = await store.addChatMessage("assistant", reply);

  return NextResponse.json({ user: userMsg, reply: replyMsg, provider });
}
