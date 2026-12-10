# Digital Dreamers Platform

Production home of the DREAMS Inclusive Early Learning Framework™ platform.
First lesson on it: **Unit 3 · We Help! / ¡Ayudamos!** (La Esperanza, Dec 1 2026), joined to the teacher experience
from the Nov 10 demo (Today · Plan · Progress · Big 5).

**All children in this repo are fictional** (8 demo children in `lib/children.ts`). No real child, family, teacher
or agency information belongs here. On lesson day the real roster lives only in Supabase and on the team's iPads.

## Run it
```bash
npm install
npm run dev            # http://localhost:8020 (live reload)
npm run build          # static site in out/, ready for any HTTPS host
npm test               # platform rules + the pilot's Quick Check scoring tests
```
Serving from a sub-folder (e.g. GitHub Pages): `NEXT_PUBLIC_BASE_PATH=/digital-dreamers-platform npm run build`.
The board is at `/board/board.html` (add `?date=2026-12-01` to rehearse).

## What it does
| Page | For | What |
|---|---|---|
| Today | everyone | Unit timeline (Unit 1 → Unit 2 Nov 10 → today → tomorrow), live tiles, who to watch, the lesson box by box |
| Lesson | lesson lead | Drives the classroom board + **class panel**: every child, every box, recorded live (✓ ◐ ○) |
| Assess | assistant (screener) · classroom teacher | One tab, five parts: **By part** (default; every child × every board part: ✓ ◐ ○ for the part on the board now, a dropdown for finished parts; same data as the Lesson class panel) · **Initial screen** (the Dec 1 Pilot Screen, 9-point scoring, laid out as `LVBD_Dec1_Pilot_Screen_9pt.html`: one row per response, Correct / Incorrect / NR + Supported, mode and support type per item, item 8 bonus never added, scoring summary, teacher-set level with reason) · **Executive function** · **Recheck** (targeted recheck: lowest third of complete results, rounded up) · **Board 8** (the class packet's teacher recording sheet: retell order, who/where, English print words) |
| Results | tech / everyone | Totals, levels, executive function check, Big 5 evidence by domain, game log, reader-level log, CSV (no names) |
| Tomorrow | lesson lead | Plan for the next school day, box by box. Every line has a short **Why** and, on each change, **How the data got us here** (recorded → Big 5 / ELOF → rule). **Plan without data / with today’s data** toggle; “How this plan is built”; groups; per-child lines with reasons; family note; **Set up the board for tomorrow** |
| Live view | visitor (observer) · anyone | For the Secretary’s own computer: the lead iPad’s board part now, what that part teaches and the ELOF goal it meets, each child’s evidence, a live feed of every tap by iPad, Big 5 and ELOF coverage so far, and tomorrow’s plan as it builds |
| Class · Child | everyone | Profiles, supports, readiness group, Big 5 Sep → Dec, last four lessons, checklist with where each mark came from |
| Big 5 | everyone | Class × domain levels, indicator counts, how each lesson activity feeds the Big 5 |
| Setup | tech | Session date, roster, Supabase sync, clear scores, demo roster |

### Lesson day (Dec 1) is the pilot, unchanged underneath
`public/runtime/` holds the We Help! pilot's own runtime files, copied as-is from `../we-help-pilot/site/js`:
`store.js` (local mode, or Supabase sync with an offline queue, plus the portal ⇄ board link), `scoring.js`,
`screen-items.js`, `config.js`, `board-link.js` and the vendored Supabase client. `public/board/` started as the pilot board.
Changes from the pilot: `DEMO_NAMES` in `store.js` lists the 8 platform demo children, and the board's Today and Plan
boxes were reworked (see "Board changes" below). So:
- every board command, log and rule behaves as in the pilot portal (same `window.board` commands, same fields);
- it uses **the same Supabase project, tables and access rules** (`supabase/migrations/`, copied from the pilot);
  follow the pilot README's "Supabase setup" to connect, then Setup → Sync on each iPad;
- the pilot portal at `../we-help-pilot` still works on the same data and stays the fallback for Dec 1.

The platform's copies also use their own browser-storage keys (`dreams-platform:…`) and board channel
(`dreams-platform-board`), so the platform and the pilot never share data when both are served from
`dreamspr-tech2.github.io`. When the pilot changes one of these files, copy it over again and re-apply
`DEMO_NAMES` and those keys.
`public/board/js/board.js` and `public/board/css/board.css` now differ from the pilot on purpose; merge pilot changes by hand.

### Board changes (platform only)
- **Today (box 1)** opens showing both parts (Who is here? + calendar). The iPad can still switch to one part.
- **Who is here?** is a list of first names, written onto the board as each child is marked here, in that order.
  This changes the pilot's rule that the board never shows names: the platform's Lesson page sends the first names
  of the children marked here with `setAttendance(here, total, names)`. In synced mode they travel over the private
  board channel; the board account still cannot read student data, and the board keeps the names in its own browser
  storage until Reset. The pilot portal sends only the count, so the board falls back to person icons.
- **Calendar:** today's date sits centred in its circle (the day cell used the class `today`, which the Plan box also
  uses; it is now `is-today`). "Today is" is larger, on the left, with the date to its right, under the calendar.
