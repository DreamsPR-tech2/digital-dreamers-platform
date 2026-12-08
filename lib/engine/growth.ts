/* DREAMS growth report (Dec 8, 2026): checkpoints and the six headline metrics of the design plan ("Long-term review
 * and growth"). A read-only layer over the engine: it never scores anything itself. It runs buildPlan as of each
 * checkpoint date (a frozen snapshot of every child's stage) and as of every school day in between (the history that
 * pace and responsiveness need), then counts.
 *
 *   1 Movement from each starting stage   where children who started at each stage are at the next checkpoint
 *   2 Pace to Independent                 school days from first evidence to Independent
 *   3 Lasting mastery                     share Generalized or Maintained; retention-check pass rate
 *   4 On track                            share at Independent or above on the standards taught so far
 *   5 Bilingual growth                    metrics 1–4 by target language; right-in-the-other-language share
 *   6 Responsiveness                      change within 3 school days of Not yet; changes judged working; days back out
 *   + evidence quality beside every metric, and focus-slot share by subgroup (groups under minGroup are suppressed)
 *
 * Pure: no window, no clock, no storage. Same log + config → same report. Subject-agnostic: languages come from the
 * config's standards (target), groups from the caller. */
import { buildPlan, networkdays, STAGES, type EngineInput, type Plan, type Row, type Stage } from './engine.ts';

export interface CheckpointDef { name: string; date: string }
export interface CheckpointRow { child: string; standard: string; level: number; stage: Stage; n: number; days: number; low: number; high: number; target: string | null;
  /** The best stage reached at a lower level (a child who moved up a level keeps credit for it); null at level 1. */
  priorBest: Stage | null }
export interface Checkpoint { name: string; date: string; configVersion: string; rows: CheckpointRow[] }
export type Counts = Record<Stage, number>;
export interface Movement { from: string; to: string; matrix: Record<Stage, Counts>; levelUps: number; up: number; same: number; down: number; firstEvidence: number; compared: number }
export interface Pace { standard: string; started: number; reached: number; medianDays: number | null }
export interface Lasting { generalizedOrMaintained: number; withStage: number; share: number | null; retentionChecks: number; retentionPassed: number; retentionRate: number | null }
export interface OnTrack { atOrAboveIndependent: number; rows: number; share: number | null; withEnoughEvidence: number }
export interface LanguageBlock { language: string; movement: Movement[]; onTrack: OnTrack; lasting: Lasting; pace: { started: number; reached: number; medianDays: number | null }; otherLanguageShare: number | null }
export interface Responsiveness { notYetEpisodes: number; changedWithin3: number; shareChangedWithin3: number | null; changesJudged: number; changesWorking: number; shareWorking: number | null; medianDaysOut: number | null }
export interface EvidenceQuality { checkpoint: string; rows: number; withEnoughEvidence: number; shareEnough: number | null; answersPerRow: number | null; noResponseRate: number | null }
export interface GroupShare { dimension: string; group: string; children: number; suppressed: boolean; focusPerChild: number | null; ratioToMean: number | null; flagged: boolean }
export interface GrowthReport {
  configVersion: string; checkpoints: Checkpoint[]; movement: Movement[]; pace: Pace[]; lasting: Lasting; onTrack: OnTrack; byLanguage: LanguageBlock[];
  responsiveness: Responsiveness; evidence: EvidenceQuality[]; focusByGroup: GroupShare[]; observationProfile: { code: string; records: number; byOutcome: Record<string, number> }[];
  notes: string[];
}
export interface GrowthOptions {
  /** Subgroups per child (e.g. { 'Home language': 'Spanish' }). Missing: no subgroup view. */
  groupsOf?: (child: string) => Record<string, string>;
  /** Smallest group reported (privacy). Default 10. */
  minGroup?: number;
  /** Ratio of a group's focus slots per child to the class mean below which it is flagged. Default 0.75. */
  focusFloor?: number;
}

const RANK: Record<Stage, number> = { 'Not enough evidence': 0, 'Not yet': 1, Acquiring: 2, Independent: 3, Generalized: 4, Maintained: 5 };
const zero = (): Counts => Object.fromEntries(STAGES.map(s => [s, 0])) as Counts;
const median = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const share = (a: number, b: number) => (b ? a / b : null);
const key = (c: string, s: string) => `${c}|${s}`;

