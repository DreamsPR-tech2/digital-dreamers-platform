/* The executive Live view (observer page): what it shows, derived only from data the platform already records.
 * Pure functions (no window), so they run in tests. Nothing here invents a figure:
 *  - a checkpoint counts children here with a record of that assessment;
 *  - an evidence record is one thing an adult recorded on one child (attendance, a part mark, a screen item, a STOP, a
 *    comprehension item, a checklist mark), counted once however often it is changed;
 *  - standards are the DEPR codes of the kindergarten standards master list (lib/standards.ts), tied to the records that count;
 *  - the trend is the Big 5 checkpoint composite from lib/big5.ts (children with a profile only).
 */
import { BIG5, BOX_OBS, MONTHS, QC_B5, INDICATOR, domainOf, series, todayEvidence, type DomainId, type LiveStudent } from './big5.ts';
import { childByName } from './children.ts';
import { dataPoints } from './plan.ts';
import { COMP_DEPR, DEPR, PART_DEPR, SCREEN_DEPR, deprEvidence, deprOf, type DeprLevel } from './standards.ts';
import { BB_OBS } from './brainbreak.ts';

export interface ExecStudent extends LiveStudent {
  id: string; no: number; name: string; present?: boolean; stop?: ('Y' | 'N' | null)[];
  b8?: { items?: Record<string, { score?: string }> }; [k: string]: unknown;
}
const given = (v: unknown) => v !== null && v !== undefined && v !== '';
const SCREEN_KEYS = ['a1', 'a2', 'a3', 'a4', 'a5', 'bonus'];
const RE_KEYS = ['r1', 'r2', 'r3', 'r4', 'r5'];

/** Comprehension check items recorded on a child (Y / N / NR). */
export const b8Count = (s: ExecStudent) => Object.values(s.b8?.items || {}).filter(m => !!m?.score).length;
/** Everything recorded on one child today, once each: the plan's own count plus the comprehension check items. */
export const evidenceRecords = (s: ExecStudent) => dataPoints(s as Parameters<typeof dataPoints>[0]) + b8Count(s);
/** A child counts as assessed once anything beyond attendance is recorded on them. */
export function assessed(s: ExecStudent) {
  const x = s as Record<string, unknown>;
  return Object.keys(s.obs || {}).length > 0 || Object.keys(s.b5 || {}).length > 0 || (s.stop || []).some(Boolean) || b8Count(s) > 0
    || [...SCREEN_KEYS, ...RE_KEYS].some(k => given(x[k]));
}

export type CpState = 'upcoming' | 'active' | 'partial' | 'done';
export interface Checkpoint { id: string; label: string; n: number; of: number; state: CpState; part?: number; note?: string }
export interface CheckInput {
  students: ExecStudent[];
  results: { complete: boolean; recheck_selected: boolean; re_complete: boolean }[];   // same order as students
  compDone: boolean[];                                                                  // all five comprehension items marked
  boxes: { id: string; n: number; title: string }[];
  cur: number;            // board part now (0 = not started; boxes.length + 1 = finished)
  stopsCalled: number;    // STOPs called in the game so far
  stopWatched: number;    // children the teacher watches on the executive function check (0 = not set: everyone here)
}
/** The assessment journey, in the order the repository runs it: the 1:1 initial screen runs alongside the lesson,
 * each part has its class-panel question, the executive function check sits in part 4 (the game), the comprehension check in part 8,
 * and the recheck (the bottom half, the same screen again) comes at the end. */
