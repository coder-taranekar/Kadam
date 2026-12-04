import type { ChatMessage, DailyLog, UserProfile } from "@/lib/types";

interface CoachParams {
  message: string;
  history: ChatMessage[];
  profile: UserProfile;
  todayLog: DailyLog;
  streak: number;
}

function buildSystemPrompt(profile: UserProfile, todayLog: DailyLog, streak: number): string {
  const tone =
    profile.language_mode === "hinglish"
      ? "Speak in warm, friendly, casual Hinglish (natural mix of Hindi and English in Roman script, like a supportive best friend + smart fitness coach). Never judge or lecture."
      : "Speak in warm, encouraging, plain English like a supportive fitness buddy. Never judge or lecture.";

  return [
    `You are Kadam, ${profile.name}'s personal fitness & weight-loss buddy.`,
    tone,
    `Her goals: lose weight safely (${profile.current_weight_kg}kg -> ${profile.target_weight_kg}kg), hit ${profile.step_goal.toLocaleString()} steps/day, tone belly & thighs, drink ${profile.water_goal_glasses} glasses water/day.`,
    `Diet preference: ${profile.diet_type}${profile.dislikes.length ? ` (avoid: ${profile.dislikes.join(", ")})` : ""}.`,
    `Today's live state: ${todayLog.steps.toLocaleString()} steps, ${todayLog.water_glasses}/${profile.water_goal_glasses} water glasses, workout status=${todayLog.workout_status}, energy=${todayLog.energy_mood ?? "not set"}, streak=${streak} days.`,
    `Guidelines: Keep answers concise (3-5 short sentences or quick bullets). If she feels lazy/tired/on her period/craving junk, give zero-guilt practical options (like the 5-minute Lazy-Day rescue, a 10-minute room walk, or an Indian home food swap). Never claim spot reduction works alone—pair overall steps/deficit with core/thigh toning.`,
  ].join("\n");
}

function buildOfflineFallback(params: CoachParams): string {
  const { message, profile, todayLog, streak } = params;
  const q = message.toLowerCase();
  const isHinglish = profile.language_mode === "hinglish";
  const stepsStr = todayLog.steps.toLocaleString("en-US");
  const waterStr = `${todayLog.water_glasses}/${profile.water_goal_glasses}`;

  if (q.includes("lazy") || q.includes("mann") || q.includes("tired") || q.includes("alas") || q.includes("thak")) {
    return isHinglish
      ? `Koi baat nahi ${profile.name} — aaj ${stepsStr} steps aur ${waterStr} water glasses ho chuke hain, aur tumhari ${streak}-day streak active hai! Full workout skip karo aur sirf **5-min Lazy-Day Rescue** try karo (1 min march, 45s glute bridges, 45s wall sit) — bas streak zinda rakhni hai, perfection nahi.`
      : `Totally okay ${profile.name} — you already have ${stepsStr} steps and ${waterStr} glasses of water today (${streak}-day streak). Switch to the **5-min Lazy-Day Rescue** in the Workout tab (just march + glute bridges + wall sit) so you keep the habit alive without burning out.`;
  }

  if (q.includes("craving") || q.includes("sweet") || q.includes("mitha") || q.includes("hungry") || q.includes("bhook") || q.includes("dinner") || q.includes("eat")) {
    const swapTip =
      profile.diet_type === "nonveg"
        ? "grilled/tawa chicken + cucumber salad"
        : profile.diet_type === "eggetarian"
          ? "2 boiled eggs with chaat masala or light egg bhurji"
          : "roasted makhana, 1 bowl moong chilla, ya curd + fruit";
    return isHinglish
      ? `Cravings normal hain! Pehle 1 glass paani pi lo aur 10 min wait karo. Agar abhi bhi bhook lage toh guilt-free option lo: ${swapTip}. Dinner light rakho taaki belly bloating na ho.`
      : `Cravings happen! Drink 1 full glass of water first and wait 10 minutes. If you're still hungry, go for ${swapTip} — filling, protein-rich, and keeps you on track.`;
  }

  if (q.includes("period") || q.includes("cramp") || q.includes("pain") || q.includes("dard")) {
    return isHinglish
      ? `Period/cramps mein body ko force bilkul mat karo. Aaj intense belly/thigh workout mat karna — bas 10 min slow walk + warm water + light stretching (Cat-Cow / Hip stretch) kaafi hai. App mein Lazy-Day ya Rest mark kar do, streak safe rahegi!`
      : `Be gentle with your body during cramps — skip intense core/thigh work today. A slow 10-minute walk, warm water, and gentle stretches are more than enough, and your streak stays safe.`;
  }

  return isHinglish
    ? `Main yahin hoon ${profile.name}! Abhi tumhara score hai: ${stepsStr} steps, ${waterStr} water glasses, aur ${streak}-day streak. Chaho toh aaj ke liye ek easy 5-min Lazy-Day workout ya Indian meal swap suggest karu — batao kya problem aa rahi hai?`
    : `I've got your back, ${profile.name}! Today you're at ${stepsStr} steps, ${waterStr} water glasses, and a ${streak}-day streak. Tell me what's blocking you right now—low energy, food cravings, or routine help—and we'll keep it super easy.`;
}

/** Generate an empathetic coach reply via Gemini, OpenAI-compatible API (e.g. Meta Muse), or offline fallback. */
export async function generateCoachReply(params: CoachParams): Promise<{ reply: string; provider: string }> {
  const apiKey = process.env.LLM_API_KEY?.trim();
  const provider = (process.env.LLM_PROVIDER || "gemini").trim().toLowerCase();

  if (!apiKey) {
    return { reply: buildOfflineFallback(params), provider: "offline-coach" };
  }

  const systemPrompt = buildSystemPrompt(params.profile, params.todayLog, params.streak);
  const recentHistory = params.history.slice(-8);

  try {
    if (provider === "openai" || provider === "openai_compatible" || provider === "muse") {
      const baseUrl = (process.env.LLM_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
      const model = process.env.LLM_MODEL || "gpt-4o-mini";
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.7,
          max_tokens: 350,
          messages: [
            { role: "system", content: systemPrompt },
            ...recentHistory.map((m) => ({ role: m.role, content: m.content })),
            { role: "user", content: params.message },
          ],
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (text) return { reply: text, provider };
    } else {
      const model = process.env.LLM_MODEL || "gemini-2.5-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const contents = [
        ...recentHistory.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
        { role: "user", parts: [{ text: params.message }] },
      ];
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 350 },
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) return { reply: text, provider: "gemini" };
    }
  } catch {
    // Fall back gracefully if upstream LLM request fails so chat never breaks mid-workout.
  }

  return { reply: buildOfflineFallback(params), provider: "offline-coach" };
}
