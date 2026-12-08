/* Live demo: a lesson already under way, so a visitor sees real data the moment they open a room.
 * About 25 minutes in: 7 of the 8 fictional children here (Elías away), parts 1–4 recorded, four STOPs in the game,
 * five initial screens done and Luna's halfway. The board is moved to part 5 (Learn with Pep) separately.
 * Recorded by role, not by name (the teacher leads; the assistant screens; the co-teacher records parts). Pure: runs in tests.
 */
type S = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Obs = 'ok' | 'sup' | 'no' | 'nr';

const HERE = ['Natalia', 'Joaquín', 'Zoe', 'Mason', 'Luna', 'Thiago', 'Aurora'];
const PARTS: Record<string, Record<string, Obs>> = {
  intro: { Natalia: 'ok', 'Joaquín': 'ok', Zoe: 'ok', Mason: 'ok', Luna: 'ok', Thiago: 'ok', Aurora: 'ok' },
  today: { Natalia: 'ok', 'Joaquín': 'ok', Zoe: 'ok', Mason: 'sup', Luna: 'sup', Thiago: 'ok', Aurora: 'ok' },
  ready: { Natalia: 'ok', 'Joaquín': 'ok', Zoe: 'ok', Mason: 'sup', Luna: 'sup', Thiago: 'no', Aurora: 'ok' },
  move: { Natalia: 'ok', 'Joaquín': 'sup', Zoe: 'ok', Mason: 'ok', Luna: 'sup', Thiago: 'sup', Aurora: 'no' },
  pep: { Natalia: 'ok', Zoe: 'ok', 'Joaquín': 'sup', Aurora: 'sup' },   // part 5 (Learn with Pep), still being recorded
};
const PART_BY: Record<string, string> = { intro: 'Assistant', today: 'Assistant', ready: 'Co-teacher', move: 'Co-teacher', pep: 'Co-teacher' };
const STOPS: Record<string, ('Y' | 'N')[]> = { 'Joaquín': ['Y', 'Y', 'N', 'Y'], Mason: ['N', 'Y', 'N', 'N'], Luna: ['Y', 'Y', 'Y', 'N'], Thiago: ['N', 'N', 'Y', 'N'], Aurora: ['Y', 'Y', 'Y', 'Y'] };
const PLACES = ['school', 'mall', 'fort', 'firehouse'];
type QC = { words: string[]; count?: number; sup4?: string; steps?: [number, boolean]; sup5?: string; sound?: boolean; anchor?: number; sup7?: string; mode: string; part?: boolean };
const SCREENS: [string, QC][] = [
  ['Natalia', { words: ['help', 'do', 'see', 'go', 'stop'], count: 5, steps: [2, true], sound: true, anchor: 2, mode: 'Spanish' }],
  ['Zoe', { words: ['help', 'do', 'see', 'go', 'stop'], count: 5, steps: [2, true], sound: true, anchor: 1, mode: 'speech' }],
  ['Mason', { words: ['help', 'do', 'see', 'go', 'stop'], count: 4, steps: [1, true], sup5: 'prompt', sound: false, anchor: 1, mode: 'speech' }],
  ['Joaquín', { words: ['help', 'go', 'stop'], count: 2, sup4: 'model', steps: [2, true], sup5: 'prompt', sound: false, anchor: 2, sup7: 'prompt', mode: 'AAC' }],
  ['Aurora', { words: ['help', 'stop'], count: 2, steps: [2, true], sound: false, anchor: 2, mode: 'Spanish' }],
  ['Luna', { words: ['help'], mode: 'sign', part: true }],
];

/** True when nothing has been recorded in this lesson yet (a fresh room). */
export const isBlank = (d: S) => !(d.students as S[]).some(s => s.present !== undefined || Object.keys(s.obs || {}).length);

export function seedMidLesson(d: S, nowISO: string) {
  const t0 = Date.parse(nowISO) - 26 * 60000, at = (m: number) => new Date(t0 + m * 60000).toISOString();
  const kid = (name: string) => (d.students as S[]).find(s => s.name === name);
  for (const s of d.students as S[]) {
    const i = HERE.indexOf(s.name);
    s.present = i >= 0; if (i >= 0) s.present_at = at(1 + i * 0.2);
    s.recorded_by = 'Teacher';
  }
  for (const [part, marks] of Object.entries(PARTS)) for (const [name, v] of Object.entries(marks)) {
    const s = kid(name); if (!s) continue; s.obs = { ...(s.obs || {}), [part]: v }; s.recorded_by = PART_BY[part];
  }
  d.activity.brainBreaks.push({ id: 'march', at: at(6), by: 'Teacher' });
  PLACES.forEach((place, t) => {
    d.activity.draws.push({ place, at: at(9 + t * 2), by: 'Teacher', how: 'spin' });
    d.activity.stops.push({ n: t + 1, place, at: at(10 + t * 2), by: 'Teacher' });
  });
  d.stop.turn = 4; d.stop.turns = Math.max(d.stop.turns || 1, 4);
  d.stop.watched = (d.students as S[]).filter(s => STOPS[s.name]).map(s => s.id);
  for (const [name, marks] of Object.entries(STOPS)) { const s = kid(name); if (s) s.stop = marks.slice(); }
  SCREENS.forEach(([name, q], n) => {
    const s = kid(name); if (!s) return;
    const st = (v: number) => (v > 0 ? 'correct' : 'attempted');
    s.started_at = at(4 + n * 3); s.screened_by = 'Assistant'; s.recorded_by = 'Assistant'; s.response_mode = q.mode; s.engaged = true;
    s.a1_words = q.words.slice(); s.a1 = q.words.length; s.a1_status = st(s.a1);
    if (q.part) return;
    s.a2_count = q.count; s.a2_mode = q.mode; s.a2_support = q.sup4 || 'independent'; s.a2 = q.count! >= 3 ? 1 : 0; s.a2_status = st(s.a2);
    s.a3_steps = q.steps![0]; s.a3_in_order = q.steps![0] === 2 ? q.steps![1] : null; s.a3_support = q.sup5 || 'independent';
    s.a3 = q.steps![0] === 2 && q.steps![1] ? 1 : 0; s.a3_status = st(s.a3);
    s.a4_sound = q.sound; s.a4 = q.sound ? 1 : 0; s.a4_status = st(s.a4);
    s.a5_anchor = q.anchor; s.a5_mode = q.mode; s.a5_support = q.sup7 || 'independent'; s.a5 = q.anchor === 2 ? 1 : 0; s.a5_status = st(s.a5);
    s.finished_at = at(6 + n * 3);
  });
}
/** Board commands that put the board where the seeded lesson is: attendance and date done, on part 5 with DO showing. */
export const MID_LESSON_BOARD: [string, ...unknown[]][] = [
  ['setAttendance', HERE.length, 8, HERE], ['setDateStep', 4], ['setBrainBreak', 'march'], ['goto', 5], ['setWord', 1],
];