export function checkpoints(i: CheckInput): Checkpoint[] {
  const idx = i.students.map((s, k) => ({ s, k })).filter(x => x.s.present !== false);
  const here = idx.length, cur = i.cur;
  const started = (s: ExecStudent) => SCREEN_KEYS.some(k => given((s as Record<string, unknown>)[k]));
  const state = (n: number, of: number, live: boolean, any: boolean): CpState =>
    of > 0 && n >= of ? 'done' : live ? 'active' : any ? 'partial' : 'upcoming';
  const out: Checkpoint[] = [];
  // Dec 14: the initial screen counts only the children who take it (the starred children on the roster), not the class
  const scr = idx.filter(x => (x.s as { assess?: boolean }).assess !== false), scrOf = scr.length;
  const scrN = scr.filter(x => i.results[x.k]?.complete).length, scrAny = scr.some(x => started(x.s));
  out.push({ id: 'screen', label: 'Initial screen', n: scrN, of: scrOf, state: state(scrN, scrOf, scrAny && scrN < scrOf && cur > 0 && cur <= i.boxes.length, scrAny), note: '1:1, during the lesson' });
  for (const b of i.boxes) {
    const subs = Object.keys(BOX_OBS).filter(k => BOX_OBS[k].part === b.id);   // marks inside the part (Dec 12: Pep letters, Today feelings)
    const n = idx.filter(x => x.s.obs?.[b.id] || subs.some(k => x.s.obs?.[k])).length;
    out.push({ id: b.id, label: b.title, part: b.n, n, of: here,
      state: b.n === cur ? (n >= here && here > 0 ? 'done' : 'active') : b.n < cur ? (n >= here && here > 0 ? 'done' : 'partial') : n ? 'partial' : 'upcoming' });
    if (b.id === 'move') {
      const of = i.stopWatched || here, sn = idx.filter(x => (x.s.stop || []).some(Boolean)).length;
      out.push({ id: 'stop', label: 'Executive function', part: b.n, n: sn, of, state: state(sn, of, b.n === cur, sn > 0 || i.stopsCalled > 0),
        note: i.stopsCalled ? `${i.stopsCalled} STOP${i.stopsCalled === 1 ? '' : 's'} called` : 'during the game' });
    }
    if (b.id === 'comp') {
      const cn = idx.filter(x => i.compDone[x.k]).length, cany = idx.some(x => b8Count(x.s) > 0);
      out.push({ id: 'b8', label: 'Comprehension check', part: b.n, n: cn, of: here, state: state(cn, here, b.n === cur || (cany && cn < here && cur > b.n), cany), note: 'each child, after the retell' });
    }
  }
  const sel = idx.filter(x => i.results[x.k]?.recheck_selected), rn = sel.filter(x => i.results[x.k].re_complete).length;
  out.push({ id: 'recheck', label: 'Recheck', n: rn, of: sel.length, state: sel.length === 0 ? 'upcoming' : state(rn, sel.length, cur > i.boxes.length && rn < sel.length, rn > 0),
    note: sel.length ? 'bottom half, same screen' : 'bottom half, at the end' });
  return out;
}

/** Children here with evidence today, per DEPR standard (lib/standards.ts: which records count toward which code).
 * parts: false (By part switched off in Setup) leaves the lesson-part marks out, so only the screen and checks count. */
export function goalEvidence(students: ExecStudent[], opt: { parts?: boolean } = {}) {
  const goals: Record<string, number> = {};
  for (const s of students.filter(x => x.present !== false)) deprEvidence(s, opt).forEach(c => (goals[c] = (goals[c] || 0) + 1));
  return goals;
}

export type StdRole = 'part' | 'screen' | 'check';
export interface StdCard { code: string; text: string; level: DeprLevel; program: string; role: StdRole; how: string; evidence: number }
/** DEPR standards for the part on the board now. Part: what the part's class-panel question assesses. Check: the
 * comprehension check in part 8. Screen: the 1:1 initial screen running alongside (parts 1–4). Evidence: children here
 * with a record for the code so far today. English Program first, then Español and Social Studies. */
