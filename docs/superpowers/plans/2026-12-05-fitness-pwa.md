# Personal iPhone Fitness & Weight-Loss PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a personal, iPhone-first Next.js PWA for weight loss, belly/thigh toning, 10K step tracking via Apple Shortcuts, Indian home-cooked meal guidance (Veg/Eggetarian/Non-Veg), Web Push water reminders, Lazy-Day motivation streaks, and an empathetic Hinglish/English AI coach.

**Architecture:** Unified Next.js App Router application (TypeScript + Tailwind CSS) with a Supabase Postgres persistence layer (plus a zero-config local JSON store fallback for instant local dev before Supabase credentials are added), stateless HMAC passcode session cookies, Bearer-token Apple Shortcuts step webhook, VAPID Web Push notification dispatcher, and provider-agnostic Gemini/OpenAI-compatible AI coach.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, `@supabase/supabase-js`, `web-push`, `lucide-react`, `vitest`.

**Spec:** `docs/superpowers/specs/2026-12-05-fitness-pwa-design.md`

## Global Constraints
- Target device: iPhone Safari / Home Screen PWA (`viewport-fit=cover`, safe-area padding, `manifest.json`, `apple-touch-icon`, `public/sw.js`).
- Aesthetic: Warm `plaster-rose` editorial wellness palette (`#f6f0eb` bg, `#ebe0d9` surface, `#2c2325` ink, `#9a3c4c` accent, `#2c5877` water, `#2d6a4f` sage) with `Instrument Sans` + `DM Mono` (`tabular-nums`). No neon/purple-blue AI gradients or cluttered template cards.
- Personal single-user mode: `APP_PASSCODE` cookie auth (`HttpOnly`, `SameSite=Lax`, 30-day rolling TTL); `STEPS_SYNC_TOKEN` Bearer auth for Apple Shortcuts; `CRON_SECRET` auth for reminder dispatch.
- Diet filter supports `veg`, `eggetarian` (veg + eggs), and `nonveg`, plus `dislikes`.
- Never allow Apple Shortcuts sync to overwrite a higher step count with a lower count on the same day; never delete/reset streaks punitively on a single missed day when weekly grace freeze or Lazy-Day mode applies.
- All timestamps/day rollovers default to `Asia/Kolkata` (configurable in profile).

## Review Focus
1. **Same-day step sync race/regression:** An Apple Shortcut firing mid-afternoon with `4,200` steps after the user manually added `5,000`, or vice versa — `mergeSyncedSteps` must keep the higher count on `shortcut` sync while letting explicit manual edits adjust accurately.
2. **Active-hour & midnight rollover for water reminders:** Checking `shouldSendWaterReminder` across `Asia/Kolkata` boundary hours (`reminder_start_hour`..`reminder_end_hour`), goal reached (`water_glasses >= water_goal_glasses`), and cooldown elapsed.
3. **Graceful fallback when external keys are missing:** App must still boot, persist data locally, serve smart fallback coach replies, and degrade Web Push cleanly if Supabase/LLM/VAPID env vars aren't configured yet.
4. **Veg vs Eggetarian vs Non-Veg meal filtering + dislikes:** Selecting `veg` must never return egg or chicken/fish dishes; `eggetarian` allows eggs + veg but never meat/fish; `dislikes` excludes matching ingredients.
5. **Passcode auth & token rejection:** Wrong passcode, expired/tampered session cookie, missing `STEPS_SYNC_TOKEN`, and missing `CRON_SECRET` must all fail closed with `401`.

---

### Task 1: Project Scaffold, Config & Test Harness

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `.env.example`, `.gitignore`, `supabase/schema.sql`
- Create: `public/manifest.json`, `public/sw.js`, `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/apple-touch-icon.png`

**Interfaces:**
- Produces: npm scripts (`dev`, `build`, `start`, `test`, `lint`), `supabase/schema.sql`, PWA manifest & service worker.

