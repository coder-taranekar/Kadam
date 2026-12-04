"use client";

import { useState } from "react";
import { Check, RefreshCw, Scale } from "lucide-react";
import type { DashboardPayload } from "@/lib/client-types";
import type { DietType, MealSlot } from "@/lib/types";

const SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  snack: "Evening Snack",
  dinner: "Dinner",
};

const DIET_LABELS: Record<DietType, string> = {
  veg: "Vegetarian",
  eggetarian: "Veg + Eggs",
  nonveg: "Non-Veg Included",
};

function isCompatibleDiet(tag: DietType, userDiet: DietType): boolean {
  if (userDiet === "veg") return tag === "veg";
  if (userDiet === "eggetarian") return tag === "veg" || tag === "eggetarian";
  return true;
}

export function MealsView({
  data,
  onRefresh,
}: {
  data: DashboardPayload;
  onRefresh: () => Promise<void>;
}) {
  const { profile, suggestedMeals, mealLogs, measurements } = data;
  const [busySlot, setBusySlot] = useState<string | null>(null);
  const [customSlot, setCustomSlot] = useState<MealSlot | null>(null);
  const [customTitle, setCustomTitle] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [weightKg, setWeightKg] = useState(String(profile.current_weight_kg));
  const [waistIn, setWaistIn] = useState(
    measurements[0]?.waist_in != null ? String(measurements[0].waist_in) : ""
  );
  const [thighIn, setThighIn] = useState(
    measurements[0]?.thigh_in != null ? String(measurements[0].thigh_in) : ""
  );
  const [savingCheckin, setSavingCheckin] = useState(false);

  async function switchDiet(diet: DietType) {
    setBusySlot("diet");
    setErrorMsg("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ diet_type: diet }),
      });
      if (!res.ok) {
        setErrorMsg("Could not update diet preference.");
        return;
      }
      await onRefresh();
    } finally {
      setBusySlot(null);
    }
  }

  async function actOnMeal(
    slot: MealSlot,
    action: "eat" | "swap" | "custom",
    title: string,
    dietTag: DietType,
    notes = ""
  ) {
    setBusySlot(slot);
    setErrorMsg("");
    try {
      const res = await fetch("/api/meals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          date: data.date,
          slot,
          meal_title: title,
          diet_tag: dietTag,
          notes,
        }),
      });
      if (!res.ok) {
        setErrorMsg("Could not update meal. Please retry.");
        return;
      }
      setCustomSlot(null);
      setCustomTitle("");
      await onRefresh();
    } finally {
      setBusySlot(null);
    }
  }

  async function saveCheckIn(e: React.FormEvent) {
    e.preventDefault();
    setSavingCheckin(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/measurements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: data.date,
          weight_kg: Number(weightKg) || profile.current_weight_kg,
          waist_in: waistIn ? Number(waistIn) : null,
          thigh_in: thighIn ? Number(thighIn) : null,
        }),
      });
      if (!res.ok) {
        setErrorMsg("Could not log check-in.");
        return;
      }
      await onRefresh();
    } finally {
      setSavingCheckin(false);
    }
  }

  const orderedSlots: MealSlot[] = ["breakfast", "lunch", "snack", "dinner"];

  // Sparkline points (chronological oldest -> newest)
  const chartPoints = [...measurements].slice(0, 8).reverse();
  const weights = chartPoints.map((m) => Number(m.weight_kg));
  const minW = weights.length ? Math.min(...weights) - 0.5 : 0;
  const maxW = weights.length ? Math.max(...weights) + 0.5 : 1;
  const spanW = Math.max(1, maxW - minW);
  const svgPoints = chartPoints
    .map((m, i) => {
      const x = chartPoints.length === 1 ? 120 : (i / (chartPoints.length - 1)) * 220 + 10;
      const y = 44 - ((Number(m.weight_kg) - minW) / spanW) * 34;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div className="animate-enter space-y-4">
      {errorMsg && (
        <p className="rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-[var(--accent)]">
          {errorMsg}
        </p>
      )}

      {/* Diet Selector Header */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.02em]">What Should I Eat?</h2>
          <p className="text-xs text-[var(--muted)]">
            Indian home food • Toggle Veg / Eggs / Non-Veg anytime
          </p>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {(["veg", "eggetarian", "nonveg"] as const).map((d) => (
            <button
              key={d}
              type="button"
              disabled={busySlot === "diet"}
              onClick={() => switchDiet(d)}
              className={`btn-press min-h-[38px] rounded-xl border px-2 text-xs font-medium ${
                profile.diet_type === d
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)]"
                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]"
              }`}
            >
              {DIET_LABELS[d]}
            </button>
          ))}
        </div>
      </section>

      {/* 4 Meal Slot Cards */}
      <section className="space-y-2.5">
        {orderedSlots.map((slot) => {
          const rawLogged = mealLogs.find((m) => m.slot === slot);
          const logged =
            rawLogged &&
            (rawLogged.status !== "planned" || isCompatibleDiet(rawLogged.diet_tag, profile.diet_type))
              ? rawLogged
              : undefined;
          const suggestion = suggestedMeals[slot];
          const displayTitle = logged?.meal_title ?? suggestion.title;
          const displayNote = logged?.notes || suggestion.portion_cue;
          const displayTag = logged?.diet_tag ?? suggestion.diet_tag;
          const isEaten = logged?.status === "eaten" || logged?.status === "custom";

          return (
            <div
              key={slot}
              className={`rounded-2xl border p-4 transition-colors ${
                isEaten
                  ? "border-[var(--sage)] bg-[var(--sage-soft)]"
                  : "border-[var(--border)] bg-[var(--card)]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      {SLOT_LABELS[slot]}
                    </span>
                    <span className="rounded-md bg-[var(--surface)] px-2 py-0.5 text-[10px] font-medium uppercase text-[var(--ink)]">
                      {displayTag}
                    </span>
                  </div>
                  <h3 className="mt-1 text-[15px] font-semibold">{displayTitle}</h3>
                  <p className="mt-1 text-xs text-[var(--muted)]">{displayNote}</p>
                </div>
                {isEaten && <Check className="h-5 w-5 shrink-0 text-[var(--sage)]" />}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busySlot === slot}
                  onClick={() => actOnMeal(slot, "eat", displayTitle, displayTag, displayNote)}
                  className={`btn-press min-h-[36px] rounded-lg px-3 text-xs font-medium ${
                    isEaten
                      ? "bg-[var(--sage)] text-white"
                      : "bg-[var(--ink)] text-white"
                  }`}
                >
                  {isEaten ? "Logged" : "Ate this"}
                </button>
                <button
                  type="button"
                  disabled={busySlot === slot}
                  onClick={() => actOnMeal(slot, "swap", displayTitle, displayTag)}
                  className="btn-press flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-medium"
                >
                  <RefreshCw className="h-3 w-3" />
                  Swap
                </button>
                <button
                  type="button"
                  onClick={() => setCustomSlot(customSlot === slot ? null : slot)}
                  className="btn-press min-h-[36px] rounded-lg px-2.5 text-xs text-[var(--muted)] hover:bg-[var(--bg)]"
                >
                  Ate else
                </button>
              </div>

              {customSlot === slot && (
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="e.g. 2 idli + sambar"
                    className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (customTitle.trim()) {
                        actOnMeal(slot, "custom", customTitle.trim(), profile.diet_type, "Custom meal");
                      }
                    }}
                    className="btn-press rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white"
                  >
                    Save
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Weekly Belly, Thigh & Weight Check-In */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
        <div className="flex items-center gap-2">
          <Scale className="h-4 w-4 text-[var(--accent)]" />
          <h3 className="text-base font-semibold">Weekly Body Check-In</h3>
        </div>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Log once a week—inches around waist &amp; thigh matter as much as scale weight.
        </p>

        <form onSubmit={saveCheckIn} className="mt-4 space-y-3">
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-[var(--muted)]">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--muted)]">Waist (in)</label>
              <input
                type="number"
                step="0.1"
                placeholder="31.5"
                value={waistIn}
                onChange={(e) => setWaistIn(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--muted)]">Thigh (in)</label>
              <input
                type="number"
                step="0.1"
                placeholder="22.0"
                value={thighIn}
                onChange={(e) => setThighIn(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingCheckin}
            className="btn-press min-h-[42px] w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--ink)]"
          >
            {savingCheckin ? "Saving..." : "Log Weekly Check-In"}
          </button>
        </form>

        {chartPoints.length >= 2 && (
          <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
            <div className="mb-1 flex items-center justify-between text-[11px] text-[var(--muted)]">
              <span>Weight Trend</span>
              <span className="font-mono-num">
                Goal: {profile.target_weight_kg} kg
              </span>
            </div>
            <svg viewBox="0 0 240 52" className="h-12 w-full" aria-label="Weight trend chart">
              <polyline
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={svgPoints}
              />
            </svg>
          </div>
        )}

        {measurements.length > 0 && (
          <div className="mt-4 space-y-1.5 border-t border-[var(--border)] pt-3">
            {measurements.slice(0, 4).map((m) => (
              <div key={m.id} className="font-mono-num flex items-center justify-between text-xs text-[var(--muted)]">
                <span>{m.date}</span>
                <span>
                  {m.weight_kg} kg
                  {m.waist_in ? ` • W ${m.waist_in}"` : ""}
                  {m.thigh_in ? ` • T ${m.thigh_in}"` : ""}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
