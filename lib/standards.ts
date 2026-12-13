/* Puerto Rico Department of Education (DEPR) kindergarten standards for DREAMS, from the "Kindergarten standards master
 * list" (DREAMS / All Access Academics, Dec 2026; the user's PDF). The same list serves all four units; only the
 * application changes from unit to unit (the expert template's Items tab). Its sources: DEPR English Program
 * (kindergarten pp. 1–9); Bilingual Education Program guide (Español, pp. 1–4; Integrated kindergarten pp. 11, 16, 21);
 * CASEL with DEPR Salud Emocional en Acción; DEPR School Health / Physical Education; Head Start ELOF.
 *
 * Skill standards are staged by the assessment engine. SEL and executive-function standards are Observations: the list
 * says to "record these observations separately from the English score", so they never get a stage.
 * K.FS.2.1f: the final list (Dec 9) says to align an activity to it only when the lesson explicitly asks children to
 * isolate and produce the initial, medial and final sounds of an eligible three-phoneme word (CONDITIONAL_DEPR). No
 * current activity does ("help" has four phonemes), so no record maps to it yet.
 * Replaces the Dec 1 pilot's Grade 8 codes (8.*) and K.LA.4.1a.
 *
 * SOURCE_DEPR ties every kind of record the platform keeps to the codes it gives evidence for (one record → its first
 * code in the engine; see lib/engine/fromRecords.ts). A record is evidence for a code, never mastery of it.
 */
export type DeprProgram = 'English' | 'Español' | 'Social Studies' | 'SEL' | 'Physical education';
export type DeprKind = 'Skill' | 'Observation';
export type DeprLevel = 'Kindergarten' | 'Observation';
export interface DeprStandard { code: string; text: string; program: DeprProgram; kind: DeprKind; level: DeprLevel; target: 'English' | 'Spanish' | 'Either' | null; elof?: string }

const S = (code: string, text: string, program: DeprProgram, kind: DeprKind, target: DeprStandard['target'], elof?: string): DeprStandard =>
  ({ code, text, program, kind, level: kind === 'Skill' ? 'Kindergarten' : 'Observation', target, ...(elof ? { elof } : {}) });
export const DEPR: Record<string, DeprStandard> = Object.fromEntries([
  // English Program (staged; English target, credited in the child's usual communication mode)
  S('K.LS.4.1', 'Show understanding of spoken language.', 'English', 'Skill', 'English'),
  S('K.LS.3.1', 'Communicate using gestures, words or short phrases.', 'English', 'Skill', 'English'),
  S('K.LS.1.1b', 'Follow a spoken two-step direction.', 'English', 'Skill', 'English'),
  S('K.FS.2.1', 'Show awareness of sounds in spoken words.', 'English', 'Skill', 'English'),
  S('K.LS.5.1a', 'Make a statement using a model or starter.', 'English', 'Skill', 'English'),
  S('K.FS.3.1a', 'Connect a printed consonant to its usual sound.', 'English', 'Skill', 'English'),
  S('K.LS.1.1d', 'Respond to chants, poems, songs or rhymes.', 'English', 'Skill', 'English'),
  S('K.LS.7.1a', 'Retell simple events in sequence.', 'English', 'Skill', 'English'),
  S('K.R.3.1L', 'Identify story characters, setting and events with support.', 'English', 'Skill', 'English'),
  S('K.W.8.1', 'Respond to a prompt through emergent writing with support.', 'English', 'Skill', 'English'),
  S('K.LA.6.1', 'Use words learned in conversation or reading.', 'English', 'Skill', 'English'),
  // Bilingual Education Program · Español (staged; Spanish target; used during Spanish instruction)
  S('K.L.5.1c', 'Give meaning to words.', 'Español', 'Skill', 'Spanish'),
  S('K.L.5.1e', 'Recognize and use familiar vocabulary.', 'Español', 'Skill', 'Spanish'),
  S('K.AO.4.1', 'Respond to oral directions.', 'Español', 'Skill', 'Spanish'),
  S('K.L.2.1l', 'Produce consonant sounds associated with letters.', 'Español', 'Skill', 'Spanish'),
  S('K.L.1.1a', 'Communicate a simple oral sentence.', 'Español', 'Skill', 'Spanish'),
  S('K.AO.5.1', 'With support, describe familiar people or places using simple sentences and details.', 'Español', 'Skill', 'Spanish'),
  S('K.LLI.3.1', "With support, name a story's characters, setting, and main events.", 'Español', 'Skill', 'Spanish'),
  S('K.L.1.1f', 'Use verbs when narrating an activity or event.', 'Español', 'Skill', 'Spanish'),
  // Bilingual Education Program · Social Studies (staged; in the language of instruction)
  S('K.CC.3.1', 'Identify jobs and describe the work people do.', 'Social Studies', 'Skill', 'Either'),
  S('K.DP.5.2', 'Name basic tasks of public employees, including teachers and firefighters.', 'Social Studies', 'Skill', 'Either'),
  // SEL (CASEL competencies; observations, recorded separately from the English score)
  S('K.F.5', 'Self-awareness. Expresses feelings, emotions and needs.', 'SEL', 'Observation', null),
  S('K.P.1', 'Self-management. Recognizes healthy ways to manage emotions.', 'SEL', 'Observation', null),
  S('K.P.5', 'Social awareness. Identifies benefits of showing respect and empathy.', 'SEL', 'Observation', null),
  S('K.DP.6.1', 'Relationship skills. Shows courtesy and respect in interactions.', 'SEL', 'Observation', null),
  S('K.CCD.4.1', 'Responsible decision-making. Identifies the benefits of a good decision.', 'SEL', 'Observation', null),
  // Executive function (physical education indicators; observations)
  S('K.CR1.1.E', 'Follow group directions and rules (inhibitory control).', 'Physical education', 'Observation', null, 'P-ATL 5'),
  S('K.AF1.4.E', 'Model a movement sequence (cognitive flexibility).', 'Physical education', 'Observation', null, 'P-ATL 9'),
].map(x => [x.code, x]));
/** Plain names and skill areas, so pages show "Says or signs words · Words" instead of a bare code (Dec 8). The code
 * and the full DEPR wording stay available (small, and on hover). Areas are listed in teaching order. */