- [ ] **Step 1:** Initialize git repository (`main` + feature branch `feat/fitness-pwa`) and remove temporary `.taste-skill` directory.
- [ ] **Step 2:** Create `package.json` with Next.js, React, Tailwind v4, `@supabase/supabase-js`, `web-push`, `lucide-react`, `vitest`, TypeScript types, and install dependencies (`npm install`).
- [ ] **Step 3:** Create `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `.env.example`, `.gitignore`, and `supabase/schema.sql`.
- [ ] **Step 4:** Generate crisp PWA icons (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png`) and write `public/manifest.json` + `public/sw.js` (handling `push` and `notificationclick`).
- [ ] **Step 5:** Verify `npx vitest --version` and `npx tsc --noEmit` succeed, then commit.

---

### Task 2: Domain Types, Auth, & Core Fitness Logic (TDD)

**Files:**
- Create: `src/lib/types.ts`
- Create: `src/lib/auth.ts`
- Create: `src/lib/fitness-logic.ts`
- Test: `tests/auth.test.ts`, `tests/fitness-logic.test.ts`

**Interfaces:**
- Produces:
  - Types in `src/lib/types.ts`: `DietType`, `LanguageMode`, `FitnessLevel`, `EnergyMood`, `WorkoutStatus`, `UserProfile`, `DailyLog`, `WorkoutPlanDay`, `WorkoutExercise`, `WorkoutSession`, `MealOption`, `MealLog`, `MeasurementLog`, `PushSubscriptionRecord`, `ChatMessage`
  - `src/lib/auth.ts`: `verifyPasscode(input: string): boolean`, `createSessionCookieValue(): string`, `verifySessionCookieValue(token: string | undefined): boolean`, `verifyBearerToken(header: string | null, expected: string | undefined): boolean`, `getTodayDateKey(tz?: string, now?: Date): string`
  - `src/lib/fitness-logic.ts`: `mergeSyncedSteps(existing: number, incoming: number, source: 'shortcut' | 'manual_add' | 'manual_set'): number`, `computeStreak(logs: DailyLog[], todayDate: string, stepGoal: number, graceRemaining: number): { currentStreak: number; activeToday: boolean; usedGrace: boolean }`, `shouldSendWaterReminder(profile: UserProfile, log: DailyLog | null, lastNotifiedAt: string | null, now?: Date): { send: boolean; reason: string }`, `buildReminderCopy(profile: UserProfile, log: DailyLog | null): { title: string; body: string }`

- [ ] **Step 1:** Write failing unit tests in `tests/auth.test.ts` (passcode verify, cookie tamper rejection, bearer token check, IST date formatting) and `tests/fitness-logic.test.ts` (shortcut step monotonic merge vs manual set/add, streak with Lazy-Day completion + grace freeze, active-window & cooldown water reminder eligibility).
- [ ] **Step 2:** Run `npx vitest run` — expect FAIL (modules do not exist).
- [ ] **Step 3:** Implement `src/lib/types.ts`, `src/lib/auth.ts`, and `src/lib/fitness-logic.ts`.
- [ ] **Step 4:** Run `npx vitest run` — expect PASS (all tests green).
- [ ] **Step 5:** Commit.

---

### Task 3: Indian Meal Catalog, Workout Library, LLM Coach & Storage Layer (TDD)

**Files:**
- Create: `src/lib/catalog.ts`
- Create: `src/lib/llm.ts`
- Create: `src/lib/db.ts`
- Test: `tests/catalog.test.ts`, `tests/llm.test.ts`, `tests/db.test.ts`

