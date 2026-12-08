-- Dec 8, 2026 · Long-term review and growth (design plan). Frozen checkpoints, a child ID that lasts across classes
-- and years, and the organization levels a department of education reports by. Additive only.
--
--   organizations     department → region → school (→ class is children.class_name), a tree by parent_id
--   children          + student_id (the department's ID, e.g. the SIE number in Puerto Rico; to confirm) and
--                       organization_id (the child's school). Enrollment history stays in observations (site, class).
--   checkpoints       a named date (fall, winter, spring) per organization, frozen once taken
--   checkpoint_rows   each child's stage on each standard at that date, with the config version and the evidence behind
--                     it, exactly as lib/engine/growth.ts takeCheckpoint() computes it. Never edited after freezing, so
--                     later rule changes cannot rewrite past results; recompute into a new checkpoint instead.

create table if not exists public.organizations (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null check (kind in ('department', 'region', 'school')),
  name       text not null,
  parent_id  uuid references public.organizations(id),
  created_at timestamptz not null default now()
);

alter table public.children add column if not exists student_id text;
alter table public.children add column if not exists organization_id uuid references public.organizations(id);
create unique index if not exists children_student_id_once on public.children (student_id) where student_id is not null;

create table if not exists public.checkpoints (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id),
  name            text not null,                       -- e.g. 'Fall 2026'
  as_of           date not null,
  config_version  text not null references public.engine_config(version),
  frozen_at       timestamptz,                         -- null while being taken; set once, never cleared
  created_at      timestamptz not null default now(),
  unique (organization_id, name)
);

create table if not exists public.checkpoint_rows (
  checkpoint_id uuid not null references public.checkpoints(id) on delete cascade,
  child_id      uuid not null references public.children(id),
  standard      text not null,
  level         smallint not null,
  stage         text not null check (stage in ('Not enough evidence', 'Not yet', 'Acquiring', 'Independent', 'Generalized', 'Maintained')),
  prior_best    text,                                  -- best stage at a lower level (a level already passed)
  answers       numeric not null,                      -- recency-weighted window count the stage rests on
  days          smallint not null,
  low_end       numeric not null,
  high_end      numeric not null,
  target_language text,
  primary key (checkpoint_id, child_id, standard)
);

alter table public.organizations enable row level security;
alter table public.checkpoints enable row level security;
alter table public.checkpoint_rows enable row level security;
-- Staff read and write as for the other engine tables. Role-based access by organization level (who sees which
-- schools) is decision L4 in the design plan; add those policies once it is made.
create policy "staff read organizations" on public.organizations for select to authenticated using (public.is_staff());
create policy "staff read checkpoints"   on public.checkpoints   for select to authenticated using (public.is_staff());
create policy "staff take checkpoints"   on public.checkpoints   for insert to authenticated with check (public.is_staff());
create policy "staff freeze checkpoints" on public.checkpoints   for update to authenticated using (public.is_staff() and frozen_at is null);
create policy "staff read checkpoint rows"  on public.checkpoint_rows for select to authenticated using (public.is_staff());
create policy "staff write unfrozen rows"   on public.checkpoint_rows for insert to authenticated
  with check (public.is_staff() and exists (select 1 from public.checkpoints c where c.id = checkpoint_id and c.frozen_at is null));
grant all on public.organizations, public.checkpoints, public.checkpoint_rows to service_role;
revoke all on public.organizations, public.checkpoints, public.checkpoint_rows from anon;
