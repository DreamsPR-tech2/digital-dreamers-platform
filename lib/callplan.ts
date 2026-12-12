/* Who to call (Dec 9): the lesson dashboard shows, for the part on the board, which children to call on and why,
 * straight from the data already recorded (the initial screen, today's class-panel marks, STOP marks and the
 * comprehension check). Every suggestion names its reason so the teacher can see how the data is used in real time.
 *
 * The rules, part by part:
 *  - Learn with Pep: for the word on the board, call first on children who missed that word on the screen (item 3).
 *    For the letter H, children who missed the first sound /h/ in "help" (item 6).
 *  - Move together: children who missed or needed help with the two-step direction (item 5) get the first direction,
 *    with a model; children who kept going on a STOP stand near the adult who gives the signal.
 *  - Make Sentences (levels from Dec 11): the easier frames go to the lowest scorers who struggled with the frame's word.
 *    Level 1 "We ___." uses the Power Word the class picked (help by default; for help, also item 7 "We help."),
 *    Level 2 "I see a ___." the word see. Level 3 "The ___ helps us." goes to the highest scorers.
 *  - Read together: children who missed "help" point to the blue word help; children with the least data today follow
 *    a character across the pages (sustained attention).
 *  - Comprehension: questions from easiest to hardest, highest scorers get the hardest ones.
 *  - Closing: children with the least data recorded today get the easy exit ticket question first.
 * Children marked not here are left out. Pure: takes the stored student records and their screen results. */

export const POWER_WORDS = ['help', 'do', 'see', 'go', 'stop'] as const;
/** Comprehension check items, easiest first (C1 lost object … C4 how someone helped). */
export const COMP_BY_DIFFICULTY: { id: string; label: string }[] = [
  { id: 'C1', label: 'Who or what is missing?' },   // each story names it: comp.asks in the content (Dec 11)
  { id: 'C0', label: 'Who is in the story?' },
  { id: 'C2', label: 'What happened?' },
  { id: 'C3', label: 'What happened first, next, last?' },
  { id: 'C4', label: 'How did someone help?' },
];
/** The word each Make Sentences level practises (board-content.js sentences.levels). */
export const SENT_WORD: Record<number, string> = { 1: 'help', 2: 'see', 3: 'help' };   // Level 1: the picked Power Word when there is one
const SENT_FRAME: Record<number, string> = { 1: 'We ___.', 2: 'I see a ___.', 3: 'The ___ helps us.' };

export interface CallStudent {
  id: string; name: string; present?: boolean; obs?: Record<string, string>; stop?: ('Y' | 'N' | null)[];
  a1_words?: string[]; a1_missed?: string[]; q3?: unknown[]; q5?: unknown[]; q5_sup?: unknown[]; q6?: unknown[]; q7?: unknown[]; q7_sup?: unknown[];
  a3?: number | null; a3_support?: string; a4?: number | null; a5?: number | null; a5_support?: string;
  b8?: { items?: Record<string, { score?: string }> };
  [k: string]: unknown;
}
export interface CallResult { start_total?: number | null; partial_total?: number | null; complete?: boolean }
export interface CallPick { id: string; name: string; why: string }
export interface CallGroup { title: string; how: string; kids: CallPick[] }
export interface CallPlan { part: string; rule: string; groups: CallGroup[] }

const given = (v: unknown) => v !== null && v !== undefined && v !== '';
/** Screen points so far (0–9), or null when the child has no screen yet. */
export const screenScore = (r?: CallResult) => (r ? (given(r.start_total) ? r.start_total! : given(r.partial_total) ? r.partial_total! : null) : null);

