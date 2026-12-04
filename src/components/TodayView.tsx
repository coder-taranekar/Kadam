"use client";

import { useState } from "react";
import { Droplets, Footprints, Flame, ShieldCheck, Sparkles, Plus, CheckCircle2 } from "lucide-react";
import type { DashboardPayload } from "@/lib/client-types";
import type { EnergyMood } from "@/lib/types";

export function TodayView({
  data,
  onRefresh,
  onOpenWorkout,
  onOpenCoach,
}: {
  data: DashboardPayload;
  onRefresh: () => Promise<void>;
  onOpenWorkout: (lazyMode?: boolean) => void;
  onOpenCoach: (starter?: string) => void;
}) {
  const { profile, todayLog, streak, plans } = data;
  const [busy, setBusy] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [customSteps, setCustomSteps] = useState("");
  const [showStepInput, setShowStepInput] = useState(false);

  const stepPct = Math.min(100, Math.round((todayLog.steps / Math.max(1, profile.step_goal)) * 100));
  const waterPct = Math.min(100, Math.round((todayLog.water_glasses / Math.max(1, profile.water_goal_glasses)) * 100));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (stepPct / 100) * circumference;

  const dayOfWeek = new Date(`${data.date}T12:00:00Z`).getUTCDay();
  const todayPlan = plans.find((p) => p.day_index === dayOfWeek) ?? plans[0];

  async function setMood(mood: EnergyMood) {
    setBusy("mood");
    setErrorMsg("");
    try {
      const res = await fetch("/api/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: data.date, energy_mood: mood }),
      });
      if (!res.ok) {
        setErrorMsg("Could not update mood. Please retry.");
        return;
      }
      await onRefresh();
    } finally {
      setBusy(null);
    }
  }

  async function addSteps(amount: number, mode: "add" | "set" = "add") {
    setBusy("steps");
    setErrorMsg("");
    try {
      const res = await fetch("/api/steps/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: data.date, steps: amount, mode }),
      });
      if (!res.ok) {
        setErrorMsg("Could not update steps. Please retry.");
        return;
      }
      setCustomSteps("");
      setShowStepInput(false);
      await onRefresh();
    } finally {
      setBusy(null);
    }
  }

  async function changeWater(delta: number) {
    setBusy("water");
    setErrorMsg("");
    try {
      const res = await fetch("/api/water", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: data.date, delta }),
      });
      if (!res.ok) {
        setErrorMsg("Could not update water count. Please retry.");
        return;
      }
      await onRefresh();
    } finally {
      setBusy(null);
    }
  }

  const isWorkoutDone =
    todayLog.workout_status === "completed" ||
    todayLog.workout_status === "lazy_completed" ||
    todayLog.workout_status === "rest";

  const syncedLabel = todayLog.steps_synced_at
    ? `Synced ${new Date(todayLog.steps_synced_at).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })} via iPhone Shortcut`
    : "Manual log (pair Apple Shortcut in Setup)";

  return (
    <div className="animate-enter space-y-4">
      {errorMsg && (
        <p className="rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-[var(--accent)]">
          {errorMsg}
        </p>
      )}
      {/* Greeting & Streak strip */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
              {data.date}
            </p>
            <h2 className="mt-1 text-[24px] font-semibold leading-tight tracking-[-0.02em]">
              Hey {profile.name}
            </h2>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5">
            <Flame className="h-4 w-4 text-[var(--accent)]" />
            <span className="font-mono-num text-sm font-medium">{streak.currentStreak}d</span>
            {streak.usedGrace && (
              <span title="Weekly grace shield kept your streak safe">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--sage)]" />
              </span>
            )}
          </div>
        </div>

        {/* Energy Mood Check */}
        <div className="mt-4">
          <p className="text-xs font-medium text-[var(--muted)]">Aaj energy kaisi hai?</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(
              [
                { id: "high", label: "High" },
                { id: "normal", label: "Normal" },
                { id: "lazy", label: "Feeling Lazy" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={busy === "mood"}
                onClick={() => setMood(opt.id)}
                className={`btn-press min-h-[40px] rounded-xl border px-2 text-xs font-medium ${
                  todayLog.energy_mood === opt.id
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {todayLog.energy_mood === "lazy" && !isWorkoutDone && (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
              <p className="text-xs leading-snug text-[var(--ink)]">
                Zero guilt! Just do the <strong>5-Min Lazy Rescue</strong> to keep your streak alive.
              </p>
              <button
                type="button"
                onClick={() => onOpenWorkout(true)}
                className="btn-press shrink-0 rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-medium text-white"
              >
                5-Min Go
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 10K Steps Card */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
              <Footprints className="h-3.5 w-3.5 text-[var(--sage)]" />
              Daily Steps
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="font-mono-num text-[28px] font-semibold tracking-tight">
                {todayLog.steps.toLocaleString("en-US")}
              </span>
              <span className="font-mono-num text-xs text-[var(--muted)]">
                / {profile.step_goal.toLocaleString("en-US")}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--muted)]">{syncedLabel}</p>
          </div>

          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="var(--surface)"
                strokeWidth="7"
              />
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="var(--sage)"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-[stroke-dashoffset] duration-500"
              />
            </svg>
            <span className="font-mono-num absolute text-sm font-semibold">{stepPct}%</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy === "steps"}
            onClick={() => addSteps(1000, "add")}
            className="btn-press min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-medium"
          >
            +1,000
          </button>
          <button
            type="button"
            disabled={busy === "steps"}
            onClick={() => addSteps(2500, "add")}
            className="btn-press min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-medium"
          >
            +2,500
          </button>
          <button
            type="button"
            onClick={() => setShowStepInput((v) => !v)}
            className="btn-press min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-medium text-[var(--muted)]"
          >
            Set exact
          </button>
        </div>

        {showStepInput && (
          <div className="mt-3 flex gap-2">
            <input
              type="number"
              inputMode="numeric"
              value={customSteps}
              onChange={(e) => setCustomSteps(e.target.value)}
              placeholder="e.g. 6400"
              className="font-mono-num flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--sage)]"
            />
            <button
              type="button"
              onClick={() => {
                const n = Number(customSteps);
                if (Number.isFinite(n) && n >= 0) addSteps(n, "set");
              }}
              className="btn-press rounded-xl bg-[var(--ink)] px-4 py-2 text-xs font-medium text-white"
            >
              Save
            </button>
          </div>
        )}
      </section>

      {/* Water Hydration Card */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
              <Droplets className="h-3.5 w-3.5 text-[var(--water)]" />
              Water Check
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono-num text-[24px] font-semibold">
                {todayLog.water_glasses}
              </span>
              <span className="font-mono-num text-xs text-[var(--muted)]">
                / {profile.water_goal_glasses} glasses
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy === "water" || todayLog.water_glasses <= 0}
              onClick={() => changeWater(-1)}
              className="btn-press flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-base font-medium disabled:opacity-40"
              aria-label="Remove one glass"
            >
              −
            </button>
            <button
              type="button"
              disabled={busy === "water"}
              onClick={() => changeWater(1)}
              className="btn-press flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--water)] px-4 text-xs font-medium text-white"
            >
              <Plus className="h-4 w-4" />
              1 Glass
            </button>
          </div>
        </div>

        <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-[var(--water-soft)]">
          <div
            className="h-full rounded-full bg-[var(--water)] transition-all duration-300"
            style={{ width: `${waterPct}%` }}
          />
        </div>
      </section>

      {/* Today's Workout Card */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
              Today&apos;s Focus
            </p>
            <h3 className="mt-1 text-base font-semibold">
              {todayPlan?.title ?? "Belly & Thigh Flow"}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              {isWorkoutDone
                ? todayLog.workout_status === "lazy_completed"
                  ? "5-Min Lazy Rescue done — streak safe!"
                  : todayLog.workout_status === "rest"
                    ? "Rest day logged — streak safe!"
                    : "Routine completed today!"
                : `${todayPlan?.exercises.length ?? 4} gentle moves • ~15 mins`}
            </p>
          </div>
          {isWorkoutDone && (
            <CheckCircle2 className="h-6 w-6 shrink-0 text-[var(--sage)]" />
          )}
        </div>

        <div className="mt-4 flex gap-2.5">
          <button
            type="button"
            onClick={() => onOpenWorkout(false)}
            className="btn-press min-h-[44px] flex-1 rounded-xl bg-[var(--accent)] px-4 text-xs font-medium text-white"
          >
            {isWorkoutDone ? "View Routine" : "Start Workout"}
          </button>
          {!isWorkoutDone && (
            <button
              type="button"
              onClick={() => onOpenWorkout(true)}
              className="btn-press min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-medium text-[var(--ink)]"
            >
              5-Min Lazy
            </button>
          )}
        </div>
      </section>

      {/* Quick Coach Prompt */}
      <button
        type="button"
        onClick={() => onOpenCoach("Aaj thoda low feel ho raha hai, kya karu?")}
        className="btn-press flex w-full items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left"
      >
        <div className="flex items-center gap-3">
          <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          <div>
            <div className="text-sm font-medium">Koi problem face kar rahi ho?</div>
            <div className="text-xs text-[var(--muted)]">
              Chat with Kadam Coach (Hinglish / English)
            </div>
          </div>
        </div>
        <span className="text-xs font-medium text-[var(--accent)]">Ask →</span>
      </button>
    </div>
  );
}