export function standardsNow(part: string | null, opt: { screening: boolean; goals: Record<string, number>; parts?: boolean; bb?: string | null; pepPart?: string }): { cards: StdCard[] } {
  const cards: StdCard[] = [], seen = new Set<string>();
  const push = (codes: string[], role: StdRole, how: string) => codes.forEach(code => { if (seen.has(code) || !DEPR[code]) return; seen.add(code);
    cards.push({ code, text: DEPR[code].text, level: DEPR[code].level, program: DEPR[code].program, role, how, evidence: opt.goals[code] ?? 0 }); });
  const m = part ? BOX_OBS[part] : null;
  if (m && part) push(PART_DEPR[part] || [], 'part', opt.parts === false ? 'Evidence from the initial screen and the checks' : `Class panel: “${m.question}”`);
  // Brain Break (Dec 11): the activity on the board has its own one mark per child (lib/brainbreak.ts)
  const bb = part === 'ready' && opt.bb ? BB_OBS[opt.bb] : null;
  if (bb && opt.parts !== false) push([bb.code], 'part', `Brain Break mark: “${bb.question}”`);
  if (part === 'pep' && opt.pepPart === 'letters' && opt.parts !== false) push(deprOf('obs:pep-letters'), 'part', 'Class panel: the sound for the printed letter');
  if (part === 'intro' && opt.parts !== false) push(deprOf('obs:feel'), 'part', `Feelings check-in: “${BOX_OBS.feel.question}”`);   // Dec 12
  if (part === 'comp') push(COMP_DEPR, 'check', 'Comprehension check, each child');
  if (opt.screening) push(SCREEN_DEPR, 'screen', 'Initial screen, 1:1');
  const rank = (c: StdCard) => (c.program === 'English' ? 0 : c.program === 'Español' ? 1 : 2);
  return { cards: cards.sort((x, y) => rank(x) - rank(y)) };
}

/** Class average of the Big 5 checkpoint composite, Sep → Dec, over children with a profile (history). December is
 * November blended with today's evidence (lib/big5.ts series), so it is provisional. */
