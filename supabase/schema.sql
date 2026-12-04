-- Supabase Postgres schema for Personal iPhone Fitness & Weight-Loss PWA

create table if not exists public.user_profile (
  id integer primary key default 1 check (id = 1),
  onboarded boolean not null default false,
  name text not null default 'Friend',
  height_cm integer not null default 162,
  start_weight_kg numeric(5,1) not null default 68.0,
  current_weight_kg numeric(5,1) not null default 68.0,
  target_weight_kg numeric(5,1) not null default 58.0,
  diet_type text not null default 'veg' check (diet_type in ('veg', 'eggetarian', 'nonveg')),
  dislikes text[] not null default '{}',
  fitness_level text not null default 'beginner' check (fitness_level in ('beginner', 'intermediate')),
  language_mode text not null default 'hinglish' check (language_mode in ('hinglish', 'english')),
  step_goal integer not null default 10000,
  water_goal_glasses integer not null default 10,
  reminder_start_hour integer not null default 8,
  reminder_end_hour integer not null default 22,
  reminder_interval_mins integer not null default 90,
  timezone text not null default 'Asia/Kolkata',
  grace_freezes_remaining integer not null default 1,
  updated_at timestamptz not null default now()
);

insert into public.user_profile (id) values (1) on conflict (id) do nothing;

create table if not exists public.daily_logs (
  date date primary key,
  steps integer not null default 0,
  steps_source text not null default 'manual' check (steps_source in ('shortcut', 'manual')),
  steps_synced_at timestamptz,
  water_glasses integer not null default 0,
  last_water_at timestamptz,
  energy_mood text check (energy_mood in ('high', 'normal', 'lazy')),
  workout_status text not null default 'pending' check (workout_status in ('pending', 'completed', 'lazy_completed', 'rest')),
  streak_protected boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.workout_plans (
  id text primary key,
  day_index integer not null unique check (day_index between 0 and 6),
  title text not null,
  focus_area text not null check (focus_area in ('belly_core', 'thigh_glutes', 'full_body', 'active_walk', 'rest')),
  exercises jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  plan_title text not null,
  mode text not null check (mode in ('normal', 'lazy')),
  completed_exercises jsonb not null default '[]'::jsonb,
  duration_mins integer not null default 0,
  completed_at timestamptz not null default now()
);

create table if not exists public.meal_logs (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  slot text not null check (slot in ('breakfast', 'lunch', 'snack', 'dinner')),
  meal_title text not null,
  diet_tag text not null check (diet_tag in ('veg', 'eggetarian', 'nonveg')),
  status text not null default 'planned' check (status in ('planned', 'eaten', 'custom')),
  notes text not null default '',
  logged_at timestamptz not null default now(),
  unique (date, slot)
);

create table if not exists public.measurement_logs (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  weight_kg numeric(5,1) not null,
  waist_in numeric(4,1),
  thigh_in numeric(4,1),
  note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text not null default '',
  last_notified_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

-- Atomic monotonic step sync for concurrent Apple Shortcuts / manual updates
create or replace function public.sync_daily_steps(
  p_date date,
  p_steps integer,
  p_source text
) returns public.daily_logs
language plpgsql
security definer
as $$
declare
  v_row public.daily_logs;
begin
  insert into public.daily_logs (date, steps, steps_source, steps_synced_at, updated_at)
  values (
    p_date,
    greatest(0, p_steps),
    case when p_source = 'shortcut' then 'shortcut' else 'manual' end,
    case when p_source = 'shortcut' then now() else null end,
    now()
  )
  on conflict (date) do update set
    steps = case
      when p_source = 'shortcut' then greatest(public.daily_logs.steps, greatest(0, p_steps))
      when p_source = 'manual_add' then greatest(0, public.daily_logs.steps + p_steps)
      else greatest(0, p_steps)
    end,
    steps_source = case when p_source = 'shortcut' then 'shortcut' else 'manual' end,
    steps_synced_at = case when p_source = 'shortcut' then now() else public.daily_logs.steps_synced_at end,
    updated_at = now()
  returning * into v_row;
  return v_row;
end;
$$;

-- Enable Row Level Security (app accesses Postgres exclusively via server-side service_role key)
alter table public.user_profile enable row level security;
alter table public.daily_logs enable row level security;
alter table public.workout_plans enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.meal_logs enable row level security;
alter table public.measurement_logs enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.chat_messages enable row level security;
