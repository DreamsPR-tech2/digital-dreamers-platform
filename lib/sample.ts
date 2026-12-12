/* Sample lesson responses for the 8 fictional children, for demos only.
 * Fills one board box at a time (so the class panel can be shown filling in live) or the whole lesson.
 * Only children with a fictional profile are touched; the UI offers this only while the demo roster is loaded.
 */
import { childByName } from './children.ts';
import type { Obs } from './runtime.tsx';

type S = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/* per child: box observations; initial screen (13-point: item 3 words shown, item 4 how many words + support, item 5 steps,
 * item 6 sound, item 7 words of "We help." + support), bonus, mode, engaged; recheck (the same screen again: r-fields); stop marks */
type QC = { words: string[]; count: number; sup4?: string; steps: [number, boolean]; sup5?: string; sound: boolean; anchor: number; sup7?: string };
const SAMPLE: Record<string, { obs: Record<string, Obs>; qc: QC; bonus?: string;
  mode: string; engaged: boolean; note?: string; zero?: Record<string, string>; re?: Record<string, unknown>; stop?: ('Y' | 'N')[]; help?: string[] }> = {
  natalia: { obs: { intro: 'ok', today: 'ok', ready: 'ok', move: 'ok', pep: 'sup', sent: 'ok', read: 'ok', comp: 'ok', close: 'ok' },
    qc: { words: ['help', 'do', 'see', 'go', 'stop'], count: 5, steps: [2, true], sound: true, anchor: 2 }, bonus: 'Completed', mode: 'Spanish', engaged: true },
  joaquin: { obs: { intro: 'ok', today: 'ok', ready: 'ok', move: 'sup', pep: 'no', sent: 'sup', read: 'sup', comp: 'ok', close: 'ok' },
    qc: { words: ['help', 'go', 'stop'], count: 2, sup4: 'model', steps: [2, true], sup5: 'prompt', sound: false, anchor: 2, sup7: 'prompt' }, mode: 'AAC', engaged: true,
    re: { r1: 4, r1_status: 'correct', r1_words: ['help', 'do', 'go', 'stop'], r2: 4, r2_status: 'correct', r2_count: 4, r3: 1, r3_status: 'correct', r4: 1, r4_status: 'correct', r5: 1, r5_status: 'correct' }, stop: ['Y', 'Y', 'N', 'Y', 'Y'], help: ['help_asked'] },
  zoe:     { obs: { intro: 'ok', today: 'ok', ready: 'ok', move: 'ok', pep: 'ok', sent: 'ok', read: 'ok', comp: 'sup', close: 'ok' },
    qc: { words: ['help', 'do', 'see', 'go', 'stop'], count: 5, steps: [2, true], sound: true, anchor: 1 }, bonus: 'Attempted', mode: 'speech', engaged: true },
  mason:   { obs: { intro: 'ok', today: 'sup', ready: 'sup', move: 'ok', pep: 'sup', sent: 'ok', read: 'sup', comp: 'sup', close: 'ok' },
    qc: { words: ['help', 'do', 'see', 'go', 'stop'], count: 4, steps: [1, true], sup5: 'prompt', sound: false, anchor: 1 }, mode: 'speech', engaged: true,
    stop: ['N', 'Y', 'N', 'N', 'Y'], help: ['help_offered'] },
  luna:    { obs: { intro: 'ok', today: 'sup', ready: 'sup', move: 'sup', pep: 'no', sent: 'sup', read: 'no', comp: 'sup', close: 'ok' },
    qc: { words: ['help'], count: 1, sup4: 'model', steps: [1, true], sup5: 'model', sound: false, anchor: 2, sup7: 'model' }, mode: 'sign', engaged: true,
    zero: { a4: 'Did not seem to understand' }, stop: ['Y', 'Y', 'Y', 'N', 'Y'], help: ['support'] },
  thiago:  { obs: { intro: 'ok', today: 'ok', ready: 'no', move: 'sup', pep: 'ok', sent: 'ok', read: 'sup', comp: 'no', close: 'ok' },
    qc: { words: ['help', 'see', 'go', 'stop'], count: 3, steps: [2, false], sound: false, anchor: 1 }, mode: 'pointing', engaged: false,
    note: 'Needed headphones during the game; engaged again after Calm Breathing', stop: ['N', 'N', 'Y', 'N', 'N'], help: ['support'] },
  elias:   { obs: { intro: 'sup', today: 'ok', ready: 'ok', move: 'ok', pep: 'sup', sent: 'sup', read: 'ok', comp: 'ok', close: 'ok' },
    qc: { words: ['help', 'go', 'stop'], count: 3, sup4: 'prompt', steps: [2, true], sound: true, anchor: 1 }, mode: 'speech', engaged: true },
  aurora:  { obs: { intro: 'ok', today: 'ok', ready: 'ok', move: 'no', pep: 'sup', sent: 'sup', read: 'sup', comp: 'sup', close: 'ok' },
    qc: { words: ['help', 'stop'], count: 2, steps: [2, true], sound: false, anchor: 2 }, mode: 'Spanish', engaged: true,
    stop: ['Y', 'Y', 'Y', 'Y', 'N'], help: ['help_asked'] },
};
/** Writes one sample initial screen in the same fields the Assess screen records (score + status per item). */
function writeQC(s: S, q: QC, mode: string) {
  const st = (v: number) => (v > 0 ? 'correct' : 'attempted');
  s.a1_words = q.words.slice(); s.a1_done = true; s.a1 = q.words.length; s.a1_status = st(s.a1);
  s.a2_count = q.count; s.a2_mode = mode; s.a2_support = q.sup4 || 'independent'; s.a2 = q.count; s.a2_status = st(s.a2);
  s.a3_steps = q.steps[0]; s.a3_in_order = q.steps[0] === 2 ? q.steps[1] : null; s.a3_support = q.sup5 || 'independent';
  s.a3 = q.steps[0] === 2 && q.steps[1] ? 1 : 0; s.a3_status = st(s.a3);
  s.a4_sound = q.sound; s.a4 = q.sound ? 1 : 0; s.a4_status = st(s.a4);
  s.a5_anchor = q.anchor; s.a5_mode = mode; s.a5_support = q.sup7 || 'independent'; s.a5 = q.anchor === 2 ? 1 : 0; s.a5_status = st(s.a5);
}
const STOP_WATCH = ['joaquin', 'mason', 'luna', 'thiago', 'aurora'];