/** Did the child miss this Power Word when asked to select it (screen item 3)? null = not asked yet. */
export function missedWord(s: CallStudent, word: string): boolean | null {
  const i = POWER_WORDS.indexOf(word as typeof POWER_WORDS[number]);
  if (i < 0) return null;
  if (Array.isArray(s.q3) && s.q3[i] != null) return s.q3[i] === 'I' || s.q3[i] === 'NR';
  if (Array.isArray(s.a1_missed) && s.a1_missed.includes(word)) return true;
  if (Array.isArray(s.a1_words)) return !s.a1_words.includes(word);
  return null;
}
/** One-row screen item (5, 6 or 7): 'miss' (incorrect), 'help' (correct with a prompt or model), 'ok', or null. */
function oneRow(s: CallStudent, n: 5 | 6 | 7): 'miss' | 'help' | 'ok' | null {
  const rows = s['q' + n] as unknown[] | undefined, sup = s['q' + n + '_sup'] as unknown[] | undefined;
  if (Array.isArray(rows) && rows[0] != null) return rows[0] === 'C' ? (sup?.[0] ? 'help' : 'ok') : 'miss';
  const k = ({ 5: 'a3', 6: 'a4', 7: 'a5' } as const)[n], v = s[k];
  if (!given(v)) return null;
  const helped = s[k + '_support'] === 'prompt' || s[k + '_support'] === 'model';
  return +(v as number) >= 1 ? (helped ? 'help' : 'ok') : 'miss';
}
/** Records about this child today: class-panel marks, STOP marks and comprehension items. */
export function todayData(s: CallStudent): number {
  const obs = Object.values(s.obs || {}).filter(Boolean).length, stops = (s.stop || []).filter(Boolean).length;
  const comp = Object.values(s.b8?.items || {}).filter(m => m?.score === '1' || m?.score === '0').length;
  return obs + stops + comp;
}

type Row = { s: CallStudent; score: number | null };
const lowFirst = (a: Row, b: Row) => (a.score ?? 99) - (b.score ?? 99) || a.s.name.localeCompare(b.s.name);
const highFirst = (a: Row, b: Row) => (b.score ?? -1) - (a.score ?? -1) || a.s.name.localeCompare(b.s.name);
const max13 = 13;   // the initial screen's points (Dec 10); callplan stays free of window for tests
const pts = (r: Row) => (r.score === null ? 'not screened yet' : `screen ${r.score}/${max13}`);
const pick = (r: Row, why: string): CallPick => ({ id: r.s.id, name: r.s.name, why });