export const SKILL_AREAS = [
  { id: 'words', name: 'Words', about: 'understanding and using the Power Words' },
  { id: 'sounds', name: 'Sounds and letters', about: 'first sounds in spoken words; letter sounds' },
  { id: 'listening', name: 'Directions and chants', about: 'two-step directions; joining chants' },
  { id: 'sentences', name: 'Sentences and writing', about: 'sentences from a frame; drawing and writing' },
  { id: 'stories', name: 'Stories', about: 'who, where and what; retelling in order' },
  { id: 'community', name: 'Community helpers', about: 'jobs and the work people do (either language)' },
  { id: 'espanol', name: 'Español', about: 'the same skills in Spanish, during Spanish instruction' },
  { id: 'sel', name: 'Feelings and relationships', about: 'SEL observations (never staged)' },
  { id: 'ef', name: 'Self-control', about: 'executive-function observations (never staged)' },
] as const;
export type SkillArea = typeof SKILL_AREAS[number]['id'];
const NAMES: Record<string, [string, SkillArea]> = {
  'K.LS.4.1': ['Understands spoken words', 'words'], 'K.LS.3.1': ['Says or signs words', 'words'], 'K.LA.6.1': ['Uses words in stories', 'words'],
  'K.FS.2.1': ['Hears first sounds', 'sounds'], 'K.FS.3.1a': ['Letter sounds', 'sounds'],
  'K.LS.1.1b': ['Follows two-step directions', 'listening'], 'K.LS.1.1d': ['Joins chants', 'listening'],
  'K.LS.5.1a': ['Makes sentences', 'sentences'], 'K.W.8.1': ['Draws and writes', 'sentences'],
  'K.R.3.1L': ['Who, where, what in a story', 'stories'], 'K.LS.7.1a': ['Retells in order', 'stories'],
  'K.CC.3.1': ['Jobs and the work people do', 'community'], 'K.DP.5.2': ["Public workers' tasks", 'community'],
  'K.L.5.1c': ['Matches Spanish words', 'espanol'], 'K.L.5.1e': ['Names words in Spanish', 'espanol'], 'K.AO.4.1': ['Follows Spanish directions', 'espanol'],
  'K.L.2.1l': ['Spanish letter sounds', 'espanol'], 'K.L.1.1a': ['Says a Spanish sentence', 'espanol'], 'K.AO.5.1': ['Describes in Spanish', 'espanol'],
  'K.LLI.3.1': ['Spanish story: who, where, what', 'espanol'], 'K.L.1.1f': ['Narrates with verbs in Spanish', 'espanol'],
  'K.F.5': ['Expresses feelings', 'sel'], 'K.P.1': ['Calms down', 'sel'], 'K.P.5': ['Shows empathy', 'sel'], 'K.DP.6.1': ['Shows courtesy', 'sel'], 'K.CCD.4.1': ['Makes fair choices', 'sel'],
  'K.CR1.1.E': ['Stops on cue', 'ef'], 'K.AF1.4.E': ['Switches to a new rule', 'ef'],
};
/** The plain name of a standard ("Says or signs words"); an unknown code is shown as itself. */
export const stdName = (code: string) => NAMES[code]?.[0] ?? code;
/** The skill area id of a standard; unknown codes go last. */
export const stdArea = (code: string): SkillArea | 'other' => NAMES[code]?.[1] ?? 'other';
export const areaName = (id: string) => SKILL_AREAS.find(a => a.id === id)?.name ?? 'Other';
/** Codes grouped by skill area, in teaching order: [[area, codes], …]. */
export function byArea(codes: string[]): [string, string[]][] {
  const order = [...SKILL_AREAS.map(a => a.id as string), 'other'];
  const m = new Map<string, string[]>(); for (const c of codes) { const a = stdArea(c); if (!m.has(a)) m.set(a, []); m.get(a)!.push(c); }
  return order.filter(a => m.has(a)).map(a => [a, m.get(a)!]);
}
/** The staged (Skill) codes: what progress, evidence counts and tomorrow's plan are about. */
export const DEPR_CODES = Object.keys(DEPR).filter(c => DEPR[c].kind === 'Skill');
/** SEL and executive-function codes: observed and shown on their own, never mixed with the skill results. */
export const DEPR_OBSERVATIONS = Object.keys(DEPR).filter(c => DEPR[c].kind === 'Observation');
/** Executive function (final list, Dec 9): five skills, observed across all four units, each with a related DEPR task.
 * Recorded as the child's action, communication mode and any support, separately from English screening points. */