/** The engine as of one date: only what was recorded by then, only the changes accepted by then. */
function planAsOf(inp: EngineInput, date: string): Plan {
  return buildPlan({ ...inp, asOf: date, obs: inp.obs.filter(o => o.date <= date), changes: inp.changes.filter(c => c.since <= date) });
}
/** A frozen checkpoint: each child's stage on each standard at their current level, with its config version. */
export function takeCheckpoint(inp: EngineInput, def: CheckpointDef): Checkpoint {
  const P = planAsOf(inp, def.date), target = new Map(inp.config.standards.map(s => [s.code, s.target ?? null]));
  const best = (r: Row) => P.rows.filter(x => x.child === r.child && x.standard === r.standard && x.level < r.level)
    .reduce<Stage | null>((b, x) => (b === null || RANK[x.stage] > RANK[b] ? x.stage : b), null);
  return { name: def.name, date: def.date, configVersion: P.configVersion,
    rows: P.rows.filter(r => r.current).map(r => ({ child: r.child, standard: r.standard, level: r.level, stage: r.stage, n: r.n, days: r.days, low: r.low, high: r.high,
      target: target.get(r.standard) ?? null, priorBest: best(r) })) };
}
/** School days from a to b (0 on the same day). */
const sd = (a: string, b: string, hol: Set<string>) => networkdays(a, b, hol) - 1;
function schoolDays(from: string, to: string, hol: Set<string>): string[] {
  const out: string[] = []; const d = new Date(from + 'T12:00:00Z'), end = new Date(to + 'T12:00:00Z');
  while (d <= end) { const iso = d.toISOString().slice(0, 10), w = d.getUTCDay(); if (w !== 0 && w !== 6 && !hol.has(iso)) out.push(iso); d.setUTCDate(d.getUTCDate() + 1); }
  return out;
}

function movement(a: Checkpoint, b: Checkpoint, keep: (r: CheckpointRow) => boolean): Movement {
  const matrix = Object.fromEntries(STAGES.map(s => [s, zero()])) as Record<Stage, Counts>;
  const before = new Map(a.rows.filter(keep).map(r => [key(r.child, r.standard), r]));
  let levelUps = 0, up = 0, same = 0, down = 0, firstEvidence = 0, compared = 0;
  for (const r of b.rows.filter(keep)) {
    const p = before.get(key(r.child, r.standard)); if (!p) continue;
    compared++;
    if (r.level > p.level) { levelUps++; up++; continue; }                  // moved up a level: growth, whatever the stage there
    matrix[p.stage][r.stage]++;
    if (p.stage === 'Not enough evidence') { if (r.stage !== 'Not enough evidence') firstEvidence++; continue; }
    if (r.stage === 'Not enough evidence') { same++; continue; }
    if (RANK[r.stage] > RANK[p.stage]) up++; else if (RANK[r.stage] < RANK[p.stage]) down++; else same++;
  }
  return { from: a.name, to: b.name, matrix, levelUps, up, same, down, firstEvidence, compared };
}
function onTrack(c: Checkpoint, keep: (r: CheckpointRow) => boolean, minEvidence: number): OnTrack {
  const rows = c.rows.filter(keep), at = rows.filter(r => RANK[r.stage] >= RANK.Independent || (r.priorBest !== null && RANK[r.priorBest] >= RANK.Independent)).length;
  return { atOrAboveIndependent: at, rows: rows.length, share: share(at, rows.length), withEnoughEvidence: rows.filter(r => r.n >= minEvidence).length };
}