- **Plan (box 2):** each row uses the colour of the box it refers to.
- **Calendar:** “What is the date? / ¿Qué fecha es hoy?” at the top, with the answer filling in beside it when the
  iPad fills in the date. No “Calendar” label and no line under the calendar.
- **Date, piece by piece:** the iPad fills in the answer one piece at a time (weekday → month → day → year) with
  `setDateStep(0–4)`; tapping the calendar or pressing D on the board adds the next piece. The weekday column lights up
  with the weekday, the month header with the month, and today’s circle with the day. The pilot’s `showDate` still
  fills it all at once.
- **Game:** GO and STOP only (GO: everyone moves; STOP: freeze; GO again). No MOVE cue.
  No closing “Who helps here?” (Nov 30); the box 4 class-panel question is now “Did they go to the place and do its action?”
  (Big 5 ol1, two-step direction). The open box shows the four places as a 2 × 2 grid.
- **Audio:** “help” plays `audio/help-p.m4a` (and the letter card `h-help-p.m4a`): the final p is cut from “help us” so it is
  released and clearly heard.
- **Nov 30 team review:** box 1 asks “¿Cuál es la fecha de hoy?”; box 3 “Marcha en lugar”; box 4 names each place by its
  Spanish name only (El Morro, Escuela La Esperanza, Parque de Bombas, Plaza las Américas) on the cards and the wheel;
  “¿Adónde vamos?”; after the wheel spins the game directions are English only.
- **Box 8 (Dec 1 class packet):** every level puts the same three story cards in order (A My phone! · B No phone. · C I ask
  for help.; answer B → C → A). Then the follow-up for the board's reader level: Level 1 who found Lily's phone (doctor /
  street sweeper) + “Thank you, ___”; Level 2 who and where, optional place order (clinic → supermarket → bus stop);
  Level 3 who and where, optional how two helpers helped differently + which detail. Board commands `compPart`,
  `compPick`, `compExt`, `compPlace`, `compClear` (`seqCheck` checks whichever part shows). Pictures in
  `public/board/img/comp/`: the packet's own story cards at full size, helpers and places from the reader's 1032 px photos.

### Lesson-day changes from the pilot portal (platform only)
- **Initial screen (Nov 30): the Dec 1 Pilot Screen tool.** One mark per response row (`q3`–`q7`: C / I / NR / blank, plus
  `q3_sup`… Supported ticks); `scoring.applyRows()` writes the same stored fields as before (`a1`–`a5`, `_status`, `a1_words`,
  `a2_count`), so the database, Big 5, results and plan read them unchanged. Rules that changed from the pilot:
  **NR is not scored** (never 0); any core item not fully scored → no automatic level, the teacher sets it (reason saved);
  blank rows become Not administered when the screen is saved. Levels by thirds (1–3 · 4–6 · 7–9; 0 → Level 1, flagged).
  `public/runtime/scoring.js` and `lib/wehelp/scoring.js` now differ from the pilot's `site/js/scoring.js`.
- **Recheck (Nov 30 team decision; replaces the second screen).** The bottom three children with complete results (3 of 8
  on Dec 1), ranked by lowest total → fewer independently correct responses → lower receptive vocabulary; a tie at the
  cut-off and incomplete records go to the teacher, who can add or remove a child with a reason (`recheck_pick`,
  `recheck_reason`). At the end of the lesson each takes **the exact same screen again** (items 3–7, same rows and rules),
  recorded as `rq3`–`rq7` → `r1`–`r5`; Results and the CSV show first screen → recheck total and the change.
