-- Item 4 (expressive vocabulary) earns 1 point per word (Dec 10, 2026, approved): a2 and r2 are now 0–5, so the screen
-- totals 13. The reader level no longer comes from the total but from a placement rule (lib/wehelp/scoring.js placement).
-- Existing screens: the words communicated were always stored as a2_count / r2_count in students.meta, so the score is
-- rewritten from that count. A screen without a count keeps its 0/1 (it can only be an early sample record).
-- Run this on the team project and on the demo project before the Dec 10 code is deployed: until then a synced save of
-- 2 or more words on item 4 is refused by the old 0–1 check.

alter table public.students
  drop constraint if exists students_a2_check,
  drop constraint if exists students_r2_check;

update public.students set a2 = (meta->>'a2_count')::smallint
  where a2 is not null and meta ? 'a2_count' and (meta->>'a2_count') ~ '^[0-5]$';
update public.students set r2 = (meta->>'r2_count')::smallint
  where r2 is not null and meta ? 'r2_count' and (meta->>'r2_count') ~ '^[0-5]$';

alter table public.students
  add constraint students_a2_check check (a2 between 0 and 5),
  add constraint students_r2_check check (r2 between 0 and 5);

comment on column public.students.a2 is 'Item 4 expressive vocabulary, 0–5 (1 point per word)';
comment on column public.students.r2 is 'Recheck item 4 expressive vocabulary, 0–5 (1 point per word)';
