/* Puerto Rico Department of Education (DEPR) standards for the Dec 1 pilot, as given in
 * "LVBD Grade 8 Dec 1 Pilot Standards" (the pilot team's standards sheet, Nov 30 2026). Its sources:
 *   DEPR English Program · Essential Competencies by Grade Level (2022), pp. 85–91 (Grade 8) and the Kindergarten
 *   section, Core Competencies column (instructional-level targets for the modified curriculum);
 *   DEPR Programa de Español · Competencias esenciales por grado (2022), pp. 48–50.
 * The sheet says to record the Grade 8 expectation and the instructional-level skill in separate fields, so each
 * standard carries its level. Expectation text is the sheet's own brief wording.
 *
 * SOURCE_DEPR ties every kind of record the platform keeps to the codes the sheet assigns it (the screen items are
 * mapped in the sheet's "Instructional targets" table; the Grade 8 codes follow its task descriptions). A record is
 * evidence for a code, never mastery of it. Parts 1–3 (greeting, plan, Brain Break) and the executive function check
 * have no literacy standard in the sheet, so they map to none.
 */
export type DeprLevel = 'Grade 8' | 'Instructional (K)';
export interface DeprStandard { code: string; text: string; program: 'English' | 'Español'; level: DeprLevel }

const S = (code: string, text: string, program: DeprStandard['program'], level: DeprLevel): DeprStandard => ({ code, text, program, level });
export const DEPR: Record<string, DeprStandard> = Object.fromEntries([
  // Grade 8 · English Program essential competencies
  S('8.LS.1.1c', 'Interpret a read-aloud, connecting story elements and recognizing tone or mood.', 'English', 'Grade 8'),
  S('8.LS.1.1d', 'Interpret, give and discuss complex directions.', 'English', 'Grade 8'),
  S('8.LS.5.1a', 'Use a growing repertoire of familiar phrases or compose an original response.', 'English', 'Grade 8'),
  S('8.R.1.1', 'Support interpretations of grade-level texts with evidence.', 'English', 'Grade 8'),
  S('8.FS.4.1a', 'Read on-level text for a purpose and show understanding.', 'English', 'Grade 8'),
  // Grade 8 · Programa de Español
  S('8.LLI.1.1', 'Draw an inference and support it with information from the text.', 'Español', 'Grade 8'),
  S('8.LLI.2.1', 'Trace a central idea through characters and events and summarize the text.', 'Español', 'Grade 8'),
  // Instructional targets for the modified curriculum (DEPR English, Kindergarten core competencies)
  S('K.LA.4.1a', 'Use an illustration and context to figure out an unfamiliar word.', 'English', 'Instructional (K)'),
  S('K.LA.6.1', 'Use vocabulary learned through conversation or shared reading.', 'English', 'Instructional (K)'),
  S('K.LS.1.1b', 'Carry out a spoken two-step direction.', 'English', 'Instructional (K)'),
  S('K.FS.2.1f', 'Isolate and pronounce sounds in three-phoneme words.', 'English', 'Instructional (K)'),
  S('K.LS.1.1d', 'Repeat and respond to a chant, song, poem or rhyme.', 'English', 'Instructional (K)'),
  S('K.LS.5.1a', 'Form a statement using a starter or model.', 'English', 'Instructional (K)'),
].map(x => [x.code, x]));
export const DEPR_CODES = Object.keys(DEPR);
export const DEPR_SOURCE = 'DEPR English Program (2022) · Programa de Español (2022), from the Dec 1 pilot standards sheet';

/** Each kind of record → the DEPR codes it gives evidence for.
 *  item:N = initial screen / recheck item N · obs:<part> = the class-panel mark for that part · comp:Cn = comprehension
 *  check item · reader = the comprehension check's reader level. */