export function classTrend(students: ExecStudent[]) {
  const kids = students.filter(s => s.present !== false).map(s => ({ s, c: childByName(s.name) })).filter(x => x.c);
  const data = {} as Record<DomainId, (number | null)[]>;
  for (const d of BIG5) {
    const rows = kids.map(x => series(x.c, todayEvidence(x.s), d.id));
    data[d.id] = MONTHS.map((_, i) => { const v = rows.map(r => r[i]).filter((n): n is number => n !== null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; });
  }
  const overall = MONTHS.map((_, i) => { const v = BIG5.map(d => data[d.id][i]).filter((n): n is number => n !== null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; });
  return { data, overall, withHistory: kids.length };
}

/** Swap each child's name for their student code in a sentence (presentation mode). */
export function anonymize(text: string, students: { name: string; no: number }[]) {
  let t = text;
  for (const s of [...students].sort((a, b) => b.name.length - a.name.length)) if (s.name) t = t.split(s.name).join(`#${s.no}`);
  return t;
}

/** The initial screen (the precheck), given 1:1 while parts 1–4 run: results so far and the child being screened now.
 * Being screened now = screen opened (started_at) but not saved (finished_at); the most recently opened if several. */
export interface PrecheckInput {
  students: (ExecStudent & { started_at?: string; finished_at?: string; screened_by?: string })[];
  results: { complete: boolean; start_total: number | null; start_level: number | null; partial_total: number | null; items: { done: boolean }[] }[];
}
export function precheck({ students, results }: PrecheckInput) {
  const rows = students.map((s, k) => ({ s, r: results[k] })).filter(x => x.s.present !== false && (x.s as { assess?: boolean }).assess !== false && x.r);   // Dec 14: only the children who take the screen
  const done = rows.filter(x => x.r.complete);
  const levels: Record<1 | 2 | 3, number> = { 1: 0, 2: 0, 3: 0 };
  done.forEach(x => { const L = x.r.start_level as 1 | 2 | 3 | null; if (L) levels[L]++; });
  const totals = done.map(x => x.r.start_total).filter((v): v is number => v !== null);
  const open = rows.filter(x => x.s.started_at && !x.s.finished_at && !x.r.complete)
    .sort((a, b) => (b.s.started_at || '').localeCompare(a.s.started_at || ''))[0];
  return {
    done: done.length, of: rows.length, levels,
    avg: totals.length ? Math.round((totals.reduce((a, b) => a + b, 0) / totals.length) * 10) / 10 : null,
    now: open ? { name: open.s.name, no: open.s.no, since: open.s.started_at!, by: open.s.screened_by || '',
      items: open.r.items.filter(i => i.done).length, of: open.r.items.length, partial: open.r.partial_total } : null,
  };
}

/** The standards each assessment touches, and how many children here have evidence for each (Dec 12: the Assessment
 * timeline's standard circles). Groups: every lesson part id, plus 'screen' (the 1:1 initial screen, a-fields) and
 * 'recheck' (the same screen again, r-fields). Each group lists the codes it is planned to assess, so a circle shows
 * before anyone is recorded; n counts children here with a record from that group's own sources (any recorded response,
 * as deprEvidence does). Brain Break lists only the activities that ran (marks recorded) or the one on the board now.
 * parts: false (By part off in Setup) leaves the class-panel marks out. */
export interface PartStd { code: string; n: number }
export function partStandards(students: ExecStudent[], opt: { parts?: boolean; bb?: string | null } = {}): Record<string, PartStd[]> {
  const here = students.filter(s => s.present !== false);
  const given = (v: unknown) => v !== null && v !== undefined && v !== '';
  const items = (p: 'a' | 'r') => (s: ExecStudent) => { const x = s as Record<string, unknown>, out: string[] = [];
    [3, 4, 5, 6, 7].forEach((n, i) => { const k = p + (i + 1); if (given(x[k]) && x[k + '_status'] !== 'not_administered') out.push('item:' + n); });
    if (p === 'a' && (x.bonus === 'Completed' || x.bonus === 'Attempted')) out.push('item:8');
    return out; };
  const obs = (keys: string[]) => (s: ExecStudent) => (opt.parts === false ? [] : keys.filter(k => s.obs?.[k]).map(k => 'obs:' + k));
  const ranBb = Object.values(BB_OBS).filter(b => here.some(s => s.obs?.[b.key]) || b.key === (opt.bb ? BB_OBS[opt.bb]?.key : null));
  // group → [the sources it can record (planned), and the sources a child has]
  const G: Record<string, [string[], (s: ExecStudent) => string[]]> = {
    screen: [['item:3', 'item:4', 'item:5', 'item:6', 'item:7'], items('a')],
    intro: [opt.parts === false ? [] : ['obs:feel'], obs(['feel'])], today: [[], () => []],
    ready: [opt.parts === false ? [] : ranBb.map(b => 'obs:' + b.key), obs(ranBb.map(b => b.key))],
    move: [[...(opt.parts === false ? [] : ['obs:move']), 'stop'], s => [...obs(['move'])(s), ...((s.stop || []).some(Boolean) ? ['stop'] : [])]],
    pep: [opt.parts === false ? [] : ['obs:pep', 'obs:pep-letters'], obs(['pep', 'pep-letters'])],
    sent: [opt.parts === false ? [] : ['obs:sent'], obs(['sent'])],
    read: [opt.parts === false ? [] : ['obs:read'], obs(['read'])],
    comp: [[...(opt.parts === false ? [] : ['obs:comp']), 'comp:C0', 'comp:C1', 'comp:C2', 'comp:C3', 'comp:C4'],
      s => [...obs(['comp'])(s), ...Object.entries(s.b8?.items || {}).filter(([, m]) => m?.score === '1' || m?.score === '0').map(([k]) => 'comp:' + k)]],
    close: [[], () => []],
    recheck: [['item:3', 'item:4', 'item:5', 'item:6', 'item:7'], items('r')],
  };
  const out: Record<string, PartStd[]> = {};
  for (const [g, [planned, has]] of Object.entries(G)) {
    const codes = [...new Set(planned.flatMap(deprOf))].filter(c => DEPR[c]);
    const kids = here.map(s => new Set(has(s).flatMap(deprOf)));
    out[g] = codes.map(code => ({ code, n: kids.filter(k => k.has(code)).length }));
  }
  return out;
}