export function growthReport(inp: EngineInput, defs: CheckpointDef[], opt: GrowthOptions = {}): GrowthReport {
  const S = inp.config.settings, hol = new Set(inp.config.holidays), minGroup = opt.minGroup ?? 10, floor = opt.focusFloor ?? 0.75;
  const sorted = [...defs].sort((a, b) => (a.date < b.date ? -1 : 1));
  const checkpoints = sorted.map(d => takeCheckpoint(inp, d));
  const notes: string[] = [];
  const last = checkpoints.at(-1);
  if (!last) return { configVersion: inp.config.version, checkpoints, movement: [], pace: [], lasting: emptyLasting(), onTrack: { atOrAboveIndependent: 0, rows: 0, share: null, withEnoughEvidence: 0 },
    byLanguage: [], responsiveness: emptyResp(), evidence: [], focusByGroup: [], observationProfile: [], notes: ['No checkpoints chosen.'] };
  const versions = new Set(checkpoints.map(c => c.configVersion));
  if (versions.size > 1) notes.push('Checkpoints were built with different config versions; recompute under one version before comparing.');

  // Daily history: the engine as of every school day from the first record to the last checkpoint
  const first = inp.obs.map(o => o.date).sort()[0] ?? last.date;
  const days = schoolDays(first, last.date, hol), history = days.map(d => ({ date: d, plan: planAsOf(inp, d) }));
  const stageOn = new Map<string, { date: string; row: Row }[]>();   // child|standard → daily current row
  for (const h of history) for (const r of h.plan.rows) if (r.current) { const k = key(r.child, r.standard); if (!stageOn.has(k)) stageOn.set(k, []); stageOn.get(k)!.push({ date: h.date, row: r }); }

  // 1 Movement between consecutive checkpoints
  const all = () => true;
  const mv = checkpoints.slice(1).map((c, i) => movement(checkpoints[i], c, all));

  // 2 Pace: per child × standard, first day with evidence → first day at Independent or above (same level run)
  const paceBy = new Map<string, number[]>(), startedBy = new Map<string, number>();
  for (const [k, series] of stageOn) {
    const std = k.slice(k.indexOf('|') + 1), start = series.find(x => x.row.n > 0); if (!start) continue;
    startedBy.set(std, (startedBy.get(std) || 0) + 1);
    const hit = series.find(x => x.date >= start.date && (RANK[x.row.stage] >= RANK.Independent || x.row.level > start.row.level));
    if (hit) { if (!paceBy.has(std)) paceBy.set(std, []); paceBy.get(std)!.push(sd(start.date, hit.date, hol)); }
  }
  const pace: Pace[] = [...startedBy].map(([standard, started]) => ({ standard, started, reached: paceBy.get(standard)?.length || 0, medianDays: median(paceBy.get(standard) || []) }))
    .sort((a, b) => (a.standard < b.standard ? -1 : 1));

  // 3 Lasting mastery and retention checks (as of the last checkpoint)
  const lastPlan = planAsOf(inp, last.date);
  const lasting = lastingOf(last, all, inp, last.date);

  // 4 On track
  const ot = onTrack(last, all, S.MinEvidence);

  // 5 By target language (from the config's standards)
  const langs = [...new Set(last.rows.map(r => r.target || 'Unspecified'))];
  const lastRows = new Map(lastPlan.rows.filter(r => r.current).map(r => [key(r.child, r.standard), r]));
  const byLanguage: LanguageBlock[] = langs.map(language => {
    const keep = (r: CheckpointRow) => (r.target || 'Unspecified') === language;
    const stds = new Set(last.rows.filter(keep).map(r => r.standard));
    const p = pace.filter(x => stds.has(x.standard)), times = p.flatMap(x => paceBy.get(x.standard) || []);
    let other = 0, miss = 0;
    for (const r of last.rows.filter(keep)) { const row = lastRows.get(key(r.child, r.standard)); if (row) { other += row.rightInOtherLanguage; miss += row.miss; } }
    return { language, movement: checkpoints.slice(1).map((c, i) => movement(checkpoints[i], c, keep)), onTrack: onTrack(last, keep, S.MinEvidence), lasting: lastingOf(last, keep, inp, last.date),
      pace: { started: p.reduce((t, x) => t + x.started, 0), reached: p.reduce((t, x) => t + x.reached, 0), medianDays: median(times) },
      otherLanguageShare: language === 'English' || language === 'Spanish' ? share(other, other + miss) : null };
  });

  // 6 Responsiveness: each Not yet episode → was a change running within 3 school days; how long until out of Not yet
  let episodes = 0, within3 = 0; const out: number[] = [];
  for (const [, series] of stageOn) {
    let i = 0;
    while (i < series.length) {
      if (series[i].row.stage !== 'Not yet') { i++; continue; }
      episodes++; const startDate = series[i].date;
      // a change was running within 3 school days of entering Not yet (one already running counts)
      if (series.some(x => x.date >= startDate && sd(startDate, x.date, hol) <= 3 && !!x.row.changeSince)) within3++;
      let j = i; while (j < series.length && series[j].row.stage === 'Not yet') j++;
      if (j < series.length && series[j].row.stage !== 'Not enough evidence') out.push(sd(startDate, series[j].date, hol));
      i = j;
    }
  }
  const judged = lastPlan.rows.filter(r => r.changeCheck.startsWith('Working') || r.changeCheck.startsWith('Not working'));
  const responsiveness: Responsiveness = { notYetEpisodes: episodes, changedWithin3: within3, shareChangedWithin3: share(within3, episodes),
    changesJudged: judged.length, changesWorking: judged.filter(r => r.changeCheck.startsWith('Working')).length,
    shareWorking: share(judged.filter(r => r.changeCheck.startsWith('Working')).length, judged.length), medianDaysOut: median(out) };

  // Evidence quality at each checkpoint
  const evidence: EvidenceQuality[] = checkpoints.map(c => {
    const ind = inp.obs.filter(o => o.date <= c.date && o.mode === 'Individual');
    const enough = c.rows.filter(r => r.n >= S.MinEvidence).length;
    return { checkpoint: c.name, rows: c.rows.length, withEnoughEvidence: enough, shareEnough: share(enough, c.rows.length),
      answersPerRow: c.rows.length ? c.rows.reduce((t, r) => t + r.n, 0) / c.rows.length : null,
      noResponseRate: share(ind.filter(o => o.outcome === 'No response').length, ind.length) };
  });

  // Focus slots per child by subgroup, against the class mean (suppressed under minGroup)
  const focusDays = new Map<string, number>(); inp.roster.forEach(k => focusDays.set(k.child, 0));
  for (const h of history) for (const k of h.plan.children) if (k.focus) focusDays.set(k.child, (focusDays.get(k.child) || 0) + 1);
  const kids = [...focusDays.keys()], mean = kids.length ? kids.reduce((t, c) => t + focusDays.get(c)!, 0) / kids.length : 0;
  const focusByGroup: GroupShare[] = [];
  if (opt.groupsOf) {
    const groups = new Map<string, string[]>();
    for (const c of kids) for (const [dim, g] of Object.entries(opt.groupsOf(c))) { const k = dim + '\u0000' + g; if (!groups.has(k)) groups.set(k, []); groups.get(k)!.push(c); }
    for (const [k, members] of [...groups].sort()) {
      const [dimension, group] = k.split('\u0000'), suppressed = members.length < minGroup;
      const per = members.reduce((t, c) => t + focusDays.get(c)!, 0) / members.length, ratio = mean ? per / mean : null;
      focusByGroup.push({ dimension, group, children: members.length, suppressed, focusPerChild: suppressed ? null : per, ratioToMean: suppressed ? null : ratio, flagged: !suppressed && ratio !== null && ratio < floor });
    }
  }

  // SEL and executive function: observation profiles (counts by outcome), never growth scores
  const obsCodes = new Set(inp.config.standards.filter(s => s.kind === 'Observation').map(s => s.code));
  const prof = new Map<string, Record<string, number>>();
  for (const o of inp.obs) if (obsCodes.has(o.standard) && o.date <= last.date) { const p = prof.get(o.standard) || {}; p[o.outcome] = (p[o.outcome] || 0) + 1; prof.set(o.standard, p); }
  const observationProfile = [...prof].map(([code, byOutcome]) => ({ code, records: Object.values(byOutcome).reduce((a, b) => a + b, 0), byOutcome }));
  if (!observationProfile.length && obsCodes.size) notes.push('No SEL or executive-function observations recorded yet.');
  if (checkpoints.length < 2) notes.push('Movement needs two checkpoints.');

  return { configVersion: [...versions].join(', '), checkpoints, movement: mv, pace, lasting, onTrack: ot, byLanguage, responsiveness, evidence, focusByGroup, observationProfile, notes };
}

