"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Dumbbell, Utensils, MessageCircleHeart, Settings2 } from "lucide-react";
import type { DashboardPayload } from "@/lib/client-types";
import { PasscodeGate } from "@/components/PasscodeGate";
import { OnboardingFlow } from "@/components/OnboardingFlow";
import { TodayView } from "@/components/TodayView";
import { WorkoutView } from "@/components/WorkoutView";
import { MealsView } from "@/components/MealsView";
import { CoachView } from "@/components/CoachView";
import { SettingsSheet } from "@/components/SettingsSheet";

type TabId = "today" | "workout" | "meals" | "coach";

export function AppShell() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("today");
  const [workoutLazy, setWorkoutLazy] = useState(false);
  const [coachStarter, setCoachStarter] = useState<string | undefined>(undefined);
  const [showSettings, setShowSettings] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoadError("");
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        setAuthChecked(true);
        return;
      }
      if (res.ok) {
        const payload = (await res.json()) as DashboardPayload;
        setData(payload);
        setAuthenticated(true);
      } else {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        setLoadError(errBody.error || `Server returned ${res.status}. Check Vercel env vars & Redeploy.`);
      }
    } catch {
      setLoadError("Could not reach server. Please retry.");
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadDashboard();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", loadDashboard);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", loadDashboard);
    };
  }, [loadDashboard]);

  if (!authChecked) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-[430px] items-center justify-center px-6">
        <p className="font-mono-num text-xs uppercase tracking-widest text-[var(--muted)]">
          Loading Kadam...
        </p>
      </main>
    );
  }

  if (loadError && !data) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="rounded-2xl border border-[var(--accent)] bg-[var(--card)] p-6">
          <p className="text-sm font-semibold text-[var(--accent)]">Setup / Server Error</p>
          <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">{loadError}</p>
          <button
            type="button"
            onClick={loadDashboard}
            className="btn-press mt-4 min-h-[42px] rounded-xl bg-[var(--accent)] px-5 text-xs font-medium text-white"
          >
            Retry
          </button>
        </div>
      </main>
    );
  }

  if (!authenticated || !data) {
    return <PasscodeGate onUnlocked={loadDashboard} />;
  }

  if (!data.profile.onboarded) {
    return <OnboardingFlow profile={data.profile} onComplete={loadDashboard} />;
  }

  const tabs: Array<{ id: TabId; label: string; Icon: typeof CalendarDays }> = [
    { id: "today", label: "Today", Icon: CalendarDays },
    { id: "workout", label: "Workout", Icon: Dumbbell },
    { id: "meals", label: "Meals", Icon: Utensils },
    { id: "coach", label: "Coach", Icon: MessageCircleHeart },
  ];

  return (
    <div className="mx-auto min-h-dvh max-w-[430px] pb-[calc(env(safe-area-inset-bottom)+84px)]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg)]/95 px-5 py-3.5 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
          <span className="text-base font-semibold tracking-tight">Kadam</span>
        </div>
        <button
          type="button"
          onClick={() => setShowSettings(true)}
          className="btn-press flex h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 text-xs font-medium text-[var(--ink)]"
          aria-label="Open iPhone setup and profile"
        >
          <Settings2 className="h-3.5 w-3.5 text-[var(--accent)]" />
          iPhone Setup
        </button>
      </header>

      {/* Main Content */}
      <main className="px-5 pt-4">
        {activeTab === "today" && (
          <TodayView
            data={data}
            onRefresh={loadDashboard}
            onOpenWorkout={(lazyMode) => {
              setWorkoutLazy(Boolean(lazyMode));
              setActiveTab("workout");
            }}
            onOpenCoach={(starter) => {
              setCoachStarter(starter);
              setActiveTab("coach");
            }}
          />
        )}
        {activeTab === "workout" && (
          <WorkoutView
            data={data}
            initialLazyMode={workoutLazy}
            onRefresh={loadDashboard}
          />
        )}
        {activeTab === "meals" && <MealsView data={data} onRefresh={loadDashboard} />}
        {activeTab === "coach" && (
          <CoachView
            data={data}
            initialPrompt={coachStarter}
            onClearInitialPrompt={() => setCoachStarter(undefined)}
          />
        )}
      </main>

      {/* Bottom Tab Navigation */}
      <nav
        aria-label="Primary"
        className="fixed bottom-0 left-1/2 z-40 w-full max-w-[430px] -translate-x-1/2 border-t border-[var(--border)] bg-[var(--card)]/95 px-3 pt-2 pb-[calc(env(safe-area-inset-bottom)+10px)] backdrop-blur-sm"
      >
        <div className="grid grid-cols-4 gap-1">
          {tabs.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`btn-press flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium ${
                  active ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-[var(--muted)]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {showSettings && (
        <SettingsSheet
          data={data}
          onClose={() => setShowSettings(false)}
          onRefresh={loadDashboard}
          onLoggedOut={() => {
            setShowSettings(false);
            setAuthenticated(false);
            setData(null);
          }}
        />
      )}
    </div>
  );
}
