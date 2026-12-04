# Kadam — Personal iPhone Fitness & Weight-Loss PWA

Mobile-first PWA built for iPhone Safari ("Add to Home Screen") featuring:
- **10K Step Tracker + Apple Health Sync** via an Apple Shortcuts webhook (`POST /api/steps/sync`)
- **Belly, Thigh & Fat-Loss Workout Builder** with guided countdown timer + **5-Min Lazy-Day Rescue** mode
- **Indian Home-Cooked Meal Guide** supporting **Veg / Eggetarian (Veg + Eggs) / Non-Veg** + weekly weight/waist/thigh check-ins
- **iPhone Web Push Water Reminders** that respect sleep hours and skip nagging if you drank recently
- **Hinglish / English AI Coach** (Gemini API or OpenAI-compatible developer API, with offline smart fallback)

## 1. Run Locally

```bash
cp .env.example .env.local
npm install
npm run dev
```

Without Supabase or LLM keys configured, the app automatically stores data in `data/local-store.json` and runs the offline Hinglish/English fallback coach. Default local passcode is `1234` (set `APP_PASSCODE` in `.env.local` / Vercel).

## 2. Deploy to Vercel + Supabase

1. Create a free Supabase project and run [supabase/schema.sql](./supabase/schema.sql) in the SQL Editor.
2. Generate Web Push VAPID keys:
   ```bash
   npx web-push generate-vapid-keys
   ```
3. Push this repo to GitHub and import into **Vercel**, setting the environment variables from `.env.example`:
   - `APP_PASSCODE`, `SESSION_SECRET`, `STEPS_SYNC_TOKEN`, `CRON_SECRET`
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`
   - `LLM_PROVIDER` (`gemini` or `openai_compatible`), `LLM_API_KEY`, `LLM_MODEL`, `LLM_BASE_URL` (optional)

## 3. iPhone Setup (Reminders & Apple Health Steps)

1. Open your deployed Vercel URL in **iPhone Safari** → tap **Share** → **Add to Home Screen**.
2. Open **Kadam** from the Home Screen → tap **iPhone Setup** → **Enable Reminders**.
3. For automatic hourly/90-minute water push reminders on Vercel's free Hobby tier, add a free scheduled HTTP GET job (e.g. cron-job.org every 30–60 mins) hitting:
   `https://YOUR-DOMAIN.vercel.app/api/reminders/dispatch?secret=YOUR_CRON_SECRET`
4. Follow the in-app **Apple Health Step Auto-Sync** instructions under **iPhone Setup** to create the 2-minute Apple Shortcut + Automation.