export const EF_OBS = [
  { id: 'EF-WM', name: 'Working memory', related: 'K.LS.1.1b', elof: 'P-ATL 8', from: 'Initial screen item 5 · Move together',
    observe: 'Give both steps once: “Get a picture. Then give it to your partner.” Record the steps completed in order and any repeat needed.' },
  { id: 'EF-ATTN', name: 'Sustained attention', related: 'K.R.3.1L', from: 'Read together',
    observe: 'During a short read-aloud, the child follows a character across several pages. Note when they point, sign or comment about that character and any cue needed to rejoin.' },
  { id: 'EF-REG', name: 'Self-regulation', related: 'K.P.1', from: 'Any part (waiting)',
    observe: 'When waiting becomes difficult, the child chooses a familiar strategy, such as asking for help or taking a break. Note the strategy, any adult support and how the child returns to the activity.' },
  { id: 'EF-STOP', name: 'Inhibitory control', related: 'K.CR1.1.E', elof: 'P-ATL 5', from: 'Move together (Go/Stop)',
    observe: 'During Go/Stop, the child pauses their chosen movement on the stop cue and waits for the restart cue.' },
  { id: 'EF-SWITCH', name: 'Cognitive flexibility', related: 'K.AF1.4.E', elof: 'P-ATL 9', from: 'Brain Break',
    observe: 'Practice one stomp and two claps, then switch to two stomps and one clap. Record how the child adjusts and any model needed.' },
];
/** Codes that apply only when a lesson explicitly does the named activity (final list, Dec 9). */
export const CONDITIONAL_DEPR = [{ code: 'K.FS.2.1f', program: 'English' as DeprProgram,
  when: 'The lesson explicitly asks children to isolate and produce initial, medial and final sounds in an eligible three-phoneme word.' }];
export const DEPR_SOURCE = 'DEPR kindergarten standards, final list (DREAMS, Dec 9 2026): English Program; Bilingual Education Program (Español, Social Studies); SEL; School Health / Physical Education';

/** Each kind of record → the DEPR codes it gives evidence for.
 *  item:N = initial screen / recheck item N · obs:<part> = the class-panel mark for that part · comp:Cn = comprehension
 *  check item · reader = the reader level (placement only, no kindergarten code) · stop = the STOP grid (an observation). */
