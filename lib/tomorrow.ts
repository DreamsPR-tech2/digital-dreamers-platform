/* Tomorrow's plan, built from today's records and aligned to the DEPR standards (Nov 30, replaces lib/plan.ts's plan).
 *
 *  Step 1 · Collected: the initial screen (and recheck), the comprehension check, the executive function check,
 *           attendance (and the By part marks only when By part is on).
 *  Step 2 · By standard: each child's result on each DEPR standard (lib/standards.ts deprStatus: met / with support /
 *           not yet; not scored never counts), counted for the children here.
 *  Step 3 · Tomorrow: one fixed rule per group of standards (RULES). Children "not yet" on any standard of the group:
 *           half or more of the children with evidence → a whole-class change; one or more → a named small group;
 *           none → the part stays the same. Then each child: reading level, strengths (standards met), and up to two
 *           focus standards, each with its support.
 * Every line carries "because": the standards and the numbers behind it. Pure: no window, so it runs in tests. */
import { DEPR, deprStatus, type DeprMark } from './standards.ts';
import { missedWords, nextSchoolDay } from './plan.ts';

export interface TStudent { id: string; no: number; name: string; present?: boolean; stop?: ('Y' | 'N' | null)[]; obs?: Record<string, string>; [k: string]: unknown }
export interface TResult { complete: boolean; start_total: number | null; start_level: number | null; rescreen_needed: boolean; rescreen_done: boolean }
export interface TInput {
  students: TStudent[]; results: TResult[];
  summary: { class_level: number | null; level_counts: Record<number, number>; stop_percent: number | null; stop_yes: number; stop_no: number };
  content: { boxes: { id: string; n: number; title: string }[]; words: { en: string; es: string }[]; letters: { L: string; word: string }[]; brainBreaks: { id: string; en: string }[] };
  brainBreaksUsed: string[]; date: string; byPart?: boolean;
}
export type Scope = 'class' | 'group' | 'same';
export interface ClassLine { id: string; part: string; text: string; scope: Scope; because: string; codes: string[]; children: string[] }
export interface KidPlan { id: string; level: number | null; strengths: string[]; focus: { code: string; support: string }[]; notes: string[] }
export interface StdRow { code: string; met: number; sup: number; not: number; none: number }
export interface TPlan {
  date: string; label: string; rows: StdRow[]; lines: ClassLine[]; kids: Record<string, KidPlan>;
  board: { level: number | null; bb: string | null; word: number; letter: number }; boardWhy: { level: string; bb: string; word: string; letter: string };
  stats: { changes: number; children: number; here: number; total: number; records: number };
}

/** The rules: each group of standards, the part of the lesson where it is taught, and what changes tomorrow. */
export interface Rule { id: string; codes: string[]; part: string; whole: string; group: string; support: string; same: string }
export const RULES: Rule[] = [
  { id: 'words', codes: ['K.LA.4.1a', 'K.LA.6.1'], part: 'wall', whole: 'Pre-teach the Power Words before the reader; start the word wall on the word most children missed',
    group: 'Pre-teach their missed Power Words with picture cards before the reader', support: 'Pre-teach the Power Words they missed, with picture cards', same: 'Five Power Words, one card at a time' },
  { id: 'sound', codes: ['K.FS.2.1f'], part: 'pep', whole: 'Open Letters with a 2-minute /h/ sound game (“help or see?”)',
    group: 'A 2-minute /h/ sound game in a small group, before Letters', support: '/h/ sound game: “What sound does help start with?”', same: 'H · D · S · G with the word for each' },
  { id: 'direction', codes: ['K.LS.1.1b', '8.LS.1.1d'], part: 'move', whole: 'In the game, model each place’s action first, then GO; First · Next cards on the board',
    group: 'A partner to copy in the game, with First · Next cards', support: 'First · Next cards; the action modeled first', same: 'The game as today: GO and STOP at the four places' },
  { id: 'phrase', codes: ['K.LS.1.1d', '8.LS.5.1a', 'K.LS.5.1a'], part: 'intro', whole: 'Open the day with the “We help!” chant, then the frame “I see a ___”',
    group: 'Echo “We help.” with a partner, then on their own', support: 'Echo “We help.” with a partner, then say it alone', same: 'The greeting and the date, as today' },
  { id: 'story', codes: ['8.LS.1.1c', '8.LLI.2.1'], part: 'comp', whole: 'Before reading on, retell the story with the three picture cards: First · Next · Last',
    group: 'Called first for the retell, with First · Next · Last cards', support: 'Retell with First · Next · Last picture cards', same: 'The retell with the three story cards' },
  { id: 'evidence', codes: ['8.R.1.1', '8.LLI.1.1'], part: 'comp', whole: 'Model “How do you know?”: point to the line in the text that shows how someone helped',
    group: 'Find the line that shows how someone helped, with an adult', support: 'Point to the line in the text that shows how someone helped', same: 'Ask how someone helped, as today' },
];
const RULE_OF = Object.fromEntries(RULES.flatMap(r => r.codes.map(c => [c, r])));
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const fmtDay = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

