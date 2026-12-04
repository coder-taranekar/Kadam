import type {
  ChatMessage,
  DailyLog,
  MealLog,
  MealOption,
  MealSlot,
  MeasurementLog,
  UserProfile,
  WorkoutPlanDay,
} from "@/lib/types";

export interface DashboardPayload {
  date: string;
  profile: UserProfile;
  todayLog: DailyLog;
  streak: {
    currentStreak: number;
    activeToday: boolean;
    usedGrace: boolean;
  };
  plans: WorkoutPlanDay[];
  suggestedMeals: Record<MealSlot, MealOption>;
  mealLogs: MealLog[];
  measurements: MeasurementLog[];
  pushConfigured: boolean;
  pushSubscribedCount: number;
  shortcutConfigured: boolean;
  llmConfigured: boolean;
}

export type { ChatMessage };
