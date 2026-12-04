import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createLocalStore } from "@/lib/db";

describe("local JSON store", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kadam-db-"));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("persists profile updates, daily logs, meals, measurements, and chat messages", async () => {
    const storePath = path.join(tmpDir, "store.json");
    const store = createLocalStore(storePath);

    const p0 = await store.getProfile();
    expect(p0.step_goal).toBe(10000);

    const p1 = await store.updateProfile({ name: "Meera", diet_type: "eggetarian", onboarded: true });
    expect(p1.name).toBe("Meera");
    expect(p1.diet_type).toBe("eggetarian");

    await store.upsertDailyLog("2026-12-05", { steps: 6400, steps_source: "shortcut", water_glasses: 5 });
    const log = await store.getDailyLog("2026-12-05");
    expect(log?.steps).toBe(6400);
    expect(log?.water_glasses).toBe(5);

    await store.upsertMealLog({
      date: "2026-12-05",
      slot: "breakfast",
      meal_title: "2 Boiled Eggs + Besan Chilla",
      diet_tag: "eggetarian",
      status: "eaten",
      notes: "",
    });
    const meals = await store.getMealLogs("2026-12-05");
    expect(meals).toHaveLength(1);
    expect(meals[0].status).toBe("eaten");

    await store.addMeasurement({ date: "2026-12-05", weight_kg: 65.4, waist_in: 31.5, thigh_in: 22.0, note: "Week 1" });
    const measurements = await store.getMeasurements();
    expect(measurements).toHaveLength(1);
    expect(measurements[0].waist_in).toBe(31.5);

    await store.addChatMessage("user", "Hello coach");
    const chats = await store.getChatMessages();
    expect(chats).toHaveLength(1);
    expect(chats[0].content).toBe("Hello coach");
  });
});
