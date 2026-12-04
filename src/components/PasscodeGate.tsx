"use client";

import { useState } from "react";
import { Lock, ArrowRight } from "lucide-react";

export function PasscodeGate({ onUnlocked }: { onUnlocked: () => void }) {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error || "Passcode didn't match");
        return;
      }
      onUnlocked();
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col justify-between px-6 py-12">
      <div className="animate-enter pt-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 text-xs font-medium tracking-wide text-[var(--muted)]">
          <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
          Personal Fitness Space
        </div>
        <h1 className="mt-6 text-[34px] font-semibold leading-[1.1] tracking-[-0.03em] text-[var(--ink)]">
          Small steps,
          <br />
          steady rhythm.
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)]">
          Your daily 10K steps, belly &amp; thigh routine, Indian meal guide, and water nudges—built for low-energy days too.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="animate-enter rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6"
      >
        <label htmlFor="passcode" className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
          <Lock className="h-3.5 w-3.5 text-[var(--accent)]" />
          Enter App Passcode
        </label>
        <input
          id="passcode"
          type="password"
          inputMode="numeric"
          autoFocus
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          placeholder="••••"
          className="font-mono-num mt-3 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3.5 text-lg tracking-[0.3em] text-[var(--ink)] outline-none focus:border-[var(--accent)]"
        />
        {error ? (
          <p className="mt-2.5 text-xs font-medium text-[var(--accent)]">{error}</p>
        ) : (
          <p className="mt-2.5 text-xs text-[var(--muted)]">
            Stays unlocked on your iPhone for 30 days.
          </p>
        )}

        <button
          type="submit"
          disabled={loading || !passcode.trim()}
          className="btn-press mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-medium text-white disabled:opacity-50"
        >
          {loading ? "Checking..." : "Open Today"}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </main>
  );
}