export const SOURCE_DEPR: Record<string, string[]> = {
  'item:3': ['K.LS.4.1'],                  // select each named action picture (partial evidence of comprehension)
  'item:4': ['K.LS.3.1'],                  // communicate English words from pictures (1 point each; evidence at 3 of 5)
  'item:5': ['K.LS.1.1b'],                 // touch HELP, then give STOP (working memory, EF-WM, recorded separately)
  'item:6': ['K.FS.2.1'],                  // initial /h/ in spoken "help", print out of view
  'item:7': ['K.LS.3.1'],                  // "We help." (when modeled, also K.LS.5.1a With support: fromRecords and deprStatus)
  'item:8': ['K.LS.5.1a'],                 // "I see a ___" (optional, not in the nine points)
  'obs:move': ['K.LS.1.1b'],               // go to the place, then do its action
  'obs:pep': ['K.LS.3.1'],                 // Learn with Pep, one mark: the Power Words (letters K.FS.3.1a need their own mark)
  'obs:pep-words': ['K.LS.3.1'],           // Learn with Pep, Power Words half (when the mark is split)
  'obs:pep-letters': ['K.FS.3.1a'],        // Learn with Pep, letters half: the sound for the printed letter
  'obs:sent': ['K.LS.5.1a'],               // Make Sentences: a statement with the frame
  'obs:feel': ['K.F.5'],                   // Today's feelings check-in, one mark per child (Dec 12): expresses feelings, an observation
  // Brain Break (Dec 11, lib/brainbreak.ts): one mark per child during each activity
  'obs:bb-simon': ['K.LS.4.1'],            // Simon Says: does the right action for the English word (understands spoken language)
  'obs:bb-fivefinger': ['K.P.1'],          // finger breathing: uses a calming strategy (self-management), an observation
  'obs:bb-march': ['K.LS.1.1b'],           // marching: follows both steps, "Lift one knee, then lift the other knee" (a two-step direction)
  // The Closing exit ticket gives evidence on the day's main standard (Unit_Map), passed in by fromRecords.
  'obs:close': [],
  'obs:read': ['K.R.3.1L'],                // who helps, where they meet, what happens
  'obs:comp': ['K.LS.7.1a'],               // puts the story pictures in order
  'comp:C0': ['K.R.3.1L'],                 // identifies a story character
  'comp:C1': ['K.R.3.1L'],                 // identifies who or what is missing (Dec 12: was "the lost object", The Lost Phone)
  'comp:C2': ['K.R.3.1L'],                 // recalls a story event
  'comp:C3': ['K.LS.7.1a'],                // sequences story pictures (first, next, last)
  'comp:C4': ['K.CC.3.1', 'K.LA.6.1'],     // communicates how someone helped (the work people do; a Power Word)
  'reader': [],                            // reader level: placement only (no kindergarten code)
  'stop': ['K.CR1.1.E'],                   // Go/Stop: stops on cue (inhibitory control), an observation
};
/** Observations planned in each lesson part (SEL and executive function), shown apart from the skill standards. */
export const OBS_PART: Record<string, string[]> = { intro: ['K.F.5'], ready: ['K.P.1'], move: ['K.CR1.1.E', 'K.CCD.4.1'], sent: ['K.DP.6.1'], read: ['K.P.5'] };
export const deprOf = (source: string): string[] => SOURCE_DEPR[source] || [];

/** The skill standards each lesson part teaches and assesses (its class-panel question). Parts 1–3 have none; their
 * observations are in OBS_PART. */
export const PART_DEPR: Record<string, string[]> = {
  intro: [], today: [], ready: [],
  move: deprOf('obs:move'), pep: deprOf('obs:pep'), sent: deprOf('obs:sent'), read: deprOf('obs:read'), comp: deprOf('obs:comp'), close: deprOf('obs:close'),
};
/** The initial screen (items 3–7) and the comprehension check, as code lists. */
export const SCREEN_DEPR = [...new Set(['item:3', 'item:4', 'item:5', 'item:6', 'item:7'].flatMap(deprOf))];
export const COMP_DEPR = [...new Set(['comp:C0', 'comp:C1', 'comp:C2', 'comp:C3', 'comp:C4'].flatMap(deprOf))];

/** One child's records → the DEPR codes with evidence (any recorded response counts; not scored / not administered
 * does not). Pure: takes the stored student record. */
export function deprEvidence(s: { obs?: Record<string, string>; b8?: { level?: number | null; items?: Record<string, { score?: string }> }; [k: string]: unknown }, opt: { parts?: boolean } = {}): Set<string> {
  const out = new Set<string>(), x = s as Record<string, unknown>, add = (src: string) => deprOf(src).forEach(c => out.add(c));
  if (opt.parts !== false) for (const [part, v] of Object.entries(s.obs || {})) if (v) add('obs:' + part);   // By part marks (Setup switch)
  const given = (v: unknown) => v !== null && v !== undefined && v !== '';
  [3, 4, 5, 6, 7].forEach((n, i) => { for (const p of ['a', 'r']) { const k = p + (i + 1); if (given(x[k]) && x[k + '_status'] !== 'not_administered') add('item:' + n); } });
  if (x.bonus === 'Completed' || x.bonus === 'Attempted') add('item:8');
  for (const [k, m] of Object.entries(s.b8?.items || {})) if (m?.score === '1' || m?.score === '0') add('comp:' + k);
  if (s.b8?.level) add('reader');
  return out;
}
/** Short label for the feed: the DEPR codes a record counts toward. */
export const deprLabel = (source: string) => { const c = deprOf(source); return c.length ? 'DEPR ' + c.join(', ') : 'No DEPR skill standard (routine)'; };