**Interfaces:**
- Consumes: `src/lib/types.ts`, `src/lib/auth.ts`
- Produces:
  - `src/lib/catalog.ts`: `INDIAN_MEAL_CATALOG`, `getMealsForDay(dietType: DietType, dislikes: string[], seedOffset?: number): Record<MealSlot, MealOption>`, `swapMealOption(slot: MealSlot, currentTitle: string, dietType: DietType, dislikes: string[]): MealOption`, `DEFAULT_WORKOUT_SPLIT`, `LAZY_DAY_ROUTINE`, `getDefaultPlanForLevel(level: FitnessLevel): WorkoutPlanDay[]`
  - `src/lib/llm.ts`: `generateCoachReply(params: { message: string; history: ChatMessage[]; profile: UserProfile; todayLog: DailyLog; streak: number }): Promise<{ reply: string; provider: string }>`
  - `src/lib/db.ts`: `getStore()` returning uniform async repository methods (`getProfile`, `updateProfile`, `getDailyLog`, `upsertDailyLog`, `listRecentLogs`, `getWorkoutPlans`, `saveWorkoutPlans`, `logWorkoutSession`, `getMealLogs`, `upsertMealLog`, `getMeasurements`, `addMeasurement`, `getPushSubscriptions`, `savePushSubscription`, `deletePushSubscription`, `markPushNotified`, `getChatMessages`, `addChatMessage`) backed by Supabase Postgres when `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` are set, or local JSON file store otherwise.

- [ ] **Step 1:** Write failing unit tests in `tests/catalog.test.ts` (veg excludes egg/meat; eggetarian includes egg + veg, excludes meat; dislikes filter; swap cycles cleanly; lazy routine <= 5 mins), `tests/llm.test.ts` (fallback Hinglish/English replies when no API key is set + context injection formatting), and `tests/db.test.ts` (local store CRUD round-trip for profile, water, steps, meals, measurements, chat).
- [ ] **Step 2:** Run `npx vitest run` — expect FAIL.
- [ ] **Step 3:** Implement `src/lib/catalog.ts`, `src/lib/llm.ts`, and `src/lib/db.ts`.
- [ ] **Step 4:** Run `npx vitest run` — expect PASS.
- [ ] **Step 5:** Commit.

---

### Task 4: Backend API Routes & Integration Tests

**Files:**
- Create: `src/app/api/auth/route.ts`, `src/app/api/dashboard/route.ts`, `src/app/api/profile/route.ts`
- Create: `src/app/api/steps/sync/route.ts`, `src/app/api/steps/manual/route.ts`, `src/app/api/water/route.ts`
- Create: `src/app/api/workouts/plan/route.ts`, `src/app/api/workouts/complete/route.ts`
- Create: `src/app/api/meals/route.ts`, `src/app/api/measurements/route.ts`
- Create: `src/app/api/push/subscribe/route.ts`, `src/app/api/push/test/route.ts`, `src/app/api/reminders/dispatch/route.ts`
- Create: `src/app/api/chat/route.ts`
- Test: `tests/api-routes.test.ts`

**Interfaces:**
- Consumes: `src/lib/auth.ts`, `src/lib/fitness-logic.ts`, `src/lib/catalog.ts`, `src/lib/llm.ts`, `src/lib/db.ts`
- Produces: JSON HTTP endpoints consumed by the React client and Apple Shortcuts / cron scheduler.

- [ ] **Step 1:** Write failing route-handler tests in `tests/api-routes.test.ts` covering `401` rejections (bad passcode, missing cookie, missing `STEPS_SYNC_TOKEN`, missing `CRON_SECRET`), valid `POST /api/steps/sync`, `POST /api/water`, `POST /api/workouts/complete` (`lazy` & `normal`), `POST /api/meals`, and `POST /api/chat`.
- [ ] **Step 2:** Run `npx vitest run tests/api-routes.test.ts` — expect FAIL.
- [ ] **Step 3:** Implement all API route handlers cleanly with shared auth helper (`requireSession`).
- [ ] **Step 4:** Run `npx vitest run` — expect ALL tests PASS.
- [ ] **Step 5:** Commit.

---

### Task 5: Global Styling, PWA Shell, Auth Gate & Onboarding

**Files:**
- Create: `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`
- Create: `src/components/PasscodeGate.tsx`, `src/components/OnboardingFlow.tsx`, `src/components/AppShell.tsx`

