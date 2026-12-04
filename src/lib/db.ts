import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  ChatMessage,
  DailyLog,
  MealLog,
  MealSlot,
  MeasurementLog,
  PushSubscriptionRecord,
  UserProfile,
  WorkoutPlanDay,
  WorkoutSession,
} from "@/lib/types";
import { getDefaultPlanForLevel } from "@/lib/catalog";
import { mergeSyncedSteps } from "@/lib/fitness-logic";

export interface FitnessStore {
  getProfile(): Promise<UserProfile>;
  updateProfile(patch: Partial<UserProfile>): Promise<UserProfile>;
  getDailyLog(date: string): Promise<DailyLog | null>;
  upsertDailyLog(date: string, patch: Partial<DailyLog>): Promise<DailyLog>;
  syncDailySteps(date: string, incomingSteps: number, source: "shortcut" | "manual_add" | "manual_set"): Promise<DailyLog>;
  listRecentLogs(limit?: number): Promise<DailyLog[]>;
  getWorkoutPlans(): Promise<WorkoutPlanDay[]>;
  saveWorkoutPlans(days: WorkoutPlanDay[]): Promise<WorkoutPlanDay[]>;
  logWorkoutSession(session: Omit<WorkoutSession, "id" | "completed_at">): Promise<WorkoutSession>;
  getMealLogs(date: string): Promise<MealLog[]>;
  upsertMealLog(entry: Omit<MealLog, "id" | "logged_at">): Promise<MealLog>;
  clearPlannedMealLogs(date: string): Promise<void>;
  getMeasurements(limit?: number): Promise<MeasurementLog[]>;
  addMeasurement(entry: Omit<MeasurementLog, "id" | "created_at">): Promise<MeasurementLog>;
  getPushSubscriptions(): Promise<PushSubscriptionRecord[]>;
  savePushSubscription(sub: Omit<PushSubscriptionRecord, "id" | "created_at" | "last_notified_at">): Promise<PushSubscriptionRecord>;
  deletePushSubscription(endpoint: string): Promise<void>;
  markPushNotified(endpoint: string, isoTimestamp: string): Promise<void>;
  getChatMessages(limit?: number): Promise<ChatMessage[]>;
  addChatMessage(role: "user" | "assistant", content: string): Promise<ChatMessage>;
}

function defaultProfile(): UserProfile {
  return {
    id: 1,
    onboarded: false,
    name: "Friend",
    height_cm: 162,
    start_weight_kg: 68,
    current_weight_kg: 68,
    target_weight_kg: 58,
    diet_type: "veg",
    dislikes: [],
    fitness_level: "beginner",
    language_mode: "hinglish",
    step_goal: 10000,
    water_goal_glasses: 10,
    reminder_start_hour: 8,
    reminder_end_hour: 22,
    reminder_interval_mins: 90,
    timezone: "Asia/Kolkata",
    grace_freezes_remaining: 1,
    updated_at: new Date().toISOString(),
  };
}

interface LocalDbData {
  profile: UserProfile;
  dailyLogs: Record<string, DailyLog>;
  workoutPlans: WorkoutPlanDay[];
  workoutSessions: WorkoutSession[];
  mealLogs: MealLog[];
  measurements: MeasurementLog[];
  pushSubscriptions: PushSubscriptionRecord[];
  chatMessages: ChatMessage[];
}

