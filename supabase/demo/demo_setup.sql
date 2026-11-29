-- LIVE DEMO ONLY · run this in the SEPARATE demo Supabase project, never in the Dec 1 (team) project.
--
-- The demo has no accounts: anyone with the demo link can open a room, so the public (anon) key may read and write
-- these tables. That is safe only because the demo holds nothing but the 8 fictional children. The Dec 1 project
-- keeps its own migrations in supabase/migrations/ (team sign-in, row-level security by role).
--
-- Same tables and columns as the team project (supabase/migrations/), so the app runs unchanged.
-- Each demo room is one row in `sessions` with site = 'Demo room <CODE>'.

create extension if not exists pgcrypto;

create table public.sessions (
  id          uuid primary key default gen_random_uuid(),
  date        date not null,
  site        text not null default 'Escuela La Esperanza',
  class_name  text not null default '8th grade English',
  teacher     text not null default '',
  stop_turn   smallint not null default 1 check (stop_turn >= 1),
  stop_turns  smallint not null default 5 check (stop_turns between 1 and 20),
  demo        boolean not null default true,
  activity    jsonb not null default '{}',
  updated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  unique (date, site)
);

create table public.students (
  id              uuid primary key default gen_random_uuid(),
  session_id      uuid not null references public.sessions (id) on delete cascade,
  student_no      smallint not null check (student_no > 0),
  first_name      text not null,
  watched         boolean not null default false,
  a1 smallint check (a1 between 0 and 5), a2 smallint check (a2 between 0 and 1), a3 smallint check (a3 between 0 and 1),
  a4 smallint check (a4 between 0 and 1), a5 smallint check (a5 between 0 and 1),
  a1_missed       text[] not null default '{}',
  bonus           text check (bonus in ('Completed', 'Attempted', 'Not offered')),
  zero_notes      jsonb not null default '{}',
  response_mode   text check (response_mode in ('speech', 'pointing', 'gesture', 'sign', 'AAC', 'Spanish')),
  engaged         boolean,
  engagement_note text,
  r1 smallint check (r1 between 0 and 5), r2 smallint check (r2 between 0 and 1), r3 smallint check (r3 between 0 and 1),
  r4 smallint check (r4 between 0 and 1), r5 smallint check (r5 between 0 and 1),
  started_at      timestamptz,
  finished_at     timestamptz,
  re_started_at   timestamptz,
  recorded_by     text,
  screened_by     text,
  feeling         text check (feeling in ('happy', 'calm', 'sad', 'mad')),
  feeling_at      timestamptz,
  meta            jsonb not null default '{}',
  updated_at      timestamptz not null default now(),
  updated_by      uuid,
  unique (session_id, student_no)
);
create index students_session on public.students (session_id);

create table public.stop_marks (
  student_id  uuid not null references public.students (id) on delete cascade,
  session_id  uuid not null references public.sessions (id) on delete cascade,
  turn        smallint not null check (turn between 1 and 20),
  value       char(1) not null check (value in ('Y', 'N')),
  recorded_by text,
  at          timestamptz not null default now(),
  primary key (student_id, turn)
);
create index stop_marks_session on public.stop_marks (session_id);

create table public.level_log (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.sessions (id) on delete cascade,
  at          timestamptz not null default now(),
  by_name     text,
  level       smallint not null check (level between 1 and 3),
  recommended smallint check (recommended between 1 and 3),
  source      text not null,
  reason      text
);
create index level_log_session on public.level_log (session_id);

-- Only demo rooms can exist here (a guard against someone pointing a real class at this project).
alter table public.sessions add constraint demo_rooms_only check (demo and site like 'Demo room %');

-- Open access for the demo, through row-level security so it stays explicit.
alter table public.sessions   enable row level security;
alter table public.students   enable row level security;
alter table public.stop_marks enable row level security;
alter table public.level_log  enable row level security;
create policy "demo open" on public.sessions   for all to anon, authenticated using (true) with check (true);
create policy "demo open" on public.students   for all to anon, authenticated using (true) with check (true);
create policy "demo open" on public.stop_marks for all to anon, authenticated using (true) with check (true);
create policy "demo open" on public.level_log  for select to anon, authenticated using (true);
create policy "demo add"  on public.level_log  for insert to anon, authenticated with check (true);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.sessions, public.students, public.stop_marks to anon, authenticated;
grant select, insert on public.level_log to anon, authenticated;

-- Live updates between the devices in a room
alter publication supabase_realtime add table public.sessions, public.students, public.stop_marks, public.level_log;

-- Housekeeping: rooms older than a week can be removed with  select public.clear_old_demo_rooms();
create or replace function public.clear_old_demo_rooms() returns integer language sql security definer set search_path = public as
$$ with gone as (delete from public.sessions where created_at < now() - interval '7 days' returning 1) select count(*)::int from gone $$;
revoke all on function public.clear_old_demo_rooms() from public, anon, authenticated;
