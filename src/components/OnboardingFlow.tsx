"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import type { DietType, FitnessLevel, LanguageMode, UserProfile } from "@/lib/types";

export function OnboardingFlow({
  profile,
  onComplete,
}: {
  profile: UserProfile;
  onComplete: () => void;
}) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState(profile.name === "Friend" ? "" : profile.name);
  const [currentWeight, setCurrentWeight] = useState(String(profile.current_weight_kg));
  const [targetWeight, setTargetWeight] = useState(String(profile.target_weight_kg));
  const [fitnessLevel, setFitnessLevel] = useState<FitnessLevel>(profile.fitness_level);
  const [dietType, setDietType] = useState<DietType>(profile.diet_type);
  const [dislikesText, setDislikesText] = useState(profile.dislikes.join(", "));
  const [languageMode, setLanguageMode] = useState<LanguageMode>(profile.language_mode);
  const [startHour, setStartHour] = useState(profile.reminder_start_hour);
  const [endHour, setEndHour] = useState(profile.reminder_end_hour);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function finishSetup() {
    setSaving(true);
    setErrorMsg("");
    try {
      const weightNow = Number(currentWeight) || 68;
      const weightGoal = Number(targetWeight) || 58;
      const dislikes = dislikesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          onboarded: true,
          name: name.trim() || "Friend",
          start_weight_kg: weightNow,
          current_weight_kg: weightNow,
          target_weight_kg: weightGoal,
          fitness_level: fitnessLevel,
          diet_type: dietType,
          dislikes,
          language_mode: languageMode,
          reminder_start_hour: startHour,
          reminder_end_hour: endHour,
        }),
      });
      if (!res.ok) {
        setErrorMsg("Could not save profile. Please try again.");
        return;
      }
      onComplete();
    } catch {
      setErrorMsg("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col justify-between px-6 py-10">
      <div className="animate-enter">
        <div className="flex items-center justify-between">
          <span className="font-mono-num text-xs font-medium text-[var(--muted)]">
            STEP {step} OF 3
          </span>
          <div className="flex gap-1.5">
            {[1, 2, 3].map((i) => (
              <span
                key={i}
                className={`h-1.5 w-7 rounded-full transition-colors ${
                  i <= step ? "bg-[var(--accent)]" : "bg-[var(--border)]"
                }`}
              />
            ))}
          </div>
        </div>

        {step === 1 && (
          <div className="mt-8 space-y-5">
            <div>
              <h1 className="text-[28px] font-semibold tracking-[-0.025em]">
                Let&apos;s set your starting point
              </h1>
              <p className="mt-1.5 text-sm text-[var(--muted)]">
                No pressure, no crash diets — just a realistic plan for steady weight loss and belly &amp; thigh toning.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                First Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Riya"
                className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-[15px] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                  Current (kg)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={currentWeight}
                  onChange={(e) => setCurrentWeight(e.target.value)}
                  className="font-mono-num mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-[15px] outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                  Goal (kg)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={targetWeight}
                  onChange={(e) => setTargetWeight(e.target.value)}
                  className="font-mono-num mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-[15px] outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                Workout Comfort Level
              </label>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {(
                  [
                    { id: "beginner", title: "Beginner", desc: "Low-impact, gentle start" },
                    { id: "intermediate", title: "Intermediate", desc: "Slightly longer holds" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFitnessLevel(opt.id)}
                    className={`btn-press rounded-xl border p-3.5 text-left ${
                      fitnessLevel === opt.id
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border)] bg-[var(--card)]"
                    }`}
                  >
                    <div className="text-sm font-medium">{opt.title}</div>
                    <div className="mt-0.5 text-xs text-[var(--muted)]">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="mt-8 space-y-5">
            <div>
              <h1 className="text-[28px] font-semibold tracking-[-0.025em]">
                What do you eat at home?
              </h1>
              <p className="mt-1.5 text-sm text-[var(--muted)]">
                Your daily meal guide defaults to Indian home-cooked food. Pick what you&apos;d like included (eggs or non-veg?).
              </p>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  {
                    id: "veg",
                    title: "Pure Vegetarian",
                    desc: "Dal, roti, sabzi, paneer, sprouts, chilla, curd",
                  },
                  {
                    id: "eggetarian",
                    title: "Veg + Eggs (Eggetarian)",
                    desc: "Everything veg plus boiled eggs, bhurji & egg curry",
                  },
                  {
                    id: "nonveg",
                    title: "Non-Veg Included",
                    desc: "Veg + eggs + tandoori/homestyle chicken & fish",
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDietType(opt.id)}
                  className={`btn-press flex w-full items-center justify-between rounded-xl border p-4 text-left ${
                    dietType === opt.id
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--card)]"
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold">{opt.title}</div>
                    <div className="mt-0.5 text-xs text-[var(--muted)]">{opt.desc}</div>
                  </div>
                  {dietType === opt.id && <Check className="h-4 w-4 shrink-0 text-[var(--accent)]" />}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                Anything you dislike or avoid? (optional)
              </label>
              <input
                type="text"
                value={dislikesText}
                onChange={(e) => setDislikesText(e.target.value)}
                placeholder="e.g. mushrooms, fish, milk"
                className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-[15px] outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="mt-8 space-y-5">
            <div>
              <h1 className="text-[28px] font-semibold tracking-[-0.025em]">
                Reminders &amp; Coach Voice
              </h1>
              <p className="mt-1.5 text-sm text-[var(--muted)]">
                Set your awake hours so water reminders never disturb your sleep.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                  Start Hour
                </label>
                <select
                  value={startHour}
                  onChange={(e) => setStartHour(Number(e.target.value))}
                  className="font-mono-num mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-3 text-sm outline-none"
                >
                  {[6, 7, 8, 9, 10, 11].map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, "0")}:00
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                  Sleep Cut-Off
                </label>
                <select
                  value={endHour}
                  onChange={(e) => setEndHour(Number(e.target.value))}
                  className="font-mono-num mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 py-3 text-sm outline-none"
                >
                  {[20, 21, 22, 23].map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, "0")}:00
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                How should the AI Coach talk?
              </label>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {(
                  [
                    { id: "hinglish", title: "Hinglish", desc: "Friendly desi buddy tone" },
                    { id: "english", title: "English", desc: "Warm, plain English" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLanguageMode(opt.id)}
                    className={`btn-press rounded-xl border p-3.5 text-left ${
                      languageMode === opt.id
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border)] bg-[var(--card)]"
                    }`}
                  >
                    <div className="text-sm font-medium">{opt.title}</div>
                    <div className="mt-0.5 text-xs text-[var(--muted)]">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {errorMsg && (
        <p className="mt-4 text-center text-xs font-medium text-[var(--accent)]">{errorMsg}</p>
      )}
      <div className="mt-8 flex items-center gap-3">
        {step > 1 && (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="btn-press min-h-[48px] rounded-xl border border-[var(--border)] bg-[var(--card)] px-5 text-sm font-medium text-[var(--ink)]"
          >
            Back
          </button>
        )}
        {step < 3 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            className="btn-press flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-medium text-white"
          >
            Continue
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            disabled={saving}
            onClick={finishSetup}
            className="btn-press flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-medium text-white disabled:opacity-50"
          >
            {saving ? "Saving..." : "Start My Plan"}
            <Check className="h-4 w-4" />
          </button>
        )}
      </div>
    </main>
  );
}