const pid = (s: S) => childByName(s.name)?.id || '';
const at = (base: number, mins: number) => new Date(base + mins * 60000).toISOString();

export function fillBox(d: S, box: string, nowISO: string) {
  const t0 = Date.parse(nowISO) - 40 * 60000;
  for (const s of d.students as S[]) {
    const p = SAMPLE[pid(s)]; if (!p) continue;
    if (box === 'intro' && s.present === undefined) { s.present = true; s.present_at = at(t0, 1); }
    if (s.present === false) continue;
    if (!s.obs?.[box]) s.obs = { ...(s.obs || {}), [box]: p.obs[box] }; // never overwrite what a teacher recorded
    if (box === 'pep' && !s.obs['pep-letters']) s.obs = { ...s.obs, 'pep-letters': p.obs.pep === 'ok' ? 'ok' : p.obs.pep === 'no' ? 'no' : 'sup' };   // Dec 12: the letters mark
  }
  if (box === 'ready' && !d.activity.brainBreaks.length) d.activity.brainBreaks.push({ id: 'march', at: at(t0, 6), by: 'Sample' });
  if (box === 'move') fillStops(d, t0);
}
function fillStops(d: S, t0: number) {
  const places = ['school', 'mall', 'fort', 'firehouse', 'school'];
  if (!d.activity.draws.length) places.forEach((pl, i) => {
    d.activity.draws.push({ place: pl, at: at(t0, 9 + i * 2), by: 'Sample', how: 'spin' });
    d.activity.stops.push({ n: i + 1, place: pl, at: at(t0, 10 + i * 2), by: 'Sample' });
  });
  d.stop.turns = Math.max(d.stop.turns, 5); d.stop.turn = 5;
  for (const s of d.students as S[]) {
    const id = pid(s), p = SAMPLE[id]; if (!p || !STOP_WATCH.includes(id)) continue;
    if (!d.stop.watched.includes(s.id)) d.stop.watched.push(s.id);
    if ((s.stop || []).some(Boolean)) continue; // already marked by the teacher
    s.stop = (p.stop || []).slice(); (p.help || []).forEach(h => (s[h] = at(t0, 14))); s.game_engaged = p.engaged;
  }
}
export function fillQuickCheck(d: S, nowISO: string, withSecond = true) {
  const t0 = Date.parse(nowISO) - 35 * 60000; let k = 0;
  for (const s of d.students as S[]) {
    const p = SAMPLE[pid(s)]; if (!p || s.present === false) continue;
    if (['a1', 'a2', 'a3', 'a4', 'a5'].some(k => s[k] !== null && s[k] !== undefined)) continue; // already (partly) screened
    writeQC(s, p.qc, p.mode);
    s.zero_notes = { ...(p.zero || {}) }; s.bonus = p.bonus ?? null;
    s.response_mode = p.mode; s.engaged = p.engaged; s.engagement_note = p.note || '';
    s.started_at = at(t0, k * 3); s.finished_at = at(t0, k * 3 + 2.5); s.screened_by = 'Sample'; k++;
    if (withSecond && p.re) { Object.assign(s, p.re); s.re_started_at = at(t0, 30); }
  }
}
/** The comprehension check (box 8) for each sample child, consistent with their part 8 mark: on their own → all five
 * correct and independent; with support → correct with prompts, the inference item not yet; not yet → mostly incorrect.
 * Reader level = the child's initial screen level. Skips a child who already has a comprehension check. */