export function createLocalStore(filePath: string): FitnessStore {
  function readDb(): LocalDbData {
    if (!fs.existsSync(filePath)) {
      const initial: LocalDbData = {
        profile: defaultProfile(),
        dailyLogs: {},
        workoutPlans: getDefaultPlanForLevel("beginner"),
        workoutSessions: [],
        mealLogs: [],
        measurements: [],
        pushSubscriptions: [],
        chatMessages: [],
      };
      writeDb(initial);
      return initial;
    }
    const raw = fs.readFileSync(filePath, "utf8");
    return JSON.parse(raw) as LocalDbData;
  }

  function writeDb(data: LocalDbData): void {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.${crypto.randomUUID()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tmp, filePath);
  }

  return {
    async getProfile() {
      return readDb().profile;
    },
    async updateProfile(patch) {
      const db = readDb();
      db.profile = { ...db.profile, ...patch, id: 1, updated_at: new Date().toISOString() };
      writeDb(db);
      return db.profile;
    },
    async getDailyLog(date) {
      return readDb().dailyLogs[date] ?? null;
    },
    async upsertDailyLog(date, patch) {
      const db = readDb();
      const existing: DailyLog = db.dailyLogs[date] ?? {
        date,
        steps: 0,
        steps_source: "manual",
        steps_synced_at: null,
        water_glasses: 0,
        last_water_at: null,
        energy_mood: null,
        workout_status: "pending",
        streak_protected: false,
        updated_at: new Date().toISOString(),
      };
      db.dailyLogs[date] = { ...existing, ...patch, date, updated_at: new Date().toISOString() };
      writeDb(db);
      return db.dailyLogs[date];
    },
    async syncDailySteps(date, incomingSteps, source) {
      const existing = await this.getDailyLog(date);
      const merged = mergeSyncedSteps(existing?.steps ?? 0, incomingSteps, source);
      return this.upsertDailyLog(date, {
        steps: merged,
        steps_source: source === "shortcut" ? "shortcut" : "manual",
        ...(source === "shortcut" ? { steps_synced_at: new Date().toISOString() } : {}),
      });
    },
    async listRecentLogs(limit = 30) {
      const logs = Object.values(readDb().dailyLogs);
      return logs.sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
    },
    async getWorkoutPlans() {
      const db = readDb();
      if (!db.workoutPlans.length) {
        db.workoutPlans = getDefaultPlanForLevel(db.profile.fitness_level);
        writeDb(db);
      }
      return [...db.workoutPlans].sort((a, b) => a.day_index - b.day_index);
    },
    async saveWorkoutPlans(days) {
      const db = readDb();
      db.workoutPlans = days;
      writeDb(db);
      return days;
    },
    async logWorkoutSession(session) {
      const db = readDb();
      const record: WorkoutSession = {
        ...session,
        id: crypto.randomUUID(),
        completed_at: new Date().toISOString(),
      };
      db.workoutSessions.push(record);
      writeDb(db);
      return record;
    },
    async getMealLogs(date) {
      return readDb().mealLogs.filter((m) => m.date === date);
    },
    async upsertMealLog(entry) {
      const db = readDb();
      const idx = db.mealLogs.findIndex((m) => m.date === entry.date && m.slot === entry.slot);
      const record: MealLog = {
        ...entry,
        id: idx >= 0 ? db.mealLogs[idx].id : crypto.randomUUID(),
        logged_at: new Date().toISOString(),
      };
      if (idx >= 0) db.mealLogs[idx] = record;
      else db.mealLogs.push(record);
      writeDb(db);
      return record;
    },
    async clearPlannedMealLogs(date) {
      const db = readDb();
      db.mealLogs = db.mealLogs.filter((m) => !(m.date === date && m.status === "planned"));
      writeDb(db);
    },
    async getMeasurements(limit = 24) {
      return [...readDb().measurements]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, limit);
    },
    async addMeasurement(entry) {
      const db = readDb();
      const record: MeasurementLog = {
        ...entry,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
      };
      db.measurements.push(record);
      db.profile = { ...db.profile, current_weight_kg: entry.weight_kg, updated_at: new Date().toISOString() };
      writeDb(db);
      return record;
    },
    async getPushSubscriptions() {
      return readDb().pushSubscriptions;
    },
    async savePushSubscription(sub) {
      const db = readDb();
      const idx = db.pushSubscriptions.findIndex((s) => s.endpoint === sub.endpoint);
      const record: PushSubscriptionRecord = {
        ...sub,
        id: idx >= 0 ? db.pushSubscriptions[idx].id : crypto.randomUUID(),
        last_notified_at: idx >= 0 ? db.pushSubscriptions[idx].last_notified_at : null,
        created_at: idx >= 0 ? db.pushSubscriptions[idx].created_at : new Date().toISOString(),
      };
      if (idx >= 0) db.pushSubscriptions[idx] = record;
      else db.pushSubscriptions.push(record);
      writeDb(db);
      return record;
    },
    async deletePushSubscription(endpoint) {
      const db = readDb();
      db.pushSubscriptions = db.pushSubscriptions.filter((s) => s.endpoint !== endpoint);
      writeDb(db);
    },
    async markPushNotified(endpoint, isoTimestamp) {
      const db = readDb();
      db.pushSubscriptions = db.pushSubscriptions.map((s) =>
        s.endpoint === endpoint ? { ...s, last_notified_at: isoTimestamp } : s
      );
      writeDb(db);
    },
    async getChatMessages(limit = 40) {
      const msgs = readDb().chatMessages;
      return msgs.slice(-limit);
    },
    async addChatMessage(role, content) {
      const db = readDb();
      const record: ChatMessage = {
        id: crypto.randomUUID(),
        role,
        content,
        created_at: new Date().toISOString(),
      };
      db.chatMessages.push(record);
      writeDb(db);
      return record;
    },
  };
}