export function buildTomorrow(inp: TInput): TPlan {
  const { students, results, summary: sm, content: C } = inp;
  const here = students.filter(s => s.present !== false);
  const st = Object.fromEntries(students.map(s => [s.id, deprStatus(s as never, { parts: inp.byPart })]));
  const res = (s: TStudent) => results[students.indexOf(s)];
  const P: TPlan = { date: nextSchoolDay(inp.date), label: '', rows: [], lines: [], kids: {},
    board: { level: sm.class_level, bb: inp.brainBreaksUsed[inp.brainBreaksUsed.length - 1] || null, word: 0, letter: 0 },
    boardWhy: { level: '', bb: '', word: 'Starts on HELP, the first Power Word', letter: 'Starts on H, the first letter' },
    stats: { changes: 0, children: 0, here: here.length, total: students.length, records: 0 } };
  P.label = fmtDay(P.date);

  // Step 2 · each standard, counted for the children here
  P.rows = Object.keys(DEPR).map(code => { const r: StdRow = { code, met: 0, sup: 0, not: 0, none: 0 };
    here.forEach(s => { const m = st[s.id][code]?.mark; if (m) r[m]++; else r.none++; }); return r; });
  P.stats.records = here.reduce((a, s) => a + Object.keys(st[s.id]).length, 0);
  const line = (l: Omit<ClassLine, 'children'> & { children?: string[] }) => P.lines.push({ children: [], ...l });

  // Step 3 · the class: one line per rule
  const missCount: Record<string, number> = {};
  here.forEach(s => missedWords(s as never).forEach(w => (missCount[w] = (missCount[w] || 0) + 1)));
  const missed = Object.entries(missCount).sort((a, b) => b[1] - a[1]);
  for (const r of RULES) {
    const withEv = here.filter(s => r.codes.some(c => st[s.id][c])), notYet = withEv.filter(s => r.codes.some(c => st[s.id][c]?.mark === 'not'));
    const codes = r.codes.join(' · ');
    if (!withEv.length) { line({ id: r.id, part: r.part, text: r.same, scope: 'same', codes: r.codes, because: `${codes}: no evidence recorded today` }); continue; }
    const because = `${codes}: ${notYet.length} of ${withEv.length} children not yet`;
    if (notYet.length && notYet.length * 2 >= withEv.length) {
      let text = r.whole;
      if (r.id === 'words' && missed.length) { text = `Pre-teach ${missed.map(([w, n]) => `${w.toUpperCase()} (${n})`).join(' · ')} before the reader; the word wall starts on ${missed[0][0].toUpperCase()}`;
        const wi = C.words.findIndex(w => w.en === missed[0][0]); if (wi >= 0) { P.board.word = wi; P.boardWhy.word = `Starts on ${missed[0][0].toUpperCase()}: missed by ${missed[0][1]} on item 3`; } }
      if (r.id === 'sound') { const hi = C.letters.findIndex(l => l.L === 'H'); if (hi >= 0) { P.board.letter = hi; P.boardWhy.letter = `Starts on H: ${notYet.length} not yet on the /h/ sound`; } }
      line({ id: r.id, part: r.part, text, scope: 'class', codes: r.codes, because, children: notYet.map(s => s.id) });
    } else if (notYet.length) line({ id: r.id, part: r.part, text: `${r.group}: ${notYet.map(s => s.name).join(', ')}`, scope: 'group', codes: r.codes, because, children: notYet.map(s => s.id) });
    else line({ id: r.id, part: r.part, text: r.same, scope: 'same', codes: r.codes, because: `${codes}: all ${withEv.length} children with evidence met it or met it with support` });
  }
  // the reader level (8.FS.4.1a): the class reads at the level most children reached on the initial screen
  const L = sm.class_level;
  if (L) {
    const below = here.filter(s => (res(s)?.start_level || 0) && res(s).start_level! < L), above = here.filter(s => (res(s)?.start_level || 0) > L);
    P.boardWhy.level = `Level ${L}: the level most children reached on the initial screen`;
    line({ id: 'reader', part: 'read', scope: 'same', codes: ['8.FS.4.1a'], text: `Reader Level ${L} for the whole class`,
      because: `Initial screen: Level 1 ${sm.level_counts[1] || 0} · Level 2 ${sm.level_counts[2] || 0} · Level 3 ${sm.level_counts[3] || 0}` });
    if (below.length) line({ id: 'reader-below', part: 'read', scope: 'group', codes: ['8.FS.4.1a'], text: `Re-read the Level ${L - 1} pages with an adult: ${below.map(s => s.name).join(', ')}`,
      because: `Initial screen level below the class level (Level ${L})`, children: below.map(s => s.id) });
    if (above.length) line({ id: 'reader-above', part: 'read', scope: 'group', codes: ['8.FS.4.1a'], text: `Read the Level ${L + 1} story aloud and lead: ${above.map(s => s.name).join(', ')}`,
      because: `Initial screen level above the class level (Level ${L})`, children: above.map(s => s.id) });
  } else { P.boardWhy.level = 'Set from the initial screen'; line({ id: 'reader', part: 'read', scope: 'same', codes: ['8.FS.4.1a'], text: 'Reader level from the initial screen', because: 'No initial screen saved yet' }); }
  // executive function (self-regulation, no DEPR standard)
  const stopNo = here.filter(s => { const v = (s.stop || []).filter(Boolean); return v.filter(x => x === 'N').length > v.filter(x => x === 'Y').length; });
  if (sm.stop_percent !== null && sm.stop_percent < 50) {
    P.board.bb = 'calm'; P.boardWhy.bb = `Calm Breathing: ${sm.stop_percent}% stopped on cue`;
    line({ id: 'stop', part: 'move', scope: 'class', codes: [], text: 'Start with Calm Breathing; repeat stop-and-go before adding a new skill',
      because: `Executive function: stopped on ${sm.stop_yes} of ${sm.stop_yes + sm.stop_no} STOPs (${sm.stop_percent}%)` });
  } else if (sm.stop_percent !== null) { P.boardWhy.bb = P.board.bb ? 'Used today, and most children stopped on cue' : 'The teacher picks';
    line({ id: 'stop', part: 'move', scope: 'same', codes: [], text: 'Keep the stop-and-go routine', because: `Executive function: ${sm.stop_percent}% stopped on cue` }); }
  else P.boardWhy.bb = P.board.bb ? 'Used today' : 'The teacher picks';
  if (stopNo.length) line({ id: 'stop-near', part: 'move', scope: 'group', codes: [], text: `Stand next to the leader for STOP: ${stopNo.map(s => s.name).join(', ')}`,
    because: 'Executive function: missed more STOPs than they made', children: stopNo.map(s => s.id) });
  const away = students.filter(s => s.present === false), open = here.filter(s => res(s)?.rescreen_needed && !res(s)?.rescreen_done);
  if (away.length) line({ id: 'away', part: 'intro', scope: 'group', codes: [], text: `Catch-up first, then the initial screen: ${away.map(s => s.name).join(', ')}`, because: 'Not here today', children: away.map(s => s.id) });
  if (open.length) line({ id: 'recheck', part: 'comp', scope: 'group', codes: [], text: `Finish the recheck at centers: ${open.map(s => s.name).join(', ')}`, because: 'In the bottom three, recheck not finished', children: open.map(s => s.id) });

  // Step 3 · each child
  for (const s of students) {
    const r = st[s.id], rr = res(s);
    const strengths = Object.keys(r).filter(c => r[c].mark === 'met');
    const focus: KidPlan['focus'] = [];
    for (const rule of RULES) { if (focus.length >= 2) break;
      const c = rule.codes.find(code => r[code]?.mark === 'not'); if (!c) continue;
      const words = rule.id === 'words' ? missedWords(s as never) : [];
      focus.push({ code: c, support: words.length ? `Pre-teach ${words.map(w => w.toUpperCase()).join(', ')}, with picture cards` : rule.support }); }
    const notes: string[] = [];
    if (s.present === false) notes.push('Not here today: catch-up first, then the initial screen');
    if (stopNo.some(x => x.id === s.id)) notes.push('Stands next to the leader for STOP');
    if (open.some(x => x.id === s.id)) notes.push('Finish the recheck at centers');
    P.kids[s.id] = { id: s.id, level: rr?.start_level ?? null, strengths, focus, notes };
  }
  P.stats.changes = P.lines.filter(l => l.scope !== 'same').length;
  P.stats.children = students.filter(s => P.kids[s.id].focus.length || P.kids[s.id].notes.length).length;
  return P;
}
export const markOf = (s: Record<string, { mark: DeprMark }>, code: string) => s[code]?.mark || null;
export { RULE_OF };
