"use client";

import { useEffect, useState } from "react";
import { Play, Pause, RotateCcw, Check, Sparkles, ArrowLeftRight } from "lucide-react";
import type { DashboardPayload } from "@/lib/client-types";
import { LAZY_DAY_ROUTINE } from "@/lib/catalog";
import type { WorkoutExercise } from "@/lib/types";

export function WorkoutView({
  data,
  initialLazyMode = false,
  onRefresh,
}: {
  data: DashboardPayload;
  initialLazyMode?: boolean;
  onRefresh: () => Promise<void>;
}) {
  const todayDayIdx = new Date(`${data.date}T12:00:00Z`).getUTCDay();
  const [selectedDay, setSelectedDay] = useState(todayDayIdx);
  const [lazyMode, setLazyMode] = useState(initialLazyMode);
  const [swappedIds, setSwappedIds] = useState<Record<string, boolean>>({});
  const [doneIds, setDoneIds] = useState<Record<string, boolean>>({});
  const [activeExIdx, setActiveExIdx] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(45);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [justFinished, setJustFinished] = useState(false);

  const activePlan = data.plans.find((p) => p.day_index === selectedDay) ?? data.plans[0];
  const exercises: WorkoutExercise[] = lazyMode ? LAZY_DAY_ROUTINE : activePlan?.exercises ?? [];

  useEffect(() => {
    setLazyMode(initialLazyMode);
  }, [initialLazyMode]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (activeExIdx !== null && exercises[activeExIdx]) {
            const exId = exercises[activeExIdx].id;
            setDoneIds((d) => ({ ...d, [exId]: true }));
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, activeExIdx, exercises]);

  function startExercise(idx: number) {
    const ex = exercises[idx];
    if (!ex) return;
    setActiveExIdx(idx);
    setSecondsLeft(ex.duration_sec ?? 45);
    setRunning(true);
  }

  async function completeWorkout(mode: "normal" | "lazy" | "rest") {
    setSaving(true);
    try {
      await fetch("/api/workouts/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: data.date,
          plan_title: mode === "lazy" ? "5-Min Lazy-Day Rescue" : activePlan?.title ?? "Daily Routine",
          mode,
          completed_exercises: Object.keys(doneIds).filter((k) => doneIds[k]),
          duration_mins: mode === "lazy" ? 5 : 20,
        }),
      });
      setJustFinished(true);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="animate-enter space-y-4">
      {/* Mode switcher */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-[-0.02em]">
              {lazyMode ? "5-Min Lazy-Day Rescue" : activePlan?.title}
            </h2>
            <p className="text-xs text-[var(--muted)]">
              {lazyMode
                ? "Zero-guilt micro routine for low-energy days"
                : "Belly, thigh & fat-loss routine • Tap timer to guide"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setLazyMode((v) => !v);
              setRunning(false);
              setActiveExIdx(null);
            }}
            className={`btn-press flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium ${
              lazyMode
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)]"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
            {lazyMode ? "Full Plan" : "Lazy Mode"}
          </button>
        </div>

        {!lazyMode && (
          <div className="mt-3.5 flex gap-1.5 overflow-x-auto pb-1">
            {data.plans.map((p) => (
              <button
                key={p.day_index}
                type="button"
                onClick={() => {
                  setSelectedDay(p.day_index);
                  setActiveExIdx(null);
                  setRunning(false);
                }}
                className={`btn-press min-h-[36px] shrink-0 rounded-lg border px-3 text-xs font-medium ${
                  selectedDay === p.day_index
                    ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                    : p.day_index === todayDayIdx
                      ? "border-[var(--accent)] bg-[var(--card)] text-[var(--accent)]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]"
                }`}
              >
                {dayNames[p.day_index]}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Active Countdown Timer */}
      {activeExIdx !== null && exercises[activeExIdx] && (
        <section className="rounded-2xl border border-[var(--accent)] bg-[var(--accent-soft)] p-5">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                Active Move
              </span>
              <h3 className="text-base font-semibold">{exercises[activeExIdx].name}</h3>
            </div>
            <span className="font-mono-num text-[32px] font-semibold leading-none">
              {String(secondsLeft).padStart(2, "0")}s
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[var(--ink)]/80">
            {exercises[activeExIdx].form_cue}
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="btn-press flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-medium text-white"
            >
              {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {running ? "Pause" : "Resume"}
            </button>
            <button
              type="button"
              onClick={() => {
                setSecondsLeft(exercises[activeExIdx].duration_sec ?? 45);
                setRunning(false);
              }}
              className="btn-press flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-xs font-medium"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </section>
      )}

      {/* Exercise List */}
      <section className="space-y-2.5">
        {exercises.map((ex, idx) => {
          const isSwapped = Boolean(swappedIds[ex.id]);
          const isDone = Boolean(doneIds[ex.id]);
          return (
            <div
              key={ex.id}
              className={`rounded-2xl border p-4 transition-colors ${
                isDone
                  ? "border-[var(--sage)] bg-[var(--sage-soft)]"
                  : "border-[var(--border)] bg-[var(--card)]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink)]">
                      {ex.target}
                    </span>
                    <span className="font-mono-num text-xs text-[var(--muted)]">
                      {ex.reps || `${ex.duration_sec ?? 45}s`}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-[15px] font-semibold">
                    {isSwapped ? ex.swap_option : ex.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                    {isSwapped ? `Gentle swap for ${ex.name}` : ex.form_cue}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setDoneIds((d) => ({ ...d, [ex.id]: !d[ex.id] }))}
                  className={`btn-press flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                    isDone
                      ? "border-[var(--sage)] bg-[var(--sage)] text-white"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]"
                  }`}
                  aria-label="Mark exercise done"
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startExercise(idx)}
                  className="btn-press flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-medium"
                >
                  <Play className="h-3 w-3 text-[var(--accent)]" />
                  {ex.duration_sec ?? 45}s Timer
                </button>
                <button
                  type="button"
                  onClick={() => setSwappedIds((s) => ({ ...s, [ex.id]: !s[ex.id] }))}
                  className="btn-press flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs text-[var(--muted)] hover:bg-[var(--bg)]"
                >
                  <ArrowLeftRight className="h-3 w-3" />
                  {isSwapped ? "Original" : "Easier swap"}
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Complete Action */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
        {justFinished && (
          <p className="mb-3 text-xs font-medium text-[var(--sage)]">
            Saved! Your streak is updated for today.
          </p>
        )}
        <div className="flex gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => completeWorkout(lazyMode ? "lazy" : "normal")}
            className="btn-press min-h-[48px] flex-1 rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-white disabled:opacity-50"
          >
            {saving
              ? "Saving..."
              : lazyMode
                ? "Complete 5-Min Rescue"
                : "Complete Today's Workout"}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => completeWorkout("rest")}
            className="btn-press min-h-[48px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-xs font-medium text-[var(--muted)]"
          >
            Rest Day
          </button>
        </div>
      </section>
    </div>
  );
}
