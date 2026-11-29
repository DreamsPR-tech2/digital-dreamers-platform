-- Observer: a view-only team account for a visitor (the Secretary's live view on Dec 1).
-- An observer can read everything the team reads (sessions, students, stop marks, level log, the team list) and
-- listen on the board channel to see which part is on the board. An observer can never write a row, and can never
-- send on the board channel, so it cannot change the board.
-- Safe to apply before or after class: existing roles keep exactly what they had.

alter table public.members drop constraint if exists members_role_check;
alter table public.members add constraint members_role_check
  check (role in ('lead', 'screener', 'teacher', 'tech', 'board', 'observer'));

-- Reads: every member except the board account (team + observer).
create or replace function public.is_reader() returns boolean
  language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.members where user_id = auth.uid() and role <> 'board') $$;

-- Writes: team only. Observer joins the board account in being kept out.
create or replace function public.is_staff() returns boolean
  language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.members where user_id = auth.uid() and role not in ('board', 'observer')) $$;

-- Sending on the board channel: everyone on the team list except an observer.
create or replace function public.can_send_board() returns boolean
  language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.members where user_id = auth.uid() and role <> 'observer') $$;

grant execute on function public.is_reader(), public.can_send_board() to authenticated;

-- Read policies move from is_staff() (now write-only staff) to is_reader(). Write policies stay on is_staff().
drop policy if exists "staff read sessions" on public.sessions;
create policy "team read sessions" on public.sessions for select to authenticated using (public.is_reader());
drop policy if exists "staff read students" on public.students;
create policy "team read students" on public.students for select to authenticated using (public.is_reader());
drop policy if exists "staff read marks" on public.stop_marks;
create policy "team read marks" on public.stop_marks for select to authenticated using (public.is_reader());
drop policy if exists "staff read log" on public.level_log;
create policy "team read log" on public.level_log for select to authenticated using (public.is_reader());

-- Board channel: observers listen (the select policy, unchanged) but cannot send.
drop policy if exists "members send on board channel" on realtime.messages;
create policy "members send on board channel" on realtime.messages for insert to authenticated
  with check (public.can_send_board() and realtime.topic() like 'board-%');