export const SOURCE_DEPR: Record<string, string[]> = {
  'item:3': ['K.LA.4.1a'],                 // receptive vocabulary
  'item:4': ['K.LA.6.1'],                  // expressive vocabulary
  'item:5': ['K.LS.1.1b', '8.LS.1.1d'],    // two-step direction
  'item:6': ['K.FS.2.1f'],                 // target sound
  'item:7': ['K.LS.1.1d', '8.LS.5.1a'],    // anchor sentence (chant, familiar phrase)
  'item:8': ['K.LS.5.1a', '8.LS.5.1a'],    // sentence frame (bonus)
  'obs:move': ['K.LS.1.1b', '8.LS.1.1d'],  // go to the place, then do its action
  'obs:wall': ['K.LA.6.1'],                // shows or says the Power Words
  'obs:pep': ['K.FS.2.1f'],                // links each letter to its sound
  'obs:read': ['8.LS.1.1c'],               // answers who or what about the reader
  'obs:comp': ['8.LS.1.1c'],               // puts the story pictures in order
  'comp:C0': ['8.LS.1.1c'],                // identifies a story character
  'comp:C1': ['8.LS.1.1c'],                // identifies the lost object
  'comp:C2': ['8.LS.1.1c'],                // recalls a story event
  'comp:C3': ['8.LS.1.1c', '8.LLI.2.1'],   // sequences story pictures (three-event retell)
  'comp:C4': ['8.R.1.1', '8.LLI.1.1'],     // communicates how someone helped (evidence, inference)
  'reader': ['8.FS.4.1a'],                 // reads the on-level reader
};
export const deprOf = (source: string): string[] => SOURCE_DEPR[source] || [];

/** What each lesson part teaches and assesses (its class-panel question). Parts 1–3 have no literacy standard. */
export const PART_DEPR: Record<string, string[]> = {
  intro: [], today: [], ready: [],
  move: deprOf('obs:move'), wall: deprOf('obs:wall'), pep: deprOf('obs:pep'), read: deprOf('obs:read'), comp: deprOf('obs:comp'),
};
/** The initial screen (items 3–7) and the comprehension check, as code lists. */
export const SCREEN_DEPR = [...new Set(['item:3', 'item:4', 'item:5', 'item:6', 'item:7'].flatMap(deprOf))];
export const COMP_DEPR = [...new Set(['comp:C0', 'comp:C1', 'comp:C2', 'comp:C3', 'comp:C4', 'reader'].flatMap(deprOf))];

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
export const deprLabel = (source: string) => { const c = deprOf(source); return c.length ? 'DEPR ' + c.join(', ') : 'No DEPR literacy standard (self-regulation)'; };

/* ---------- each child's result on each standard ----------
 * met = correct on their own · sup = correct with a prompt, model or assistance · not = not yet (incorrect).
 * Strengths-based: the best evidence for a standard counts (a later recheck or another record can raise it).
 * Not scored, not administered and missing never count. Item 3 (0–5 words): 5 met, 3–4 with support, else not yet.
 * Items 4–7: 1 point met (with support when the screener recorded a prompt or model), 0 not yet. Item 8 bonus:
 * Completed met, Attempted with support. Comprehension items: 1 met (with support unless Independent / not recorded),
 * 0 not yet. The reader level counts as met at that level. Class-panel marks only when By part is on. */
export type DeprMark = 'met' | 'sup' | 'not';
export interface DeprResult { mark: DeprMark; source: string; level?: number }
const RANK: Record<DeprMark, number> = { not: 1, sup: 2, met: 3 };
const COMP_NAME: Record<string, string> = { C0: 'story character', C1: 'lost object', C2: 'story event', C3: 'sequencing', C4: 'how someone helped' };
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
      const mark: DeprMark = n === 3 ? (num >= 5 ? 'met' : num >= 3 ? 'sup' : 'not') : num >= 1 ? (sup ? 'sup' : 'met') : 'not';
      add('item:' + n, mark, `${p === 'r' ? 'Recheck' : 'Initial screen'} · item ${n}`);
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