function createSupabaseStore(client: SupabaseClient): FitnessStore {
  return {
    async getProfile() {
      const { data, error } = await client.from("user_profile").select("*").eq("id", 1).maybeSingle();
      if (error) throw error;
      if (data) return data as UserProfile;
      const fallback = defaultProfile();
      const { data: inserted, error: insErr } = await client
        .from("user_profile")
        .upsert(fallback, { onConflict: "id" })
        .select("*")
        .single();
      if (insErr) throw insErr;
      return inserted as UserProfile;
    },
    async updateProfile(patch) {
      const { data, error } = await client
        .from("user_profile")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("id", 1)
        .select("*")
        .single();
      if (error) throw error;
      return data as UserProfile;
    },
    async getDailyLog(date) {
      const { data, error } = await client.from("daily_logs").select("*").eq("date", date).maybeSingle();
      if (error) throw error;
      return (data as DailyLog | null) ?? null;
    },
    async upsertDailyLog(date, patch) {
      const nowIso = new Date().toISOString();
      const existing = await this.getDailyLog(date);
      if (existing) {
        if (Object.keys(patch).length === 0) return existing;
        const { data, error } = await client
          .from("daily_logs")
          .update({ ...patch, updated_at: nowIso })
          .eq("date", date)
          .select("*")
          .single();
        if (error) throw error;
        return data as DailyLog;
      }

      const fresh: DailyLog = {
        date,
        steps: 0,
        steps_source: "manual",
        steps_synced_at: null,
        water_glasses: 0,
        last_water_at: null,
        energy_mood: null,
        workout_status: "pending",
        streak_protected: false,
        ...patch,
        updated_at: nowIso,
      };
      const { data, error } = await client.from("daily_logs").insert(fresh).select("*").single();
      if (!error) return data as DailyLog;
      // Handle concurrent first-of-day insert cleanly by updating only the patched columns.
      if (error.code === "23505") {
        const { data: updated, error: updErr } = await client
          .from("daily_logs")
          .update({ ...patch, updated_at: nowIso })
          .eq("date", date)
          .select("*")
          .single();
        if (updErr) throw updErr;
        return updated as DailyLog;
      }
      throw error;
    },
    async syncDailySteps(date, incomingSteps, source) {
      const { data, error } = await client.rpc("sync_daily_steps", {
        p_date: date,
        p_steps: Math.round(incomingSteps),
        p_source: source,
      });
      if (!error && data) return data as DailyLog;
      // Fallback when DB function isn't migrated yet
      const existing = await this.getDailyLog(date);
      const merged = mergeSyncedSteps(existing?.steps ?? 0, incomingSteps, source);
      return this.upsertDailyLog(date, {
        steps: merged,
        steps_source: source === "shortcut" ? "shortcut" : "manual",
        ...(source === "shortcut" ? { steps_synced_at: new Date().toISOString() } : {}),
      });
    },
    async listRecentLogs(limit = 30) {
      const { data, error } = await client
        .from("daily_logs")
        .select("*")
        .order("date", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data as DailyLog[]) ?? [];
    },
    async getWorkoutPlans() {
      const { data, error } = await client.from("workout_plans").select("*").order("day_index", { ascending: true });
      if (error) throw error;
      if (data && data.length > 0) return data as WorkoutPlanDay[];
      const profile = await this.getProfile();
      const defaults = getDefaultPlanForLevel(profile.fitness_level);
      const { error: upErr } = await client.from("workout_plans").upsert(defaults);
      if (upErr) throw upErr;
      return defaults;
    },
    async saveWorkoutPlans(days) {
      const { data, error } = await client.from("workout_plans").upsert(days).select("*");
      if (error) throw error;
      return (data as WorkoutPlanDay[]).sort((a, b) => a.day_index - b.day_index);
    },
    async logWorkoutSession(session) {
      const { data, error } = await client
        .from("workout_sessions")
        .insert({ ...session, completed_at: new Date().toISOString() })
        .select("*")
        .single();
      if (error) throw error;
      return data as WorkoutSession;
    },
    async getMealLogs(date) {
      const { data, error } = await client.from("meal_logs").select("*").eq("date", date);
      if (error) throw error;
      return (data as MealLog[]) ?? [];
    },
    async upsertMealLog(entry: { date: string; slot: MealSlot; meal_title: string; diet_tag: UserProfile["diet_type"]; status: MealLog["status"]; notes: string }) {
      const { data, error } = await client
        .from("meal_logs")
        .upsert({ ...entry, logged_at: new Date().toISOString() }, { onConflict: "date,slot" })
        .select("*")
        .single();
      if (error) throw error;
      return data as MealLog;
    },
    async clearPlannedMealLogs(date) {
      const { error } = await client
        .from("meal_logs")
        .delete()
        .eq("date", date)
        .eq("status", "planned");
      if (error) throw error;
    },
    async getMeasurements(limit = 24) {
      const { data, error } = await client
        .from("measurement_logs")
        .select("*")
        .order("date", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data as MeasurementLog[]) ?? [];
    },
    async addMeasurement(entry) {
      const { data, error } = await client.from("measurement_logs").insert(entry).select("*").single();
      if (error) throw error;
      await this.updateProfile({ current_weight_kg: entry.weight_kg });
      return data as MeasurementLog;
    },
    async getPushSubscriptions() {
      const { data, error } = await client.from("push_subscriptions").select("*");
      if (error) throw error;
      return (data as PushSubscriptionRecord[]) ?? [];
    },
    async savePushSubscription(sub) {
      const { data, error } = await client
        .from("push_subscriptions")
        .upsert(sub, { onConflict: "endpoint" })
        .select("*")
        .single();
      if (error) throw error;
      return data as PushSubscriptionRecord;
    },
    async deletePushSubscription(endpoint) {
      await client.from("push_subscriptions").delete().eq("endpoint", endpoint);
    },
    async markPushNotified(endpoint, isoTimestamp) {
      await client
        .from("push_subscriptions")
        .update({ last_notified_at: isoTimestamp })
        .eq("endpoint", endpoint);
    },
    async getChatMessages(limit = 40) {
      const { data, error } = await client
        .from("chat_messages")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return ((data as ChatMessage[]) ?? []).reverse();
    },
    async addChatMessage(role, content) {
      const { data, error } = await client
        .from("chat_messages")
        .insert({ role, content })
        .select("*")
        .single();
      if (error) throw error;
      return data as ChatMessage;
    },
  };
}

let cachedStore: FitnessStore | null = null;

/** Return Supabase Postgres store when configured, or local JSON store for zero-config dev. */
export function getStore(): FitnessStore {
  if (cachedStore) return cachedStore;

  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (url && key) {
    cachedStore = createSupabaseStore(createClient(url, key, { auth: { persistSession: false } }));
    return cachedStore;
  }

  if (process.env.VERCEL && !process.env.LOCAL_STORE_PATH?.trim()) {
    throw new Error(
      "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are missing. Add them in Vercel Environment Variables and Redeploy."
    );
  }

  const localPath = process.env.LOCAL_STORE_PATH?.trim() || path.join(process.cwd(), "data", "local-store.json");
  cachedStore = createLocalStore(localPath);
  return cachedStore;
}
