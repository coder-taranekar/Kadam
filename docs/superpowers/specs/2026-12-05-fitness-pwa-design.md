# Personal iPhone Fitness & Weight-Loss PWA — Design Spec

**Date:** 2026-12-05
**Workspace:** `c:\1\Fitness`
**Status:** Draft (pending builder check & user approval)

---

## 1. Intent & Why

Build a **personal, zero-friction, iPhone-first fitness & weight-loss PWA** for a friend who wants to lose weight, build a consistent workout habit, hit **10,000 steps/day**, and specifically tone & reduce **belly and thigh fat**—but struggles with laziness and low motivation.

Everything in the product is designed around **minimum friction for a lazy day**:
- One-tap logging on the phone (water, workout completion, meals).
- Automatic iPhone step syncing via **Apple Shortcuts** so she doesn't have to manually type steps.
- A built-in **"Lazy-Day Mode" (2–5 min micro-workout)** so low-energy days keep her streak alive instead of triggering guilt and quitting.
- An empathetic **Hinglish/English AI Coach chatbot** that knows her live daily stats and helps her troubleshoot real roadblocks (soreness, cravings, skipped days, zero energy).

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **iPhone-native PWA feel:** Mobile-first bottom-tab layout, safe-area padding (`viewport-fit=cover`), `manifest.json` + Apple touch icons, installable via Safari "Add to Home Screen".
- **Personalized onboarding:** Captures current/target weight, fitness level, active hours (for water reminder window), **diet preference (Vegetarian, Eggetarian [Veg + Eggs], or Non-Veg)** + dislikes/allergies, and coach language (**Hinglish** or **English**).
- **Routine Builder & Workout Tracker:** Guided weekly workout routine combining fat-burn + core/belly + lower-body/thigh exercises (with beginner modifications, built-in exercise timer, and 1-tap **Lazy-Day 5-min fallback**).
- **10K Step Tracker + Apple Health Sync:** Visual 10,000-step progress ring, quick-add fallback buttons (`+1,000`, `+2,500`, custom), and a personal webhook (`POST /api/steps/sync`) with an in-app step-by-step **Apple Shortcuts** setup guide.
- **Indian Home-Cooked Meal Guide ("What Should I Eat?"):** Practical daily meal suggestions (Breakfast, Lunch, Evening Chai/Snack, Dinner) tailored to her **Veg / Eggetarian / Non-Veg** choice using familiar home-cooked options (e.g., poha, besan chilla, boiled eggs/bhurji, dal-roti-sabzi, paneer/chicken swaps) with simple portion cues (katori/roti count) and 1-tap "Ate this" / "Swap" / custom note.
- **Water Reminders & Tracker:** Daily water goal (default 10 glasses / 2.5L), 1-tap `+1 glass` logging, and **iOS Web Push reminders** scheduled during her active window (smartly suppressed if she logged water recently or already hit her target).
- **Anti-Laziness Motivation System:** Streaks with a weekly grace freeze + Lazy-Day Mode rescue, gentle encouraging nudges (never harsh/guilt-tripping), and weekly weight + waist/thigh inch check-ins (avoiding daily scale anxiety).
- **Supportive AI Coach Chatbot:** Context-aware chat backed by a provider-agnostic LLM adapter (**Gemini API** default, or any **OpenAI-compatible API** such as Meta's developer API) with a graceful offline/fallback response mode if no key is configured.

### Non-Goals
- Multi-user/public SaaS accounts, social feeds, or friend leaderboards (personal single-user app for now).
- Native Swift/Xcode App Store binary (built from Windows as a hosted PWA).
- Barcode scanning or tedious gram-level calorie counting.
- Claiming spot-reduction magic (exercises target belly/thigh strength and toning while steps + Indian portion guidance drive overall fat loss).

### Anti-Goals
- Punitive streak resets after one missed day.
- Multi-step forms to log a glass of water or mark a workout done.
- Relying on browser `localStorage` as the source of truth (iOS Safari evicts local storage on inactivity; all state lives in Postgres).

---

## 3. Approaches Considered

| Approach | Summary | Trade-offs | Decision |
| :--- | :--- | :--- | :--- |
| **1. Next.js PWA + Supabase (Postgres) + Vercel** | Unified Next.js App Router frontend & API routes, Supabase Postgres persistence, Web Push (`web-push`), and Apple Shortcuts webhook (`/api/steps/sync`). | Needs free Vercel + Supabase accounts, 1 AI API key, and a free external cron pinger (e.g. cron-job.org) for 1–2h water push checks on Vercel's free tier. Zero server ops, always awake for Apple Shortcuts. | **Selected** |
| **2. Vite React PWA + Always-On Node/Express + SQLite** | Separate frontend SPA and persistent Express server with `node-cron` and SQLite. | In-process cron is simple, but free VPS/PaaS tiers sleep on inactivity (breaking background step sync and water reminders) unless paid. | Rejected |
| **3. Client-Only Static PWA (`localStorage`)** | Zero backend; stores data in Safari local storage. | Cannot receive background Apple Shortcuts step syncs or fire server-side Web Push reminders; iOS can wipe `localStorage`. | Rejected |

---

## 4. Technical Architecture & User Experience

### 4.1 Authentication & Security (Personal Mode)
- **Zero-friction access:** Protected by a single private **App Passcode** (`APP_PASSCODE` env var) exchanged via `POST /api/auth` for an `HttpOnly`, `Secure`, `SameSite=Lax` signed session cookie (30-day rolling TTL so she isn't logged out every day on her iPhone).
- **Apple Shortcuts Auth:** Dedicated `STEPS_SYNC_TOKEN` (sent via `Authorization: Bearer <token>` or `x-sync-token` header from her iPhone Shortcut) so her Shortcut works without cookie login.
- **Reminder Dispatcher Auth:** `CRON_SECRET` header/query check on `/api/reminders/dispatch` so only the scheduled cron job can trigger push notifications.
- **No secrets in client code:** All API keys (`LLM_API_KEY`, `VAPID_PRIVATE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`) remain strictly server-side.

### 4.2 Navigation & Key Screens (Mobile-First, 4 Bottom Tabs + Setup Sheet)
1. **`Today` (Home Dashboard)**
   - **Greeting + Daily Mood/Energy Check:** Quick pill selector (*"High Energy"*, *"Normal"*, *"Feeling Lazy"* — tapping *Feeling Lazy* automatically offers today's 5-min Lazy-Day workout & gentle encouragement).
   - **Progress Rings / Cards:**
     - **Steps:** `X / 10,000` with last Apple Shortcuts sync timestamp + quick `+1,000` / `+2,500` / edit fallback.
     - **Water:** Glass counter (`X / 10 glasses`) with large 1-tap `+1 Glass` button.
     - **Today's Workout:** Card with *"Start Routine"* or *"Switch to 5-Min Lazy Mode"* and 1-tap completion.
     - **Streak Banner:** Current streak + weekly grace freeze indicator.
2. **`Workout` (Routine Builder & Guided Player)**
   - **Weekly Split Customizer:** Choose workout days/week (default 4–5 days + active walk days), target emphasis (Belly/Core, Thighs/Glutes, Full-Body Fat Burn), and level (Beginner / Intermediate).
   - **Guided Workout Player:** Step-by-step exercise cards (name, target area badge, reps or countdown timer, form tip, knee-friendly/low-impact swap toggle, rest timer, and 1-tap "Done!").
   - **Lazy-Day 5-Minute Rescue:** Always available one-tap routine (e.g., 60s march-in-place, 45s glute bridges, 45s standing knee raises, 45s wall sit/squat hold, 30s plank/modified plank) that counts as keeping the habit alive.
3. **`Meals` ("What Should I Eat?")**
   - **Diet Profile Badge:** Vegetarian / Eggetarian / Non-Veg (editable anytime) + simple dislike tags.
   - **Daily Indian Meal Plan:** 4 cards (Breakfast, Lunch, Evening Snack, Dinner) with practical home-cooked choices (e.g., moong dal chilla, oats upma, boiled egg bhurji + 1 roti, grilled paneer/chicken + dal + salad, buttermilk/roasted makhana).
   - **1-Tap Actions:** *"Ate this"*, *"Swap option"* (cycles alternatives for that slot), or *"Ate something else"* (quick text log + simple portion tag: Light / Normal / Heavy).
   - **Weekly Check-In Drawer:** Log Weight + Waist (inches) + Thigh (inches) once a week with a simple trend chart.
4. **`Coach` (Hinglish/English Buddy Chatbot)**
   - Conversational chat screen with quick starter chips (*"Aaj bilkul mann nahi kar raha"*, *"Sweet craving ho rahi hai"*, *"Periods / cramps hain, kya karu?"*, *"Dinner mein kya khau?"*).
   - Backend injects a compact summary of today's live logs (steps, water, workout done/skipped, diet pref, streak) into the system prompt so advice is grounded in her actual day.
5. **`Settings / iPhone Setup` (Header Gear Sheet)**
   - **iPhone Home Screen Install Status** (detects standalone PWA mode vs Safari browser and shows instructions if not yet added to Home Screen).
   - **Water & Workout Push Notifications:** One-tap *"Enable iPhone Reminders"*, interval choice (every 1h / 1.5h / 2h), and active hours window (e.g., 8:00 AM – 10:00 PM) + *"Send Test Notification"* button.
   - **Apple Health Step Sync Setup:** Displays her personal sync URL + token with copy buttons and visual step-by-step instructions to create the iPhone Shortcut + Automation, plus a *"Test Sync Status"* indicator showing the last received payload.
   - **Profile & Diet Preferences:** Update Veg / Eggetarian / Non-Veg, weights, step goal (default 10,000), water goal (default 10 glasses), and Hinglish/English preference.

### 4.3 Database Schema (Supabase Postgres)
1. `user_profile` (single row, `id = 1`): `name`, `height_cm`, `start_weight_kg`, `current_weight_kg`, `target_weight_kg`, `diet_type` (`veg` | `eggetarian` | `nonveg`), `dislikes` (`text[]`), `fitness_level` (`beginner` | `intermediate`), `language_mode` (`hinglish` | `english`), `step_goal` (int, default 10000), `water_goal_glasses` (int, default 10), `reminder_start_hour` (int), `reminder_end_hour` (int), `reminder_interval_mins` (int), `timezone` (text, default `'Asia/Kolkata'`), `grace_freezes_remaining` (int), `updated_at`.
2. `daily_logs` (`date` primary key `YYYY-MM-DD`): `steps` (int), `steps_source` (`shortcut` | `manual`), `steps_synced_at` (timestamptz), `water_glasses` (int), `last_water_at` (timestamptz), `energy_mood` (`high` | `normal` | `lazy` | null), `workout_status` (`pending` | `completed` | `lazy_completed` | `rest`), `streak_protected` (bool).
3. `workout_plans` (`day_of_week` 0–6 or schedule slots): `id`, `day_index`, `title`, `focus_area` (`belly_core` | `thigh_glutes` | `full_body` | `active_walk` | `rest`), `exercises` (`jsonb`: `[{id, name, target, duration_sec, reps, form_cue, swap_option}]`), `is_active`.
4. `workout_sessions`: `id`, `date`, `plan_title`, `mode` (`normal` | `lazy`), `completed_exercises` (`jsonb`), `duration_mins`, `completed_at`.
5. `meal_logs`: `id`, `date`, `slot` (`breakfast` | `lunch` | `snack` | `dinner`), `meal_title`, `diet_tag`, `status` (`planned` | `eaten` | `custom`), `notes`, `logged_at`.
6. `measurement_logs`: `id`, `date`, `weight_kg`, `waist_in`, `thigh_in`, `note`, `created_at`.
7. `push_subscriptions`: `id`, `endpoint` (unique), `p256dh`, `auth`, `user_agent`, `last_notified_at`, `created_at`.
8. `chat_messages`: `id`, `role` (`user` | `assistant`), `content`, `created_at`.

### 4.4 API Routes (Next.js App Router)
- `POST /api/auth` / `DELETE /api/auth` — Passcode verify & cookie session management.
- `GET /api/dashboard?date=YYYY-MM-DD` — Returns profile, today's log, streak calculation, active workout, today's meals, and recent measurements.
- `PATCH /api/profile` — Updates onboarding/settings (diet preference, goals, reminder window, language).
- `POST /api/steps/sync` — Bearer-token authenticated endpoint for **Apple Shortcuts** (`{ "steps": 6420, "date": "2026-12-05" }`). Uses `GREATEST` or authoritative sync logic so a lower manual value never overwrites a higher Apple Health count, and vice versa if manual adjustment is explicitly marked.
- `POST /api/steps/manual` — Session-authenticated manual step add/set.
- `POST /api/water` — Session-authenticated `+1` / `-1` glass update (updates `last_water_at`).
- `GET/PUT /api/workouts/plan` & `POST /api/workouts/complete` — Customizes weekly routine & logs normal or Lazy-Day workout completion.
- `GET/POST /api/meals` — Generates/swaps daily Indian meal suggestions filtered by `diet_type` (`veg` | `eggetarian` | `nonveg`) and logs eaten/custom meals.
- `GET/POST /api/measurements` — Logs and fetches weekly weight/waist/thigh progress.
- `POST /api/push/subscribe` & `POST /api/push/test` — Stores browser Web Push subscription & sends a test iPhone notification.
- `GET/POST /api/reminders/dispatch` — `CRON_SECRET`-authenticated endpoint called every 1–2h; checks current time in `Asia/Kolkata`, respects active window, skips if `water_glasses >= water_goal_glasses` or `last_water_at` was within the configured interval, and sends motivating Web Push notifications via `web-push`.
- `GET/POST /api/chat` — Loads recent history and sends user prompt + live daily context to the LLM provider (`LLM_PROVIDER=gemini|openai_compatible`, `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`), persisting messages in `chat_messages`.

---

## 5. What's Left to the Builder

- Scaffold the Next.js (TypeScript + Tailwind CSS) PWA project in `c:\1\Fitness`, including `manifest.json`, custom service worker (`public/sw.js` with `push` & `notificationclick` handlers), and iOS meta tags.
- Curate the initial **Indian meal catalog** (with Veg, Eggetarian, and Non-Veg variants per meal slot) and **Belly/Thigh/Fat-Loss workout exercise library** (normal + Lazy-Day 5-min mode).
- Implement streak calculation logic (including weekly grace freeze + lazy-mode preservation) and unit tests for streak math, step sync merging, diet filtering, and reminder dispatch eligibility.
- Design the mobile-first UI cleanly (using high-craft aesthetics—avoiding generic AI template clutter, ensuring comfortable touch targets and clear visual progress).
- Provide a `README.md` / `.env.example` + Supabase SQL migration file (`supabase/schema.sql`) so deploying to Vercel + Supabase takes only pasting env keys and running one SQL script.