**Interfaces:**
- Consumes: `/api/auth`, `/api/dashboard`, `/api/profile`
- Produces: Editorial `plaster-rose` design system (`Instrument Sans` + `DM Mono`), safe-area iOS shell, passcode unlock, and 3-step onboarding (including explicit Veg / Eggetarian / Non-Veg prompt).

- [ ] **Step 1:** Configure `src/app/layout.tsx` (Google Fonts `Instrument Sans` & `DM Mono`, `viewport-fit=cover`, iOS PWA meta tags, manifest link, service worker registration) and `src/app/globals.css` (custom color tokens, press transitions, clean scrollbar/tap highlight removal).
- [ ] **Step 2:** Implement `PasscodeGate.tsx`, `OnboardingFlow.tsx`, and `AppShell.tsx` (4-tab bottom navigation + Settings gear sheet trigger).
- [ ] **Step 3:** Wire `src/app/page.tsx` with server/client hydration and error-free state refresh.
- [ ] **Step 4:** Run `npx tsc --noEmit` and `npm run build` — verify clean compilation.
- [ ] **Step 5:** Commit.

---

### Task 6: Interactive Views (Today, Workout Player, Indian Meals + Check-In, AI Coach, iPhone Settings)

**Files:**
- Create: `src/components/TodayView.tsx`, `src/components/WorkoutView.tsx`, `src/components/MealsView.tsx`, `src/components/CoachView.tsx`, `src/components/SettingsSheet.tsx`
- Modify: `src/components/AppShell.tsx`

**Interfaces:**
- Consumes: All `/api/*` endpoints from Task 4.
- Produces: Complete iPhone-first user flows: SVG 10K step ring, 1-tap water logging, Lazy-Day 5-min guided timer, Veg/Egg/Non-Veg meal swaps & weekly waist/thigh/weight chart, Hinglish/English AI coach, and Apple Shortcuts + Web Push setup guide.

- [ ] **Step 1:** Implement `TodayView.tsx` (energy mood pills, SVG 10K step ring with sync badge & quick-add, 1-tap `+1 Glass` hydration, today's workout & Lazy-Day rescue card, streak + grace shield).
- [ ] **Step 2:** Implement `WorkoutView.tsx` (weekly split builder, guided exercise timer/rest timer, low-impact swap toggle, 5-min Lazy-Day switcher, 1-tap completion).
- [ ] **Step 3:** Implement `MealsView.tsx` (diet selector badge, 4 Indian meal cards with Ate / Swap / Custom note, weekly Weight + Waist + Thigh check-in form + SVG trend sparkline).
- [ ] **Step 4:** Implement `CoachView.tsx` (Hinglish/English starter chips, persistent message history, optimistic send + typing indicator) and `SettingsSheet.tsx` (iOS Home Screen status, Web Push subscription + test notification, Apple Shortcuts step-by-step tutorial with copyable sync URL & Bearer token, profile/diet editor).
- [ ] **Step 5:** Wire all views into `AppShell.tsx`, run `npx vitest run`, `npx tsc --noEmit`, and `npm run build`, then commit.

---

### Task 7: End-to-End Verification, Documentation & Visual Browser Check

**Files:**
- Create: `README.md`
- Verify: All Vitest tests, production `next build`, and live browser inspection at `390x844` iPhone viewport using the `browser` subagent.

- [ ] **Step 1:** Write concise `README.md` covering local run, Vercel + Supabase deployment, VAPID key generation, Apple Shortcuts setup, and free external cron reminder setup.
- [ ] **Step 2:** Run full test suite (`npx vitest run`) and production build (`npm run build`), checking all exit codes and output.
- [ ] **Step 3:** Start local server (`npm run start`), delegate to `browser` subagent to inspect all tabs + onboarding + settings at iPhone viewport (`390x844`) for visual quality, contrast, alignment, zero overlap, and interactive flows.
- [ ] **Step 4:** Fix any visual/functional issues found (RED→GREEN), re-run tests + build, and make final commit.