- **Comprehension check** (box 8; `b8` on the child, class packet p. 9): retell First B / Next C / Last A, who found it,
  where (Y / N / NR · I / P / M). It sets the box 8 class-panel mark (all three in place independently ✓, with a cue ◐,
  otherwise ○), Big 5 evidence (cp4 order, cp3 who/where), Results and the CSV (`b8_…` columns, file `…_v03.csv`).
  The packet's English print word check is not collected.
- **Lesson page (Nov 30):** a read-only progress bar (the parts' colours blending, previous/next part light, current part
  bold) instead of tappable parts. On the whole board the controls are ← Back · Open box full size · Done, next →; with a
  box open, Close box is the only control. The phone remote follows the same rule.
- Lesson: right after STOP, the lead (or whoever has the Lesson screen) marks which watched children stopped.
  The marks are the same ones as on the Executive function tab.
- Executive function: the number of stops follows the game: the first STOP sets it to 1 and each STOP adds one. The
  teacher can add or remove stops (database range 1–20).

### Reader and game (Nov 26, from the pilot)
- Read together uses “The Lost Phone / El celular perdido” (Levels 1–3, `public/board/img/reader/`): one story page per
  spread, picture left and words right, with a 3D page turn. Text and pictures follow the final mini reader (Nov 30):
  pages x-03 to x-14 at each level, all three levels sharing the same 12 pictures (shown whole, not cropped), then
  “The End / Fin” with the new cover (`cover-final.jpg`).
- The four game places have their photos (`public/board/img/place-*.jpg`).

### Brand (Nov 27, DREAMS Brand Use Guide v1.0)
- Logo (Nov 30): `Dreams_logo_color_website.pdf`, as `public/brand/dreams-logo.png` (iPad header, sign-in) and
  `public/board/img/dreams-logo.png` (board header).
- Fonts: Baloo 2 ExtraBold for headings and display, Nunito (400, 600, 700, italic) for text. Self-hosted in
  `public/fonts/` and `public/board/fonts/` (Fontsource 5.3.0, OFL), no CDN.
