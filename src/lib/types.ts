export type DietType = "veg" | "eggetarian" | "nonveg";
export type LanguageMode = "hinglish" | "english";
export type FitnessLevel = "beginner" | "intermediate";
export type EnergyMood = "high" | "normal" | "lazy";
export type WorkoutStatus = "pending" | "completed" | "lazy_completed" | "rest";
export type FocusArea = "belly_core" | "thigh_glutes" | "full_body" | "active_walk" | "rest";
export type MealSlot = "breakfast" | "lunch" | "snack" | "dinner";
export type MealStatus = "planned" | "eaten" | "custom";

export interface UserProfile {
  id: number;
  onboarded: boolean;
  name: string;
  height_cm: number;
  start_weight_kg: number;
  current_weight_kg: number;
  target_weight_kg: number;
  diet_type: DietType;
  dislikes: string[];
  fitness_level: FitnessLevel;
  language_mode: LanguageMode;
  step_goal: number;
  water_goal_glasses: number;
  reminder_start_hour: number;
  reminder_end_hour: number;
  reminder_interval_mins: number;
  timezone: string;
  grace_freezes_remaining: number;
  updated_at: string;
}

export interface DailyLog {
  date: string;
  steps: number;
  steps_source: "shortcut" | "manual";
  steps_synced_at: string | null;
  water_glasses: number;
  last_water_at: string | null;
  energy_mood: EnergyMood | null;
  workout_status: WorkoutStatus;
  streak_protected: boolean;
  updated_at: string;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  target: string;
  duration_sec?: number;
  reps?: string;
  form_cue: string;
  swap_option: string;
}

export interface WorkoutPlanDay {
  id: string;
  day_index: number; // 0 = Sun ... 6 = Sat
  title: string;
  focus_area: FocusArea;
  exercises: WorkoutExercise[];
  is_active: boolean;
  updated_at: string;
}

export interface WorkoutSession {
  id: string;
  date: string;
  plan_title: string;
  mode: "normal" | "lazy";
  completed_exercises: string[];
  duration_mins: number;
  completed_at: string;
}

export interface MealOption {
  id: string;
  slot: MealSlot;
  title: string;
  portion_cue: string;
  diet_tag: DietType;
  protein_note: string;
  prep_mins: number;
  ingredients: string[];
}

export interface MealLog {
  id: string;
  date: string;
  slot: MealSlot;
  meal_title: string;
  diet_tag: DietType;
  status: MealStatus;
  notes: string;
  logged_at: string;
}

export interface MeasurementLog {
  id: string;
  date: string;
  weight_kg: number;
  waist_in: number | null;
  thigh_in: number | null;
  note: string;
  created_at: string;
}

export interface PushSubscriptionRecord {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  user_agent: string;
  last_notified_at: string | null;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}
