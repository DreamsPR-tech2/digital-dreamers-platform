/* The executive Live view (observer page): what it shows, derived only from data the platform already records.
 * Pure functions (no window), so they run in tests. Nothing here invents a figure:
 *  - a checkpoint counts children here with a record of that assessment;
 *  - an evidence record is one thing an adult recorded on one child (attendance, a part mark, a screen item, a STOP, a
 *    comprehension item, a checklist mark), counted once however often it is changed;
 *  - standards are the Head Start ELOF goals mapped in lib/elof.ts (and PRDE codes once lib/standards.ts has them);
 *  - the trend is the Big 5 checkpoint composite from lib/big5.ts (children with a profile only).
 */
import { BIG5, BOX_OBS, MONTHS, QC_B5, INDICATOR, domainOf, series, todayEvidence, type DomainId, type LiveStudent } from './big5.ts';
import { ELOF, REGULATION, elofOf } from './elof.ts';
import { childByName } from './children.ts';
import { dataPoints } from './plan.ts';
import { prdeFor, type PrdeStandard } from './standards.ts';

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
 * and the recheck (the bottom three, the same screen again) comes at the end. */
export function checkpoints(i: CheckInput): Checkpoint[] {
  const idx = i.students.map((s, k) => ({ s, k })).filter(x => x.s.present !== false);
  const here = idx.length, cur = i.cur;
  const started = (s: ExecStudent) => SCREEN_KEYS.some(k => given((s as Record<string, unknown>)[k]));
  const state = (n: number, of: number, live: boolean, any: boolean): CpState =>
    of > 0 && n >= of ? 'done' : live ? 'active' : any ? 'partial' : 'upcoming';
  const out: Checkpoint[] = [];
  const scrN = idx.filter(x => i.results[x.k]?.complete).length, scrAny = idx.some(x => started(x.s));
  out.push({ id: 'screen', label: 'Initial screen', n: scrN, of: here, state: state(scrN, here, scrAny && scrN < here && cur > 0 && cur <= i.boxes.length, scrAny), note: '1:1, during the lesson' });
  for (const b of i.boxes) {
    const n = idx.filter(x => x.s.obs?.[b.id]).length;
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
    note: sel.length ? 'bottom three, same screen' : 'bottom three, at the end' });
  return out;
}

/** Children here with evidence today, per ELOF goal (and self-regulation: Brain Break and executive function check marks). */
export function goalEvidence(students: ExecStudent[]) {
  const here = students.filter(s => s.present !== false), goals: Record<string, number> = {};
  for (const s of here) {
    const ev = todayEvidence(s), codes = new Set(Object.values(ev).filter(x => x.status !== 'nop').flatMap(x => elofOf(x.ind)));
    if (s.obs?.ready || (s.stop || []).some(Boolean)) codes.add(REGULATION.code);
    codes.forEach(c => (goals[c] = (goals[c] || 0) + 1));
  }
  return goals;
}

export type StdRole = 'part' | 'screen' | 'check';
export interface StdCard { code: string; framework: 'PRDE' | 'ELOF'; text: string; domain: string; role: StdRole; how: string; evidence: number | null; indicator?: string }
/** Standards for the part on the board now. Taught: the part's own goal. Assessed: how the platform records it in this
 * part. Evidence: children here with evidence for it so far today. The 1:1 initial screen adds its goals while it runs. */
export function standardsNow(part: string | null, opt: { screening: boolean; goals: Record<string, number> }): { prde: PrdeStandard[]; cards: StdCard[] } {
  const cards: StdCard[] = [], seen = new Set<string>();
  const push = (c: StdCard) => { if (!seen.has(c.code)) { seen.add(c.code); cards.push(c); } };
  const fromInd = (ind: string, role: StdRole, how: string) => elofOf(ind).forEach(code => push({ code, framework: 'ELOF', text: ELOF[code].text, domain: ELOF[code].domain,
    role, how, evidence: opt.goals[code] ?? 0, indicator: `Big 5 · ${domainOf(ind).name}: ${INDICATOR[ind].text}` }));
  const m = part ? BOX_OBS[part] : null;
  if (m) {
    if (m.b5) fromInd(m.b5, 'part', `Class panel: “${m.question}”`);
    else push({ code: REGULATION.code, framework: 'ELOF', text: REGULATION.text, domain: REGULATION.domain, role: 'part', how: `Class panel: “${m.question}”`, evidence: opt.goals[REGULATION.code] ?? 0,
      indicator: 'Outside the Big 5: self-regulation' });
  }
  if (part === 'move') push({ code: REGULATION.code, framework: 'ELOF', text: REGULATION.text, domain: REGULATION.domain, role: 'check', how: 'Executive function: did they stop on STOP?',
    evidence: opt.goals[REGULATION.code] ?? 0, indicator: 'Outside the Big 5: self-regulation' });
  if (part === 'comp') { fromInd('cp4', 'check', 'Comprehension check: story event, sequencing'); fromInd('cp3', 'check', 'Comprehension check: character, lost object'); fromInd('ol4', 'check', 'Comprehension check: how someone helped'); }
  if (opt.screening) for (const k of ['a1', 'a3', 'a4', 'a5']) fromInd(QC_B5[k], 'screen', 'Initial screen, 1:1');
  return { prde: prdeFor(part), cards };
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
  const rows = students.map((s, k) => ({ s, r: results[k] })).filter(x => x.s.present !== false && x.r);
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