function lastingOf(c: Checkpoint, keep: (r: CheckpointRow) => boolean, inp: EngineInput, date: string): Lasting {
  const lastsAt = (s: Stage | null) => s === 'Generalized' || s === 'Maintained';
  const rows = c.rows.filter(keep), staged = rows.filter(r => r.stage !== 'Not enough evidence' || r.priorBest !== null);
  const gm = staged.filter(r => lastsAt(r.stage) || lastsAt(r.priorBest)).length;   // a level passed after Generalized still counts
  const stds = new Set(rows.map(r => r.standard));
  const ret = inp.obs.filter(o => o.date <= date && o.checkType === 'Retention' && o.mode === 'Individual' && stds.has(o.standard)
    && (o.outcome === 'Independent' || o.outcome === 'With support' || o.outcome === 'Miss'));
  const passed = ret.filter(o => o.outcome === 'Independent').length;
  return { generalizedOrMaintained: gm, withStage: staged.length, share: share(gm, staged.length), retentionChecks: ret.length, retentionPassed: passed, retentionRate: share(passed, ret.length) };
}
const emptyLasting = (): Lasting => ({ generalizedOrMaintained: 0, withStage: 0, share: null, retentionChecks: 0, retentionPassed: 0, retentionRate: null });
const emptyResp = (): Responsiveness => ({ notYetEpisodes: 0, changedWithin3: 0, shareChangedWithin3: null, changesJudged: 0, changesWorking: 0, shareWorking: null, medianDaysOut: null });

/** One flat table for export (CSV): every checkpoint row, no names. */
export function checkpointCsv(report: GrowthReport): string {
  const head = ['checkpoint', 'date', 'config_version', 'child', 'standard', 'level', 'stage', 'answers', 'days', 'low_end', 'high_end', 'target_language'];
  const lines = report.checkpoints.flatMap(c => c.rows.map(r => [c.name, c.date, c.configVersion, r.child, r.standard, r.level, r.stage, r.n, r.days, r.low.toFixed(3), r.high.toFixed(3), r.target ?? '']));
  return [head, ...lines].map(l => l.map(v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v)).join(',')).join('\n');
}