export function callPlan(part: string | null, students: CallStudent[], results: CallResult[] = [],
  board: { word?: number; letter?: number; pepPart?: string; sentLevel?: number; sentPick?: string | null; letters?: { L: string }[]; compAsks?: Record<string, string> } = {}, max = 4): CallPlan | null {
  const rows: Row[] = students.map((s, i) => ({ s, score: screenScore(results[i]) })).filter(r => r.s.present !== false);
  if (!part || !rows.length) return null;
  const screened = rows.filter(r => r.score !== null);

  if (part === 'pep') {
    if (board.pepPart === 'letters') {
      const L = board.letters?.[board.letter || 0]?.L || 'H';
      if (L !== 'H') return { part, rule: 'The screen only checks the first sound /h/. For this letter, call on the lowest scorers first.', groups: [
        { title: `Say the ${L} sound`, how: 'Lowest screen scores first.', kids: screened.sort(lowFirst).slice(0, max).map(r => pick(r, pts(r))) }] };
      const miss = rows.filter(r => oneRow(r.s, 6) === 'miss').sort(lowFirst);
      return { part, rule: 'Children who missed the first sound /h/ in “help” on the screen (item 6) say the H sound first.', groups: [
        { title: 'Say the /h/ sound first', how: 'Missed item 6 on the screen.', kids: miss.slice(0, max).map(r => pick(r, 'missed /h/ on item 6 · ' + pts(r))) }] };
    }
    const w = POWER_WORDS[board.word || 0] || 'help', miss = rows.filter(r => missedWord(r.s, w)).sort(lowFirst);
    return { part, rule: `Children who missed “${w}” on the screen (item 3) say it and show it first, while the picture is up.`, groups: [
      { title: `Say and show “${w}”`, how: `Missed “${w}” on item 3.`, kids: miss.slice(0, max).map(r => pick(r, `missed “${w}” on item 3 · ${pts(r)}`)) }] };
  }

  if (part === 'move') {
    const dir = rows.map(r => ({ r, m: oneRow(r.s, 5) })).filter(x => x.m === 'miss' || x.m === 'help').sort((a, b) => lowFirst(a.r, b.r));
    const stops = rows.filter(r => (r.s.stop || []).includes('N'));
    return { part, rule: 'The two-step direction (item 5) and STOP marks so far decide who gets the first turns.', groups: [
      { title: 'Give them the first direction, with a model', how: 'Missed or needed help with the two-step direction (item 5).',
        kids: dir.slice(0, max).map(x => pick(x.r, (x.m === 'miss' ? 'missed' : 'needed a model on') + ' item 5 · ' + pts(x.r))) },
      { title: 'Stand near the adult who calls STOP', how: 'Kept going on a STOP today.',
        kids: stops.slice(0, max).map(r => pick(r, `kept going on ${(r.s.stop || []).filter(v => v === 'N').length} STOP`)) }] };
  }

  if (part === 'sent') {
    const L = board.sentLevel || 1;
    const w = L === 1 && board.sentPick && (POWER_WORDS as readonly string[]).includes(board.sentPick) ? board.sentPick : SENT_WORD[L] || 'help';
    if (L === 3) return { part, rule: 'Level 3 is the hardest frame: the highest scorers get it.', groups: [
      { title: 'Level 3: “The ___ helps us.”', how: 'Highest screen scores first.', kids: screened.sort(highFirst).slice(0, max).map(r => pick(r, pts(r))) }] };
    const struggled = (r: Row) => missedWord(r.s, w) || (w === 'help' && (oneRow(r.s, 7) === 'miss' || oneRow(r.s, 7) === 'help'));
    const first = rows.filter(struggled).sort(lowFirst), rest = screened.filter(r => !struggled(r)).sort(lowFirst);
    const why = (r: Row) => [missedWord(r.s, w) ? `missed “${w}” on item 3` : '', w === 'help' && oneRow(r.s, 7) === 'miss' ? 'missed “We help.” (item 7)' : '',
      w === 'help' && oneRow(r.s, 7) === 'help' ? '“We help.” only with a model (item 7)' : ''].filter(Boolean).join(' · ');
    return { part, rule: `The easier frames go to the lowest scorers who struggled with “${w}”, so they use the word they missed.`, groups: [
      { title: `Level ${L}: “${SENT_FRAME[L]}”`, how: `Struggled with “${w}” on the screen, lowest scores first.`,
        kids: first.slice(0, max).map(r => pick(r, why(r) + ' · ' + pts(r))) },
      ...(first.length < max ? [{ title: 'Then', how: 'Lowest screen scores next.', kids: rest.slice(0, max - first.length).map(r => pick(r, pts(r))) }] : [])] };
  }

  if (part === 'read') {
    const miss = rows.filter(r => missedWord(r.s, 'help')).sort(lowFirst), quiet = [...rows].sort((a, b) => todayData(a.s) - todayData(b.s) || lowFirst(a, b));
    return { part, rule: 'Read-aloud jobs come from the screen and from who has had few turns today.', groups: [
      { title: 'Point to the blue word “help”', how: 'Missed “help” on item 3.', kids: miss.slice(0, max).map(r => pick(r, 'missed “help” on item 3 · ' + pts(r))) },
      { title: 'Follow a character across the pages', how: 'Least data today (sustained attention).', kids: quiet.slice(0, max).map(r => pick(r, `${todayData(r.s)} records today`)) }] };
  }

  if (part === 'comp') {
    const ranked = [...screened].sort(highFirst), qs = [...COMP_BY_DIFFICULTY].reverse();   // hardest first
    const ask = (id: string) => board.compAsks?.[id] || COMP_BY_DIFFICULTY.find(q => q.id === id)!.label;   // the active story's wording
    const groups: CallGroup[] = qs.map((q, i) => ({ title: `${q.id} · ${ask(q.id)}`, how: i === 0 ? 'Hardest question: highest scorers.' : i === qs.length - 1 ? 'Easiest question: lowest scorers.' : '', kids: [] }));
    // Split the class in order of score across the questions, hardest question to the highest scorers.
    // The highest scorer always lands on the hardest question and the lowest on the easiest.
    ranked.forEach((r, k) => { const g = groups[ranked.length < 2 ? 0 : Math.round(k * (qs.length - 1) / (ranked.length - 1))]; if (g.kids.length < max) g.kids.push(pick(r, pts(r))); });
    return { part, rule: `Questions go from easiest (${(ask('C1')).toLowerCase().replace(/\?$/, '')}?) to hardest (${ask('C4').toLowerCase().replace(/\?$/, '')}?). The highest scorers get the hardest ones.`, groups };
  }

  if (part === 'close') {
    const quiet = [...rows].sort((a, b) => todayData(a.s) - todayData(b.s) || lowFirst(a, b));
    return { part, rule: 'Children with the least data recorded today get the easy exit ticket question first, so every child is part of the lesson.', groups: [
      { title: 'Ask them first (easy question)', how: 'Fewest records today.', kids: quiet.slice(0, max).map(r => pick(r, `${todayData(r.s)} records today · ${pts(r)}`)) }] };
  }
  return null;
}
