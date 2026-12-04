"use client";

import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import type { ChatMessage, DashboardPayload } from "@/lib/client-types";

const STARTER_PROMPTS = [
  "Aaj bilkul mann nahi kar raha",
  "Sweet craving ho rahi hai",
  "Period cramps hain, kya karu?",
  "Light dinner kya khau?",
];

export function CoachView({
  data,
  initialPrompt,
  onClearInitialPrompt,
}: {
  data: DashboardPayload;
  initialPrompt?: string;
  onClearInitialPrompt?: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState(initialPrompt ?? "");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/chat")
      .then((r) => (r.ok ? r.json() : { messages: [] }))
      .then((d: { messages?: ChatMessage[] }) => {
        if (Array.isArray(d.messages)) setMessages(d.messages);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (initialPrompt) {
      setInput(initialPrompt);
      onClearInitialPrompt?.();
    }
  }, [initialPrompt, onClearInitialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function sendText(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const tempUser: ChatMessage = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUser]);
    setInput("");
    setSending(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, date: data.date }),
      });
      if (!res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== tempUser.id));
        setInput(trimmed);
        setErrorMsg("Coach couldn't reply right now. Please try again.");
        return;
      }
      const payload = (await res.json()) as { user: ChatMessage; reply: ChatMessage };
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempUser.id),
        payload.user,
        payload.reply,
      ]);
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== tempUser.id));
      setInput(trimmed);
      setErrorMsg("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="animate-enter flex h-[calc(100dvh-195px)] flex-col">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Kadam Coach</h2>
            <p className="text-xs text-[var(--muted)]">
              Knows your {data.todayLog.steps.toLocaleString("en-US")} steps &amp;{" "}
              {data.todayLog.water_glasses} water glasses today
            </p>
          </div>
          <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-medium capitalize">
            {data.profile.language_mode}
          </span>
        </div>
      </div>

      {/* Chat thread */}
      <div className="mt-3 flex-1 space-y-3 overflow-y-auto pr-1">
        {messages.length === 0 && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs leading-relaxed text-[var(--ink)]">
            {data.profile.language_mode === "hinglish"
              ? `Hey ${data.profile.name}! Koi bhi problem aaye — aalas, cravings, soreness ya dinner confusion — bas yahan likho.`
              : `Hey ${data.profile.name}! Feeling lazy, having cravings, or unsure what to eat? Ask me anytime.`}
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed ${
                m.role === "user"
                  ? "bg-[var(--accent)] text-white"
                  : "border border-[var(--border)] bg-[var(--card)] text-[var(--ink)]"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-2.5 text-xs text-[var(--muted)]">
              Thinking...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Starter chips */}
      {errorMsg && (
        <p className="mt-1 text-xs font-medium text-[var(--accent)]">{errorMsg}</p>
      )}
      <div className="mt-2 flex gap-1.5 overflow-x-auto py-1">
        {STARTER_PROMPTS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => sendText(chip)}
            className="btn-press shrink-0 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-xs text-[var(--muted)]"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Input box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendText(input);
        }}
        className="mt-2 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tell me what's bothering you..."
          className="min-h-[46px] flex-1 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 text-sm outline-none focus:border-[var(--accent)]"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="btn-press flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-white disabled:opacity-40"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
