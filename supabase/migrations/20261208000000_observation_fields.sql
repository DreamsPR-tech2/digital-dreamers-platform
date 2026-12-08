-- Dec 8, 2026 · research synthesis: the facts each answer needs so the engine can tell a language gap from a skill gap.
-- Additive only. Existing rows keep working: every new column is nullable and the checks allow null.
-- See reports/DREAMS research synthesis.md, section 5.1, and the design plan report.

alter table public.observations
  add column if not exists prompt_language text,          -- the language the adult asked in
  add column if not exists item text,                     -- which Power Word, letter, question or card
  add column if not exists options smallint,              -- answer choices on the card (2 or 3 means guessing is likely)
  add column if not exists probe text;                    -- first ask or a re-probe after a no response

alter table public.observations drop constraint if exists observations_prompt_language_check;
alter table public.observations add constraint observations_prompt_language_check
  check (prompt_language is null or prompt_language in ('English', 'Spanish', 'Both'));
alter table public.observations drop constraint if exists observations_language_check;
alter table public.observations add constraint observations_language_check
  check (language is null or language in ('English', 'Spanish', 'Mixed', 'Nonverbal'));
alter table public.observations drop constraint if exists observations_options_check;
alter table public.observations add constraint observations_options_check
  check (options is null or options between 2 and 6);
alter table public.observations drop constraint if exists observations_probe_check;
alter table public.observations add constraint observations_probe_check
  check (probe is null or probe in ('First', 'Re-probe'));

-- How a child answers (speech, pointing, gesture, sign, AAC) is kept apart from which language: 'Spanish' was a value of
-- response_mode, which mixed the two. Language moves to each answer (observations.language) and to the child's home language.
alter table public.children add column if not exists home_language text
  check (home_language is null or home_language in ('Spanish', 'English', 'Both', 'Other'));
