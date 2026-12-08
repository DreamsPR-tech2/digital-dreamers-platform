-- Assessment engine (Dec 7, 2026): the data the engine needs to follow each child across days.
--   children       a roster that lasts across days. Today a child is a first name and a number inside one day's
--                  session, so nothing links Monday's Ana to Tuesday's Ana.
--   students.child_id   links each day's record to that child.
--   observations   the append-only log the engine reads: one row per check of one child (the template's
--                  Observations tab). Rows made from a day's records (origin 'record') are rebuilt for that day;
--                  rows captured directly (exit ticket, scan, Make Sentences) are origin 'capture'.
--   plan_changes   what the lead decided on the Tomorrow page: accept, a different Menu option, or skip with a
--                  reason. The engine reads accepted changes as "Change running since" and the option tried.
--   engine_config  the expert config (Settings, Standards, Measures, Menu, Unit map), versioned. Every plan names
--                  the version that built it.
-- Safe to apply before or after class: no existing column or policy changes.

create table if not exists public.children (
  id            uuid primary key default gen_random_uuid(),
  site          text not null,
  class_name    text not null,
  student_no    smallint not null check (student_no > 0),
  first_name    text not null,
  response_mode text,
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  unique (site, class_name, student_no)
);
alter table public.students add column if not exists child_id uuid references public.children (id);
create index if not exists students_child on public.students (child_id);

create table if not exists public.observations (
  seq         bigint generated always as identity primary key,   -- the log's order: later = more recent
  child_id    uuid not null references public.children (id) on delete cascade,
  session_id  uuid references public.sessions (id) on delete cascade,
  date        date not null,
  standard    text not null,
  level       smallint not null default 1 check (level between 1 and 9),
  part        text not null,
  measure     text not null,
  check_type  text not null default 'Standard' check (check_type in ('Standard', 'New materials', 'Retention')),
  outcome     text not null check (outcome in ('Independent', 'With support', 'Miss', 'No response', 'Seen correct', 'Seen wrong', 'No card')),
  reason      text,
  support     text,
  language    text,
  scored_by   text,
  mode        text not null default 'Individual' check (mode in ('Individual', 'Class scan')),
  origin      text not null default 'capture' check (origin in ('record', 'capture')),
  voided      boolean not null default false,   -- corrections: void the wrong row and add the right one; rows are never edited
  created_at  timestamptz not null default now(),
  created_by  uuid default auth.uid()
);
create index if not exists observations_child on public.observations (child_id, standard, level, seq);
create index if not exists observations_date on public.observations (date);
-- One row per check made from a day's records, so rebuilding that day replaces rather than duplicates
create unique index if not exists observations_record_once on public.observations (session_id, child_id, measure) where origin = 'record' and not voided;

create table if not exists public.plan_changes (
  id          uuid primary key default gen_random_uuid(),
  child_id    uuid not null references public.children (id) on delete cascade,
  standard    text not null,
  level       smallint not null default 1,
  since       date not null,               -- the first day the change runs
  decision    text not null check (decision in ('accept', 'other option', 'skip')),
  option      smallint check (option >= 1),  -- the Menu option used (1-based)
  reason      text,                          -- required when skipping
  config_version text not null,
  decided_by  text,
  decided_at  timestamptz not null default now(),
  check (decision <> 'skip' or reason is not null)
);
create index if not exists plan_changes_child on public.plan_changes (child_id, standard, level, since);

create table if not exists public.engine_config (
  version     text primary key,
  config      jsonb not null,
  note        text,
  created_at  timestamptz not null default now()
);

alter table public.children enable row level security;
alter table public.observations enable row level security;
alter table public.plan_changes enable row level security;
alter table public.engine_config enable row level security;
create policy "staff read children"    on public.children      for select to authenticated using (public.is_staff());
create policy "staff add children"     on public.children      for insert to authenticated with check (public.is_staff());
create policy "staff update children"  on public.children      for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff read obs"         on public.observations  for select to authenticated using (public.is_staff());
create policy "staff add obs"          on public.observations  for insert to authenticated with check (public.is_staff());
create policy "staff void obs"         on public.observations  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "staff read changes"     on public.plan_changes  for select to authenticated using (public.is_staff());
create policy "staff add changes"      on public.plan_changes  for insert to authenticated with check (public.is_staff());
create policy "staff read config"      on public.engine_config for select to authenticated using (public.is_staff());

grant select, insert, update on public.children to authenticated;
grant select, insert on public.observations to authenticated;
grant update (voided) on public.observations to authenticated;   -- the only edit: voiding a row
grant select, insert on public.plan_changes to authenticated;
grant select on public.engine_config to authenticated;
grant all on public.children, public.observations, public.plan_changes, public.engine_config to service_role;
revoke all on public.children, public.observations, public.plan_changes, public.engine_config from anon;
alter publication supabase_realtime add table public.observations, public.plan_changes;