- Colours: primary palette (Blue #2E86D1, Yellow #FFC20E, Red #E63946, Charcoal #2B2B2B, Light Neutral #F6F6F6),
  navy #102A5E for headings and structure, guide tints for callouts. Big 5 domains use the primary palette plus
  Bold Creative (Teal #00BFAE, Purple #7B61FF).
- **Exception (approved Nov 27): the classroom board and the lesson parts keep their own box colours.** The board
  (`public/board/css/board.css`) is unchanged apart from the fonts, and the iPad Lesson parts use the same values
  (`--c1`–`--c9`, `--green`, `--orange`, `--pink`, `--plum` in `app/globals.css`):
  1 Today gold #E0A800 · 2 Plan green #3FA35B · 3 Brain Break purple #7A4FBF · 4 Move together orange #F28C28 ·
  5 Word wall red #E63946 · 6 Letters blue #2E86D1 · 7 Read together pink #E2559A · 8 Comprehension teal #1FA594.
  Letter and game-place colours on the board are unchanged too. Don't remap these to the guide palette.
- Gaps filled: status colours (teal ok, yellow flag, red no, grey wait), reader levels and readiness groups on one
  blue scale (no red for Level 1), light-only colour scheme, 13px caption floor, sentence case, flat cards (no
  shadows or gradients except the reader's page-turn shading and the skipped-box stripes). These apply to the
  iPad pages; the board keeps its original look (shadows, tinted box bodies) apart from the fonts.

### New data the platform records
Saved on each child in the same store, so in synced mode it goes to `students.meta` and syncs like the pilot's other
per-child fields (no database change needed):
- `obs`: one observation per board box: `ok` (independent) · `sup` (with support) · `no` (not yet).
- `b5`: the teacher's own Big 5 checklist marks from the child record (these win over automatic evidence).

Tomorrow's saved plan is kept on the iPad that saved it (`localStorage`, `dreams-plan:v2:<date>`; v1 plans from before the explained plan are ignored).
The Live view keeps its feed on the viewing computer (`dreams-observer:feed:v1:<date>`), so a reload keeps the history.

## Roles
Two team roles and a view-only visitor role, chosen at sign-in (in synced mode they come from the Supabase team list):
- **Lesson lead** (`lead`): controls the board from the Lesson screen and Tomorrow’s “Set up the board”.
- **Assess** (`screener`; any other team role counts as Assess): sees everything and records children (Assess tab,
  the class panel, who stopped). Tapping a board control shows a message instead of changing the board.
- **Observer** (`observer`, migration `20261128000000_observer.sql`): view only. Sees Live view, Tomorrow and Big 5;
  every other page sends them to Live view. The database lets an observer read the same rows as the team and listen on
  the board channel, but never write a row or send a board command.

## Secretary's live view (Dec 1): setup checklist
Do this before class, once. Everything happens in the Supabase dashboard of the team's project.
1. **Apply the migration.** SQL Editor → New query → paste all of `supabase/migrations/20261128000000_observer.sql` → Run.
   It only adds the observer role; team accounts keep exactly what they had.
2. **Create the account.** Authentication → Users → Add user → Create new user. Use an email and a strong password
   for the visitor and tick *Auto Confirm User*. Keep the password out of chat and email; hand it over in person or
   with a password manager.
3. **Put it on the team list as an observer.** SQL Editor:
   ```sql
   insert into public.members (user_id, name, role)
   select id, 'Secretary', 'observer' from auth.users where email = '<the email from step 2>';
   ```
4. **Connect their computer.** On the Secretary’s laptop, open the platform, pick any name and role, go to Setup →
   Sync, paste the project URL and anon key → Connect this device. Then sign in with the observer account. It opens
   on Live view.
5. **Check it.** With the board open on the TV and an iPad signed in, move the board to another part: Live view shows
   the change within a few seconds (the board announces itself every 5 seconds), and each tap on an Assess iPad shows
   in the feed. Try a tap on Tomorrow on the laptop: there are no record or board buttons.
6. **After the visit**, remove access: `delete from public.members where name = 'Secretary';` (or delete the user).

Rehearsal without Supabase: open Live view in a second tab on the same device as the Lesson page.

## Live demo (separate site: dreams-live-demo)
A public demo for visitors, separate from the Dec 1 site and its data. Same code; the demo site's deploy copies
`public/runtime/config.demo.js` over `config.js` (`demo: true`), which switches on rooms:
- **/demo/** starts a room (a 4-character code, optionally already mid-lesson) or joins one, and shows a link and
  QR code for each device: the **board** (`board.html?room=`), the **teacher's phone** (the Lesson page, `/lesson/?as=teacher&room=`, signed in as the lesson lead) and the
  **Secretary view** (`/observer/?room=`). Each room is its own lesson with the 8 fictional children; rooms never mix.
- No accounts. The demo uses its **own Supabase project** (schema: `supabase/demo/demo_setup.sql`, open to the public
  key because it only ever holds fictional demo rooms). Never point the demo at the team project, or the team site at
  the demo project. The board link uses a public channel per room (`board-demo-<code>`).
- Demo-only behaviour is guarded by `WEHELP_CONFIG.demo` in `store.js`, `board-link.js` and `board.js`; the Dec 1
  site runs exactly as before.
- Deploy: repository `dreams-live-demo` with repository variables `DEMO_SUPABASE_URL` and `DEMO_SUPABASE_ANON_KEY`
  (`.github/workflows/pages.yml` fills them in). Old rooms: `select public.clear_old_demo_rooms();` in the demo project.

- **Naming:** "Big 5" always means Head Start's five domains. The five lesson words (help, do, see, go, stop) are
  **Power Words**. The pilot files call them "Big 5 words"; the platform rewrites that wording when it displays it.
- **Big 5 evidence** (`lib/big5.ts`): initial screen item 3 → Oral Language (key words; 5 words observed, 3–4 emerging),
  4 and 7 → Oral Language (phrases), 5 → two-step direction, 6 → Phonological Awareness (target sound); a 1-point item done
  with a prompt or model counts as emerging; Not administered gives no evidence; bonus Completed → observed, Attempted → emerging; boxes: Today → greeting, Plan → visual schedule,
  Move together → names helpers, Word wall → key words, Letters → letter–sound, Read together → who/what,
  Comprehension → First · Next · Last. Brain Break and executive function check are regulation / executive function, outside the Big 5.
  The best evidence per indicator counts (strengths-based); a second screen replaces the start score for that item.
- **Group standard** (unchanged from the Nov 10 demo): readiness = 70% Big 5 composite + 30% last-four-lesson
  independence. Advanced ≥ 68 · Progressing 45–67 · Beginning < 45.
- **Tomorrow's plan** (`lib/plan.ts`): built from the initial screen flags, executive function check, box observations and attendance.
  Every line states its reason (`why`); every change also carries a data trail (`trail`: what was recorded, what it
  shows in the Big 5 and the ELOF, the rule). `generic` is the same lesson with no data, for the comparison.
- **ELOF alignment** (`lib/elof.ts`): each Big 5 indicator maps to the Head Start ELOF preschool goal(s) it gives
  evidence for, with the goal's own wording. Each domain's ELOF list is exactly its indicators' goals (tested).
  Nov 28: corrected two domain lists (Alphabet & Writing was P-LIT 4–6, now P-LIT 3 · P-LIT 6; Comprehension & Print
  was P-LIT 2–3, now P-LIT 2 · P-LIT 4 · P-LIT 5) and Background Knowledge (was P-ATL 1 · P-SE 3 · P-LC 1). Brain
  Break and the executive function check show as ATL self-regulation until the exact goal number is confirmed.
- **Live feed** (`lib/feed.ts`): each change in the shared data or on the board becomes one event, with the iPad
  (from the team list: lead → Lead iPad, everyone else → Assess iPad) and its Big 5 / ELOF alignment.
- Children whose names match no profile (a real roster) get no invented history: only what is recorded live.

## Layout
- `app/`: one folder per page (Next.js App Router, static export)
- `components/`: shell, class panel, chart, small UI pieces
- `lib/`: `runtime.tsx` (typed bridge to the pilot runtime), `children.ts`, `big5.ts`, `elof.ts`, `plan.ts`, `feed.ts`, `sample.ts` (demo responses)
- `public/runtime/`, `public/board/`: the pilot runtime and board (see above)
- `supabase/`: the pilot's migrations and local dev setup
- `tests/`: `platform.test.ts` and the pilot's `scoring.test.js`

## Open items
- Spanish teacher UI (the Nov 10 demo had an ES toggle; this build is English for teachers, bilingual on the board).
- Official DREAMS logo files (PNG/SVG, plus the “¡Atrévete a Soñar!” and long-name lockups). The headers still draw the logo in CSS until they arrive.
- Indicator wording and the initial screen → Big 5 mapping to confirm with Kristen & Cari.
- Saved plans to sync across iPads (today they stay on the iPad that saved them).
- Confirm with Kristen & Cari: the indicator → ELOF goal map in `lib/elof.ts`, and the ELOF self-regulation goal number for Brain Break / executive function check.
- Observer access rules: run `tests/supabase-rls.mjs` against the local stack after `node supabase/dev-users.mjs` (adds a `visitor` observer).
- **To do (Dec 10):** adapt the Brain Break to the chat link Kristen shared.

### Using the data in real time (Dec 9)
The Lesson page shows a **Using the data now · who to call** card under the controls for Learn with Pep, Move together, Make Sentences, Read together, Comprehension and Closing (`lib/callplan.ts`). Each name carries its reason:
- Learn with Pep: the children who missed the word on the board on item 3 (for H, the first sound on item 6).
- Move together: a miss or a model on the two-step direction (item 5) gets the first direction; kept going on a STOP → stand near the adult.
- Make Sentences: Levels 1–2 go to the lowest scorers who struggled with the frame's word (see; help and "We help."), Level 3 to the highest.
- Read together: missed "help" → point to the blue word; least data today → follow Lily (sustained attention).
- Comprehension: easiest question (what did Lily lose?) to the lowest scorers, hardest (how did someone help?) to the highest.
- Closing: the fewest records today get the easy exit ticket question first.

### Initial screen: 13 points and reader placement (Dec 10, approved)
- Item 4 (expressive vocabulary) earns 1 point per word, like item 3. The screen totals 13 and reads as a skill profile ("Understood 5/5 · Said 2/5 · Direction ✓ · Sound ✗ · Sentence ✓"). The total still ranks the recheck.
- The reader level comes from `placement()` in `lib/wehelp/scoring.js`, not the total: understood fewer than 3 of 5 → Level 1; understood 5, said 3+, "We help." without the Supported tick and the two-step direction → Level 3; everyone else → Level 2. Each level carries its reason (Assess screen, CSV `level_reason`). The cutoffs are also on the expert template's Settings tab (PlaceL1Below, PlaceL3Understood, PlaceL3Said).
- Item 4 still counts as K.LS.3.1 evidence (standards, engine, Big 5) at 3 of 5 words.
- Database: run `supabase/migrations/20261210000000_item4_per_word.sql` on the team and demo projects **before** deploying, or a synced save of 2+ words on item 4 is refused.
