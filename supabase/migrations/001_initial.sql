create table public.daily_readings (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 date date not null,
 sleep_minutes integer not null check (sleep_minutes between 0 and 1440),
 screen_minutes integer not null check (screen_minutes between 0 and 1440),
 late_screen_minutes integer not null check (late_screen_minutes between 0 and 120 and late_screen_minutes <= screen_minutes),
 source text not null default 'manual' check (source in ('manual','healthkit','health_connect','android_usage')),
 created_at timestamptz not null default now(),
 unique(user_id,date)
);
alter table public.daily_readings enable row level security;
revoke all on public.daily_readings from anon;
grant select, insert, update, delete on public.daily_readings to authenticated;
create policy own_readings on public.daily_readings for all to authenticated
 using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