export function fillComprehension(d: S, nowISO: string) {
  const ME = (score: string, support = 'Independent', mode = 'Speech') => ({ score, support: score === 'NS' ? '' : support, mode: score === 'NS' ? '' : mode, note: '' });
  for (const s of d.students as S[]) {
    const p = SAMPLE[pid(s)]; if (!p || s.present === false || s.b8?.items) continue;
    const m = p.obs.comp, mode = p.mode === 'AAC' ? 'AAC' : p.mode === 'pointing' ? 'Pointing' : 'Speech';
    const level = (globalThis as unknown as { WeHelpScoring: { student(r: unknown): { start_level: number | null } } }).WeHelpScoring.student(s).start_level || 2;   // the placement rule (Dec 10), as on the Assess screen
    const items = m === 'ok'
      ? { C0: ME('1', 'Independent', mode), C1: ME('1', 'Independent', mode), C2: ME('1', 'Independent', mode), C3: ME('1', 'Independent', mode), C4: ME('1', 'Independent', mode) }
      : m === 'sup'
      ? { C0: ME('1', 'Independent', mode), C1: ME('1', 'Visual prompt', mode), C2: ME('1', 'Verbal prompt', mode), C3: ME('1', 'Visual prompt', mode), C4: ME('0', '', mode) }
      : { C0: ME('1', 'Modeling', mode), C1: ME('0', '', mode), C2: ME('0', '', mode), C3: ME('0', '', mode), C4: ME('NS') };
    s.b8 = { level, sequence: m === 'no' ? 'Two pictures' : 'Three pictures', items, at: nowISO, observer: 'Sample' };
  }
}
export function fillAll(d: S, nowISO: string) {
  for (const b of ['intro', 'today', 'ready', 'move', 'pep', 'sent', 'read', 'comp', 'close']) fillBox(d, b, nowISO);
  fillQuickCheck(d, nowISO);
  fillComprehension(d, nowISO);
  if (!d.levelLog.length) d.levelLog.push({ at: nowISO, by: 'Sample', level: 2, recommended: 2, source: 'quick check', reason: '' });
}
export const sampleReady = (d: S) => (d.students as S[]).some(s => SAMPLE[pid(s)]);
