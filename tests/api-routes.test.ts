import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

let mockSessionToken: string | undefined;

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (name === "kadam_session" && mockSessionToken ? { value: mockSessionToken } : undefined),
  }),
}));

describe("API route handlers", () => {
  let tmpDir: string;
  const prevEnv = { ...process.env };

  beforeEach(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kadam-api-"));
    process.env.LOCAL_STORE_PATH = path.join(tmpDir, "store.json");
    process.env.APP_PASSCODE = "9999";
    process.env.SESSION_SECRET = "api-test-session-secret-123456";
    process.env.STEPS_SYNC_TOKEN = "shortcut-token-xyz";
    process.env.CRON_SECRET = "cron-secret-xyz";
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.LLM_API_KEY;
    mockSessionToken = undefined;
    vi.resetModules();
  });

  afterEach(() => {
    process.env = { ...prevEnv };
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("rejects unauthenticated requests and wrong passcodes with 401", async () => {
    const authRoute = await import("@/app/api/auth/route");
    const waterRoute = await import("@/app/api/water/route");
    const stepsSyncRoute = await import("@/app/api/steps/sync/route");
    const dispatchRoute = await import("@/app/api/reminders/dispatch/route");

    const badLogin = await authRoute.POST(
      new Request("http://localhost/api/auth", {
        method: "POST",
        body: JSON.stringify({ passcode: "0000" }),
      })
    );
    expect(badLogin.status).toBe(401);

    const noCookieWater = await waterRoute.POST(
      new Request("http://localhost/api/water", { method: "POST", body: JSON.stringify({ delta: 1 }) })
    );
    expect(noCookieWater.status).toBe(401);

    const badSync = await stepsSyncRoute.POST(
      new Request("http://localhost/api/steps/sync", {
        method: "POST",
        headers: { Authorization: "Bearer wrong" },
        body: JSON.stringify({ steps: 5000 }),
      })
    );
    expect(badSync.status).toBe(401);

    const badCron = await dispatchRoute.GET(
      new Request("http://localhost/api/reminders/dispatch", {
        headers: { Authorization: "Bearer wrong" },
      })
    );
    expect(badCron.status).toBe(401);
  });

  it("handles valid auth, Apple Shortcuts step sync, water, lazy workout, meals, and chat", async () => {
    const { createSessionCookieValue } = await import("@/lib/auth");
    mockSessionToken = createSessionCookieValue();

    const stepsSyncRoute = await import("@/app/api/steps/sync/route");
    const waterRoute = await import("@/app/api/water/route");
    const workoutCompleteRoute = await import("@/app/api/workouts/complete/route");
    const mealsRoute = await import("@/app/api/meals/route");
    const chatRoute = await import("@/app/api/chat/route");
    const dashboardRoute = await import("@/app/api/dashboard/route");

    const syncRes = await stepsSyncRoute.POST(
      new Request("http://localhost/api/steps/sync", {
        method: "POST",
        headers: { Authorization: "Bearer shortcut-token-xyz", "Content-Type": "application/json" },
        body: JSON.stringify({ steps: 7450, date: "2026-12-05" }),
      })
    );
    expect(syncRes.status).toBe(200);
    const syncBody = await syncRes.json();
    expect(syncBody.log.steps).toBe(7450);

    // Regression guard: lower shortcut reading should not overwrite 7450
    const lowerSync = await stepsSyncRoute.POST(
      new Request("http://localhost/api/steps/sync", {
        method: "POST",
        headers: { "x-sync-token": "shortcut-token-xyz", "Content-Type": "application/json" },
        body: JSON.stringify({ steps: 3200, date: "2026-12-05" }),
      })
    );
    expect((await lowerSync.json()).log.steps).toBe(7450);

    const waterRes = await waterRoute.POST(
      new Request("http://localhost/api/water", {
        method: "POST",
        body: JSON.stringify({ delta: 1, date: "2026-12-05" }),
      })
    );
    expect(waterRes.status).toBe(200);
    expect((await waterRes.json()).log.water_glasses).toBe(1);

    const workoutRes = await workoutCompleteRoute.POST(
      new Request("http://localhost/api/workouts/complete", {
        method: "POST",
        body: JSON.stringify({
          date: "2026-12-05",
          plan_title: "5-Min Lazy-Day Rescue",
          mode: "lazy",
          completed_exercises: ["lazy-march", "lazy-bridges"],
          duration_mins: 5,
        }),
      })
    );
    expect(workoutRes.status).toBe(200);
    expect((await workoutRes.json()).log.workout_status).toBe("lazy_completed");

    const mealRes = await mealsRoute.POST(
      new Request("http://localhost/api/meals", {
        method: "POST",
        body: JSON.stringify({
          action: "eat",
          date: "2026-12-05",
          slot: "breakfast",
          meal_title: "2 Moong Dal Chillas + Mint Chutney",
          diet_tag: "veg",
        }),
      })
    );
    expect(mealRes.status).toBe(200);
    expect((await mealRes.json()).meal.status).toBe("eaten");

    const chatRes = await chatRoute.POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        body: JSON.stringify({ message: "Feeling very lazy today" }),
      })
    );
    expect(chatRes.status).toBe(200);
    const chatBody = await chatRes.json();
    expect(chatBody.reply.content.length).toBeGreaterThan(10);

    const dashRes = await dashboardRoute.GET(new Request("http://localhost/api/dashboard?date=2026-12-05"));
    expect(dashRes.status).toBe(200);
    const dashBody = await dashRes.json();
    expect(dashBody.todayLog.steps).toBe(7450);
    expect(dashBody.streak.currentStreak).toBeGreaterThanOrEqual(1);
  });

  it("clears incompatible planned meal swaps when switching diet_type to veg", async () => {
    const { createSessionCookieValue } = await import("@/lib/auth");
    mockSessionToken = createSessionCookieValue();

    const profileRoute = await import("@/app/api/profile/route");
    const mealsRoute = await import("@/app/api/meals/route");
    const dashboardRoute = await import("@/app/api/dashboard/route");

    // Start as nonveg and swap dinner to nonveg planned meal
    await profileRoute.PATCH(
      new Request("http://localhost/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ diet_type: "nonveg" }),
      })
    );
    await mealsRoute.POST(
      new Request("http://localhost/api/meals", {
        method: "POST",
        body: JSON.stringify({
          action: "swap",
          date: "2026-12-05",
          slot: "dinner",
          meal_title: "Moong Dal Vegetable Khichdi + Curd",
        }),
      })
    );

    // Switch back to Pure Veg -> planned nonveg dinner must be cleared
    await profileRoute.PATCH(
      new Request("http://localhost/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ diet_type: "veg" }),
      })
    );

    const dashRes = await dashboardRoute.GET(new Request("http://localhost/api/dashboard?date=2026-12-05"));
    const dash = await dashRes.json();
    const plannedDinner = dash.mealLogs.find((m: { slot: string }) => m.slot === "dinner");
    expect(plannedDinner).toBeUndefined();
    expect(dash.suggestedMeals.dinner.diet_tag).toBe("veg");
  });

  it("reports non-sensitive config booleans and DB readiness on /api/health", async () => {
    const healthRoute = await import("@/app/api/health/route");
    const res = await healthRoute.GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.config.hasAppPasscode).toBe(true);
    expect(body.config.hasSessionSecret).toBe(true);
    expect(JSON.stringify(body)).not.toContain("9999");
    expect(JSON.stringify(body)).not.toContain("api-test-session-secret");
  });
});
