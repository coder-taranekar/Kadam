"use client";

import { useEffect, useState } from "react";
import { X, Bell, Smartphone, Copy, Check, LogOut } from "lucide-react";
import type { DashboardPayload } from "@/lib/client-types";
import type { DietType, FitnessLevel, LanguageMode } from "@/lib/types";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function SettingsSheet({
  data,
  onClose,
  onRefresh,
  onLoggedOut,
}: {
  data: DashboardPayload;
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onLoggedOut: () => void;
}) {
  const { profile, todayLog } = data;
  const [name, setName] = useState(profile.name);
  const [targetWeight, setTargetWeight] = useState(String(profile.target_weight_kg));
  const [stepGoal, setStepGoal] = useState(String(profile.step_goal));
  const [waterGoal, setWaterGoal] = useState(String(profile.water_goal_glasses));
  const [dietType, setDietType] = useState<DietType>(profile.diet_type);
  const [dislikesText, setDislikesText] = useState(profile.dislikes.join(", "));
  const [fitnessLevel, setFitnessLevel] = useState<FitnessLevel>(profile.fitness_level);
  const [languageMode, setLanguageMode] = useState<LanguageMode>(profile.language_mode);
  const [startHour, setStartHour] = useState(profile.reminder_start_hour);
  const [endHour, setEndHour] = useState(profile.reminder_end_hour);
  const [intervalMins, setIntervalMins] = useState(profile.reminder_interval_mins);
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState("");
  const [pushMsg, setPushMsg] = useState("");
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [syncUrl, setSyncUrl] = useState("/api/steps/sync");

  useEffect(() => {
    setSyncUrl(`${window.location.origin}/api/steps/sync`);
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);
  }, []);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveErr("");
    try {
      const dislikes = dislikesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || "Friend",
          target_weight_kg: Number(targetWeight) || profile.target_weight_kg,
          step_goal: Number(stepGoal) || 10000,
          water_goal_glasses: Number(waterGoal) || 10,
          diet_type: dietType,
          dislikes,
          fitness_level: fitnessLevel,
          language_mode: languageMode,
          reminder_start_hour: startHour,
          reminder_end_hour: endHour,
          reminder_interval_mins: intervalMins,
        }),
      });
      if (!res.ok) {
        setSaveErr("Could not save settings. Please try again.");
        return;
      }
      await onRefresh();
      onClose();
    } catch {
      setSaveErr("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  async function enablePush() {
    setPushMsg("");
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!publicKey) {
      setPushMsg("Add NEXT_PUBLIC_VAPID_PUBLIC_KEY & VAPID_PRIVATE_KEY in Vercel/env first.");
      return;
    }
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
      setPushMsg("On iPhone, tap Share → Add to Home Screen first, then open from Home Screen.");
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setPushMsg("Notification permission was not granted.");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      if (!reg.pushManager) {
        setPushMsg("Open the app from your iPhone Home Screen to enable Web Push.");
        return;
      }
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as BufferSource,
      });
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (res.ok) {
        setPushMsg("Subscribed! Water reminders are active.");
        await onRefresh();
      } else {
        setPushMsg("Could not save subscription.");
      }
    } catch (err) {
      setPushMsg(err instanceof Error ? err.message : "Could not enable iPhone notifications.");
    }
  }

  async function sendTestPush() {
    setPushMsg("");
    try {
      const res = await fetch("/api/push/test", { method: "POST" });
      const body = (await res.json().catch(() => ({}))) as { sent?: number; error?: string };
      if (res.ok) {
        setPushMsg(`Sent test notification (${body.sent ?? 1}).`);
      } else {
        setPushMsg(body.error || "Test failed.");
      }
    } catch {
      setPushMsg("Network error while sending test.");
    }
  }

  async function copySyncUrl() {
    await navigator.clipboard.writeText(syncUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  }

  async function logout() {
    await fetch("/api/auth", { method: "DELETE" });
    onLoggedOut();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#2c2325]/40 sm:items-center">
      <div className="max-h-[92dvh] w-full max-w-[430px] overflow-y-auto rounded-t-3xl border border-[var(--border)] bg-[var(--bg)] p-5 pb-10 sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h2 className="text-lg font-semibold">iPhone Setup &amp; Profile</h2>
          <button
            type="button"
            onClick={onClose}
            className="btn-press flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--card)]"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* iPhone Install Check */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              <Smartphone className="h-3.5 w-3.5 text-[var(--accent)]" />
              iPhone Home Screen App
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink)]">
              {isStandalone
                ? "Running in standalone iPhone PWA mode — notifications supported."
                : "In Safari on iPhone, tap Share (square with arrow) → Add to Home Screen so water reminders can wake your phone."}
            </p>
          </div>

          {/* Web Push Reminders */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                <Bell className="h-3.5 w-3.5 text-[var(--water)]" />
                Water Reminders ({data.pushSubscribedCount} active)
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={enablePush}
                className="btn-press min-h-[40px] flex-1 rounded-xl bg-[var(--water)] px-3 text-xs font-medium text-white"
              >
                Enable Reminders
              </button>
              <button
                type="button"
                onClick={sendTestPush}
                className="btn-press min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-medium"
              >
                Send Test
              </button>
            </div>
            {pushMsg && <p className="mt-2 text-xs text-[var(--muted)]">{pushMsg}</p>}
          </div>

          {/* Apple Health Step Sync Setup */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                Apple Health Step Auto-Sync
              </span>
              <span className="font-mono-num text-[11px] text-[var(--sage)]">
                {todayLog.steps_synced_at
                  ? `Last: ${new Date(todayLog.steps_synced_at).toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })}`
                  : data.shortcutConfigured
                    ? "Ready"
                    : "Set STEPS_SYNC_TOKEN"}
              </span>
            </div>
            <ol className="mt-2 list-inside list-decimal space-y-1 text-xs leading-relaxed text-[var(--muted)]">
              <li>Open iPhone <strong>Shortcuts</strong> → New Shortcut.</li>
              <li>Add <strong>Find Health Samples</strong> (Type: Steps, Start Date: is Today).</li>
              <li>Add <strong>Calculate Statistics</strong> (Sum) or pass count.</li>
              <li>Add <strong>Get Contents of URL</strong> (POST JSON <code>{`{"steps": [Sum]}`}</code> with header <code>Authorization: Bearer YOUR_SYNC_TOKEN</code>).</li>
              <li>Add an Automation (e.g. 12 PM, 5 PM, 9 PM) to run it silently.</li>
            </ol>
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2">
              <code className="font-mono-num flex-1 truncate text-[11px] text-[var(--ink)]">
                {syncUrl}
              </code>
              <button
                type="button"
                onClick={copySyncUrl}
                className="btn-press flex items-center gap-1 rounded-lg bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium"
              >
                {copiedUrl ? <Check className="h-3 w-3 text-[var(--sage)]" /> : <Copy className="h-3 w-3" />}
                {copiedUrl ? "Copied" : "Copy"}
              </button>
            </div>
          </div>

          {/* Profile Form */}
          <form onSubmit={saveSettings} className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Preferences
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-[var(--muted)]">Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--muted)]">Goal Weight (kg)</label>
                <input
                  type="number"
                  step="0.5"
                  value={targetWeight}
                  onChange={(e) => setTargetWeight(e.target.value)}
                  className="font-mono-num mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--muted)]">Step Goal</label>
                <input
                  type="number"
                  value={stepGoal}
                  onChange={(e) => setStepGoal(e.target.value)}
                  className="font-mono-num mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--muted)]">Water (glasses)</label>
                <input
                  type="number"
                  value={waterGoal}
                  onChange={(e) => setWaterGoal(e.target.value)}
                  className="font-mono-num mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-[var(--muted)]">Start Hour</label>
                <select
                  value={startHour}
                  onChange={(e) => setStartHour(Number(e.target.value))}
                  className="font-mono-num mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-xs outline-none"
                >
                  {[6, 7, 8, 9, 10, 11].map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, "0")}:00
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-[var(--muted)]">Sleep Cut-Off</label>
                <select
                  value={endHour}
                  onChange={(e) => setEndHour(Number(e.target.value))}
                  className="font-mono-num mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-xs outline-none"
                >
                  {[20, 21, 22, 23].map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, "0")}:00
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-[var(--muted)]">Interval</label>
                <select
                  value={intervalMins}
                  onChange={(e) => setIntervalMins(Number(e.target.value))}
                  className="font-mono-num mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-xs outline-none"
                >
                  <option value={60}>60m</option>
                  <option value={90}>90m</option>
                  <option value={120}>120m</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-[var(--muted)]">Diet</label>
                <select
                  value={dietType}
                  onChange={(e) => setDietType(e.target.value as DietType)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-xs outline-none"
                >
                  <option value="veg">Pure Veg</option>
                  <option value="eggetarian">Veg + Eggs</option>
                  <option value="nonveg">Non-Veg</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] text-[var(--muted)]">Level</label>
                <select
                  value={fitnessLevel}
                  onChange={(e) => setFitnessLevel(e.target.value as FitnessLevel)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-xs outline-none"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] text-[var(--muted)]">Coach</label>
                <select
                  value={languageMode}
                  onChange={(e) => setLanguageMode(e.target.value as LanguageMode)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-xs outline-none"
                >
                  <option value="hinglish">Hinglish</option>
                  <option value="english">English</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] text-[var(--muted)]">Dislikes / Avoid (comma separated)</label>
              <input
                type="text"
                value={dislikesText}
                onChange={(e) => setDislikesText(e.target.value)}
                placeholder="e.g. paneer, fish"
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs outline-none"
              />
            </div>

            {saveErr && <p className="text-xs font-medium text-[var(--accent)]">{saveErr}</p>}

            <button
              type="submit"
              disabled={saving}
              className="btn-press min-h-[44px] w-full rounded-xl bg-[var(--accent)] text-sm font-medium text-white"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>

          <button
            type="button"
            onClick={logout}
            className="btn-press flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] text-xs font-medium text-[var(--muted)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Lock App
          </button>
        </div>
      </div>
    </div>
  );
}