/* ---------- each child's result on each standard ----------
 * met = correct on their own · sup = correct with a prompt, model or assistance · not = not yet (incorrect).
 * Strengths-based: the best evidence for a standard counts (a later recheck or another record can raise it).
 * Not scored, not administered and missing never count. Item 3 (0–5 words): 5 met, 3–4 with support, else not yet.
 * Items 4–7: 1 point met (item 4: 3 or more of 5 words; with support when the screener recorded a prompt or model), else not yet. Item 8 bonus:
 * Completed met, Attempted with support. Comprehension items: 1 met (with support unless Independent / not recorded),
 * 0 not yet. The reader level is placement only (no code). Class-panel marks only when By part is on; a no-response
 * mark ('nr') is never a result. */
export type DeprMark = 'met' | 'sup' | 'not';
export interface DeprResult { mark: DeprMark; source: string; level?: number }
const RANK: Record<DeprMark, number> = { not: 1, sup: 2, met: 3 };
const COMP_NAME: Record<string, string> = { C0: 'story character', C1: 'who or what is missing', C2: 'story event', C3: 'sequencing', C4: 'how someone helped' };
export function deprStatus(s: { obs?: Record<string, string>; b8?: { level?: number | null; items?: Record<string, { score?: string; support?: string }> }; [k: string]: unknown },
  opt: { parts?: boolean } = {}): Record<string, DeprResult> {
  const out: Record<string, DeprResult> = {}, x = s as Record<string, unknown>;
  const add = (src: string, mark: DeprMark, source: string, level?: number) => deprOf(src).forEach(code => {
    const cur = out[code]; if (!cur || RANK[mark] > RANK[cur.mark]) out[code] = { mark, source, ...(level ? { level } : {}) }; });
  const given = (v: unknown) => v !== null && v !== undefined && v !== '';
  [3, 4, 5, 6, 7].forEach((n, i) => {
    for (const p of ['a', 'r']) {
      const k = p + (i + 1), v = x[k]; if (!given(v) || x[k + '_status'] === 'not_administered' || x[k + '_status'] === 'no_response') continue;
      const num = +(v as number), sup = x[k + '_support'] === 'prompt' || x[k + '_support'] === 'model';
      // item 4 is a word count since Dec 10 (0–5); it is still evidence for K.LS.3.1 at 3 or more words
      const ok = n === 4 ? num >= 3 : num >= 1;
      const mark: DeprMark = n === 3 ? (num >= 5 ? 'met' : num >= 3 ? 'sup' : 'not') : ok ? (sup ? 'sup' : 'met') : 'not';
      add('item:' + n, mark, `${p === 'r' ? 'Recheck' : 'Initial screen'} · item ${n}`);
      // The master list: "Item 7 when modeled at baseline (mark Supported)" is also evidence for K.LS.5.1a
      if (n === 7 && num >= 1 && sup && (!out['K.LS.5.1a'] || out['K.LS.5.1a'].mark === 'not')) out['K.LS.5.1a'] = { mark: 'sup', source: `${p === 'r' ? 'Recheck' : 'Initial screen'} · item 7 (modeled)` };
    }
  });
  if (x.bonus === 'Completed') add('item:8', 'met', 'Initial screen · item 8 (bonus)'); else if (x.bonus === 'Attempted') add('item:8', 'sup', 'Initial screen · item 8 (bonus)');
  for (const [k, m] of Object.entries(s.b8?.items || {})) {
    if (m?.score !== '1' && m?.score !== '0') continue;
    const mark: DeprMark = m.score === '0' ? 'not' : !m.support || m.support === 'Independent' || m.support === 'Not applicable' ? 'met' : 'sup';
    add('comp:' + k, mark, `Comprehension check · ${COMP_NAME[k] || k}`);
  }
  if (s.b8?.level) add('reader', 'met', `Comprehension check · reader Level ${s.b8.level}`, s.b8.level);
  if (opt.parts !== false) for (const [part, v] of Object.entries(s.obs || {})) {
    const mark: DeprMark | null = v === 'ok' ? 'met' : v === 'sup' ? 'sup' : v === 'no' ? 'not' : null;
    if (mark) add('obs:' + part, mark, `Class panel · ${part}`);
  }
  return out;
}
