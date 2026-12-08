/* The DREAMS assessment engine (Dec 7, 2026). One pure function: the observation log + the expert config → each
 * child's stage on each standard and level, the class decisions, tomorrow's changes and focus children, and the
 * nightly safety-net checks.
 *
 * The spec is the expert template (DREAMS_Assessment_Engine_Template.xlsx). Every rule here is a formula on its
 * Child_Status, Roster, Class_Summary and Nightly_Checks tabs, and tests/engine.test.ts checks this code against the
 * template's worked example, value for value. Change a rule in the template first, then here.
 *
 * The one rule: only an item that was actually shown, with a response that was actually seen, changes a child's
 * numbers. Absence, time passing and the adults' choices of whom to score only change what the engine asks the
 * adults to do. No subject is built in: standards, measures and the menu come from the config.
 * Pure: no window, no clock, no storage. Same input → same plan, line for line. */

export type Outcome = 'Independent' | 'With support' | 'Miss' | 'No response' | 'Seen correct' | 'Seen wrong' | 'No card';
export type CheckType = 'Standard' | 'New materials' | 'Retention';
export type Mode = 'Individual' | 'Class scan';
export type Stage = 'Not enough evidence' | 'Not yet' | 'Acquiring' | 'Independent' | 'Generalized' | 'Maintained';
export const STAGES: Stage[] = ['Not enough evidence', 'Not yet', 'Acquiring', 'Independent', 'Generalized', 'Maintained'];

/** One check of one child: a row of the Observations tab. `seq` orders the log (later = more recent). */
export interface Obs {
  seq: number; date: string; child: string; standard: string; level: number; part: string; measure: string;
  checkType: CheckType; outcome: Outcome; reason?: string | null; support?: string | null; language?: string | null;
  scoredBy?: string | null; mode: Mode;
}
export interface Settings {
  Bar: number; Conf: number; IndConf: number; NotYetCeil: number; MinEvidence: number; MinDays: number; Window: number; DecayInd: number; DecayRecent: number;
  WatchN: number; GenChecks: number; MaintR: number; MaintChecks: number; CoverageD: number; WaitW: number; EscMin: number;
  EscOptions: number; ReteachShare: number; MinScanShare: number; GroupMin: number; ChangesPerDay: number; FocusSlots: number;
  ClassSize: number; NoRespCounts: boolean; AccessShare: number; AccessStd: number; AccessDays: number; WellLow: number;
  /** Dec 8 additions (research synthesis). Optional: a config without them uses the defaults in SETTING_DEFAULTS. */
  PromptDepShare?: number; PromptDepMin?: number; ReprobeAt?: number; AccessCheckAt?: number;
}
/** Defaults for the optional Dec 8 settings. PROPOSED, not yet in the expert template. */
export const SETTING_DEFAULTS = { PromptDepShare: 0.8, PromptDepMin: 6, ReprobeAt: 2, AccessCheckAt: 3 };
export interface UnitDay { date: string; main: string; others: string[] }
export interface MenuRow { stage: Stage; reason: string; part: string; options: string[] }
export interface Config {
  version: string; settings: Settings; holidays: string[];
  /** kind 'Observation' (SEL, executive function): recorded, never staged. target: the language the standard is scored in. */
  standards: { code: string; prereq?: string | null; kind?: 'Skill' | 'Observation'; target?: string | null }[]; unitMap: UnitDay[]; menu: MenuRow[];
  /** The Measures tab (Dec 8). With it, an answer in the other language than the measure's target is kept but not counted. */
  measures?: { id: string; part?: string; standard?: string; target?: string | null; modes?: string[]; kind?: string }[];
}
export interface RosterChild { child: string; responseMode?: string; present: boolean; lowCheckins: number }
/** A change the lead accepted on the Tomorrow page: from `since`, using Menu option `option` (1-based). */
export interface AcceptedChange { child: string; standard: string; level: number; since: string; option: number }
export interface EngineInput { asOf: string; obs: Obs[]; config: Config; roster: RosterChild[]; changes: AcceptedChange[] }

export type ActionType = 'Change' | 'Check' | '';
export interface Row {
  child: string; standard: string; level: number; current: boolean; taughtTomorrow: boolean; prereq: string; prereqStatus: '—' | 'Not yet' | 'OK';
  n: number; ind: number; sup: number; miss: number; days: number; recentN: number; recentCorrect: number; recentMiss: number;
  lastScored: string | null; daysSince: number | null; estimate: number; low: number; high: number; genDays: number; retDays: number;
  latestRetention: Outcome | 'none'; stage: Stage; watch: boolean; evidence: string; coverage: '' | 'Overdue' | 'No scored evidence';
  evidenceAge: string; changeSince: string | null; changeOption: number | null; sessionsSinceChange: number | null; last3: number | null;
  changeCheck: string; nrLookback: number; indLookback: number; nrPattern: boolean; action: ActionType; orderKey: number | null;
  eligible: boolean; changeRank: number | null; tomorrow: string; nextStep: string; why: string;
  /** Dec 8 additions. Advisory only: none of them changes a stage, an action or the order of tomorrow's plan. */
  rule: string;                 // the rule that fired, in plain words ('' when the row has no action)
  lowData: boolean;             // the action rests on fewer than 2 scored answers
  supportedShare: number | null; // (independent + with support) / scored, in the long window
  promptDependent: boolean;     // right with help most of the time, rarely without it
  reprobe: '' | 'Re-probe' | 'Access check';  // no-response escalation on this standard (never counts as a miss)
  lastMissPart: string; lastMissReason: string; // part and reason of the latest scored miss, for the Menu
  rightInOtherLanguage: number; // right answers in the other language (kept, not counted): offer the language bridge
}
export interface ChildSummary {
  child: string; present: boolean; checksToday: number; nrStandards: number; dailyCoverage: string; access: string; wellbeing: string;
  focusKey: number; focusRank: number | null; focus: boolean | null;
}
export interface ClassLine {
  standard: string; counts: Record<Stage, number>; watch: number; present: number; scanned: number; seenWrong: number;
  missRate: number | null; taughtTomorrow: boolean; decision: string;
}
export interface Check { id: number; rule: string; problems: number; ok: boolean }
export interface Plan { asOf: string; tomorrow: string; configVersion: string; observations: number; rows: Row[]; children: ChildSummary[]; classLines: ClassLine[]; checks: Check[] }

/* ---------------------------------------------------------------- school-day arithmetic (Excel NETWORKDAYS / WORKDAY) */
const day = (iso: string) => new Date(iso + 'T12:00:00Z');
const iso = (d: Date) => d.toISOString().slice(0, 10);
const isSchoolDay = (d: Date, hol: Set<string>) => d.getUTCDay() !== 0 && d.getUTCDay() !== 6 && !hol.has(iso(d));
/** School days from a to b, counting both ends (NETWORKDAYS). Negative when b is before a. */
export function networkdays(a: string, b: string, hol: Set<string>): number {
  const sign = a <= b ? 1 : -1, [lo, hi] = a <= b ? [day(a), day(b)] : [day(b), day(a)];
  let n = 0; for (const d = lo; d <= hi; d.setUTCDate(d.getUTCDate() + 1)) if (isSchoolDay(d, hol)) n++;
  return sign * n;
}
/** The school day n school days after (n < 0: before) the date (WORKDAY). */
export function workday(start: string, n: number, hol: Set<string>): string {
  const d = day(start), step = n < 0 ? -1 : 1; let left = Math.abs(n);
  while (left > 0) { d.setUTCDate(d.getUTCDate() + step); if (isSchoolDay(d, hol)) left--; }
  return iso(d);
}

/* ---------------------------------------------------------------- the Beta distribution (Excel BETAINV)
 * Since Dec 8 the counts are recency-weighted, so the shapes are real numbers. Whole-number shapes keep the exact
 * binomial identity; other shapes use the regularized incomplete beta (continued fraction, Numerical Recipes 6.4). */
const lnChoose = (n: number, k: number) => { let s = 0; for (let i = 1; i <= k; i++) s += Math.log((n - k + i) / i); return s; };
const LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
  12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
function lnGamma(z: number): number {
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z);
  z -= 1; let x = LANCZOS[0]; for (let i = 1; i < 9; i++) x += LANCZOS[i] / (z + i);
  const t = z + 7.5; return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}
function betaCf(x: number, a: number, b: number): number {
  const TINY = 1e-300; let c = 1, d = 1 - (a + b) * x / (a + 1); if (Math.abs(d) < TINY) d = TINY; d = 1 / d; let h = d;
  for (let m = 1; m <= 500; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((a + m2 - 1) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY; c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY; d = 1 / d; h *= d * c;
    aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1));
    d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY; c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY; d = 1 / d;
    const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-16) break;
  }
  return h;
}
const whole = (v: number) => Math.abs(v - Math.round(v)) < 1e-12;
/** P(X ≤ x) for X ~ Beta(a, b). Whole-number shapes: the chance of at least a successes in a+b−1 trials. */
export function betaCdf(x: number, a: number, b: number): number {
  if (x <= 0) return 0; if (x >= 1) return 1;
  if (whole(a) && whole(b)) {
    const A = Math.round(a), N = A + Math.round(b) - 1; let p = 0;
    for (let k = A; k <= N; k++) p += Math.exp(lnChoose(N, k) + k * Math.log(x) + (N - k) * Math.log(1 - x));
    return Math.min(1, p);
  }
  const front = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? front * betaCf(x, a, b) / a : 1 - front * betaCf(1 - x, b, a) / b;
}
/** Inverse of betaCdf (bisection; exact to about 1e-15). */
export function betaInv(q: number, a: number, b: number): number {
  let lo = 0, hi = 1; for (let i = 0; i < 64; i++) { const m = (lo + hi) / 2; if (betaCdf(m, a, b) < q) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

/* ---------------------------------------------------------------- the engine */
const counted = (o: Obs, S: Settings) => o.mode === 'Individual' && (o.outcome === 'Independent' || o.outcome === 'With support' || o.outcome === 'Miss' || (o.outcome === 'No response' && S.NoRespCounts));
const used = (o: Obs, S: Settings): Outcome => (o.outcome === 'No response' && S.NoRespCounts ? 'Miss' : o.outcome);
const key = (c: string, s: string, l: number) => `${c}|${s}|${l}`;
const f2 = (x: number) => x.toFixed(2);
const r1 = (x: number) => (Math.round(x * 10 + 1e-9) / 10).toFixed(1);   // the spreadsheet's TEXT(x, "0.0")
const pct = (x: number) => Math.round(x * 100) + '%';

export function buildPlan(inp: EngineInput): Plan {
  const { asOf, config: K, roster } = inp, S = K.settings, hol = new Set(K.holidays);
  const X = { ...SETTING_DEFAULTS, ...Object.fromEntries(Object.entries(S).filter(([k, v]) => k in SETTING_DEFAULTS && v != null)) } as typeof SETTING_DEFAULTS;
  // Observation-only standards (SEL, executive function) never enter the numbers: "record separately" (K master list)
  const observationOnly = new Set(K.standards.filter(x => x.kind === 'Observation').map(x => x.code));
  const obs = inp.obs.filter(o => !observationOnly.has(o.standard)).sort((a, b) => a.seq - b.seq);
  // Credit (Measures tab, Dec 8): a reply in Spanish on an English-target measure (or the reverse) is kept, never a
  // miss, and not counted for that standard. Spreadsheet: Observations "Counts".
  const targetOf = new Map((K.measures || []).map(m => [m.id, m.target || '']));
  const otherLanguage = (o: Obs) => { const t = targetOf.get(o.measure); return (t === 'English' && o.language === 'Spanish') || (t === 'Spanish' && o.language === 'English'); };
  const cnt = (o: Obs) => counted(o, S) && !otherLanguage(o);
  const tomorrow = workday(asOf, 1, hol);
  const unitStart = K.unitMap.map(u => u.date).sort()[0] || asOf;
  const tDay = K.unitMap.find(u => u.date === tomorrow);
  const taught = (std: string) => !!tDay && (tDay.main === std || tDay.others.includes(std));
  const sd = (a: string, b: string) => networkdays(a, b, hol) - 1;   // school days between two dates

  // Observations helpers: recency rank among counted observations of the same child × standard × level
  const byKey = new Map<string, Obs[]>();
  for (const o of obs) { const k = key(o.child, o.standard, o.level); if (!byKey.has(k)) byKey.set(k, []); byKey.get(k)!.push(o); }
  const rank = new Map<Obs, number>();
  for (const list of byKey.values()) { const c = list.filter(cnt); c.forEach((o, i) => rank.set(o, c.length - i)); }
  const inWin = (o: Obs) => (rank.get(o) ?? Infinity) <= S.Window;
  // Recency weights (Dec 8): the newest scored answer weighs 1, each older one λ times the one after it
  const wInd = (o: Obs) => Math.pow(S.DecayInd, rank.get(o)! - 1), wRec = (o: Obs) => Math.pow(S.DecayRecent, rank.get(o)! - 1);
  const validRetention = (o: Obs, list: Obs[]) => {
    if (o.checkType !== 'Retention' || !cnt(o)) return false;
    const prev = list.filter(p => p.seq < o.seq && p.checkType !== 'Retention' && cnt(p)).map(p => p.date).sort().pop();
    return !!prev && sd(prev, o.date) >= S.MaintR;
  };

  // Rows: every roster child × every standard in the unit × every level the child has been checked at (always level 1)
  const unitStds = K.standards.map(s => s.code).filter(c => K.unitMap.some(u => u.main === c || u.others.includes(c)));
  const specs: { child: string; standard: string; level: number }[] = [];
  for (const r of roster) for (const std of unitStds) {
    const lv = new Set([1, ...obs.filter(o => o.child === r.child && o.standard === std).map(o => o.level)]);
    [...lv].sort((a, b) => a - b).forEach(level => specs.push({ child: r.child, standard: std, level }));
  }
  const lookbackFrom = workday(asOf, -(S.AccessDays - 1), hol);
  const accepted = new Map(inp.changes.map(c => [key(c.child, c.standard, c.level), c]));

  // Pass 1: everything that depends only on the row's own observations
  const rows: Row[] = specs.map(({ child, standard, level }) => {
    const all = byKey.get(key(child, standard, level)) || [];
    const c = all.filter(cnt), win = c.filter(inWin);
    const n = win.length, ind = win.filter(o => used(o, S) === 'Independent').length, sup = win.filter(o => used(o, S) === 'With support').length;
    const miss = win.filter(o => used(o, S) === 'Miss').length, days = new Set(win.map(o => o.date)).size;
    // Weighted counts over the long window. Not yet: correct (with or without help) vs miss, weights DecayRecent.
    // Independent: independent vs everything else, weights DecayInd. The raw counts stay for the evidence line.
    const sum = (xs: Obs[], w: (o: Obs) => number) => xs.reduce((t, o) => t + w(o), 0);
    const recentCorrect = sum(win.filter(o => used(o, S) === 'Independent' || used(o, S) === 'With support'), wRec), recentMiss = sum(win.filter(o => used(o, S) === 'Miss'), wRec);
    const recentAll = sum(win, wRec), indW = sum(win.filter(o => used(o, S) === 'Independent'), wInd), allW = sum(win, wInd);
    const lastScored = c.length ? c.map(o => o.date).sort().pop()! : null, daysSince = lastScored ? sd(lastScored, asOf) : null;
    const low = betaInv(1 - S.IndConf, indW + 1, allW - indW + 1), high = betaInv(S.Conf, recentCorrect + 1, recentMiss + 1);
    const genDays = new Set(win.filter(o => o.checkType === 'New materials' && used(o, S) === 'Independent').map(o => o.date)).size;
    const ret = c.filter(o => validRetention(o, all));
    const retDays = new Set(ret.filter(o => used(o, S) === 'Independent').map(o => o.date)).size;
    const latestRetention = ret.length ? used(ret[ret.length - 1], S) : 'none';
    const stage: Stage = n < S.MinEvidence ? 'Not enough evidence'
      : high < S.NotYetCeil ? 'Not yet'
      : low >= S.Bar && days >= S.MinDays ? (genDays >= S.GenChecks ? (retDays >= S.MaintChecks && latestRetention === 'Independent' ? 'Maintained' : 'Generalized') : 'Independent')
      : 'Acquiring';
    const watch = n >= S.WatchN && c.filter(o => rank.get(o)! <= S.WatchN && used(o, S) === 'Miss').length >= S.WatchN;
    const coverage: Row['coverage'] = !lastScored ? 'No scored evidence' : daysSince! > S.CoverageD ? 'Overdue' : '';
    const first = all.map(o => o.date).sort()[0] || unitStart, age = sd(first, asOf);
    const evidenceAge = stage === 'Not enough evidence' && age > S.CoverageD ? `Still no stage after ${age} school days` : '';
    const ch = accepted.get(key(child, standard, level)) || null;
    let sessionsSinceChange: number | null = null, last3: number | null = null, changeCheck = '';
    if (ch) {
      const since = c.filter(o => o.date >= ch.since);
      sessionsSinceChange = since.length;
      last3 = since.filter(o => rank.get(o)! <= 3 && (used(o, S) === 'Independent' || (stage === 'Not yet' && used(o, S) === 'With support'))).length;
      changeCheck = sessionsSinceChange < S.EscMin ? `Too early: ${sessionsSinceChange} of ${S.EscMin} sessions` : last3 >= 2 ? 'Working: keep going' : 'Not working: try next option';
    }
    const lastMiss = [...win].reverse().find(o => used(o, S) === 'Miss');
    const ind5 = obs.filter(o => o.child === child && o.standard === standard && o.mode === 'Individual' && o.date >= lookbackFrom);
    const nrLookback = ind5.filter(o => o.outcome === 'No response').length, indLookback = ind5.length;
    const maxLevel = Math.max(0, ...obs.filter(o => o.child === child && o.standard === standard).map(o => o.level));
    return {
      child, standard, level, current: level >= maxLevel, taughtTomorrow: taught(standard), prereq: K.standards.find(s => s.code === standard)?.prereq || '', prereqStatus: '—',
      n, ind, sup, miss, days, recentN: recentAll, recentCorrect, recentMiss, lastScored, daysSince, estimate: (indW + 1) / (allW + 2), low, high, genDays, retDays,
      latestRetention, stage, watch,
      evidence: `${ind} of ${n} independent (${sup} with support, ${miss} missed) over ${days} days; recency-weighted: ${r1(indW)} of ${r1(allW)} independent, ${r1(recentCorrect)} correct of ${r1(recentAll)}`,
      coverage, evidenceAge, changeSince: ch?.since ?? null, changeOption: ch?.option ?? null, sessionsSinceChange, last3, changeCheck,
      nrLookback, indLookback, nrPattern: false, action: '', orderKey: null, eligible: false, changeRank: null, tomorrow: '', nextStep: '', why: '',
      rule: '', lowData: false, supportedShare: n ? (ind + sup) / n : null,
      promptDependent: n >= X.PromptDepMin && (ind + sup) / n >= X.PromptDepShare && low < S.Bar,
      reprobe: nrLookback >= X.AccessCheckAt ? 'Access check' : nrLookback >= X.ReprobeAt ? 'Re-probe' : '',
      lastMissPart: lastMiss?.part ?? '', lastMissReason: lastMiss?.reason ?? '',
      rightInOtherLanguage: all.filter(o => otherLanguage(o) && (o.outcome === 'Independent' || o.outcome === 'With support')).length,
    };
  });

  // Pass 2: what depends on other rows (prerequisites) and the action for tomorrow
  rows.forEach((r, i) => {
    r.prereqStatus = !r.prereq ? '—' : rows.some(x => x.child === r.child && x.standard === r.prereq && x.stage === 'Not yet') ? 'Not yet' : 'OK';
    r.nrPattern = r.current && r.indLookback > 0 && r.nrLookback / r.indLookback >= S.AccessShare;
    const notWorking = r.changeCheck === 'Not working: try next option';
    r.action = r.current && (notWorking || (r.stage === 'Not yet' && !r.changeSince)) ? 'Change'
      : r.watch || (r.current && r.coverage !== '') || r.stage === 'Not enough evidence' || r.stage === 'Independent'
        || (r.stage === 'Generalized' && r.daysSince !== null && r.daysSince >= S.MaintR) ? 'Check' : '';
    if (r.action) {
      const tier = notWorking ? 1 : r.stage === 'Not yet' ? 2 : r.watch ? 3 : r.coverage !== '' ? 4 : r.stage === 'Not enough evidence' ? 5 : 6;
      r.orderKey = tier * 10000 - (r.daysSince ?? 999) + (i + 5) / 10000;   // ties: the order of the rows (the template's ROW()/10000)
    }
    r.eligible = r.action === 'Change' && r.taughtTomorrow && r.prereqStatus !== 'Not yet';
  });
  rows.forEach(r => { if (r.eligible) r.changeRank = rows.filter(x => x.eligible && x.orderKey! < r.orderKey!).length + 1; });

  // Children: daily coverage, flags, and focus children (one slot per child, most urgent check first)
  const children: ChildSummary[] = roster.map(k => {
    const mine = rows.filter(r => r.child === k.child), checks = mine.filter(r => r.action === 'Check').map(r => r.orderKey!);
    const checksToday = obs.filter(o => o.child === k.child && o.date === asOf && o.mode === 'Individual').length;
    const nrStandards = mine.filter(r => r.nrPattern).length;
    return {
      child: k.child, present: k.present, checksToday, nrStandards,
      dailyCoverage: k.present && checksToday === 0 ? 'No individual check today' : '',
      access: nrStandards >= S.AccessStd ? `Access or regulation review (no-responses across ${nrStandards} standards)` : '',
      wellbeing: k.lowCheckins >= S.WellLow ? `Follow up on check-ins (${k.lowCheckins} low in ${S.AccessDays} days)` : '',
      focusKey: checks.length ? Math.min(...checks) : 0, focusRank: null, focus: null,
    };
  });
  children.forEach(k => { if (k.focusKey > 0) { k.focusRank = children.filter(x => x.focusKey > 0 && x.focusKey < k.focusKey).length + 1; k.focus = k.focusRank <= S.FocusSlots; } });

  const menuFirst = (stage: Stage) => K.menu.find(m => m.stage === stage && m.reason === 'Any' && m.part === 'Any')?.options[0] || '';
  rows.forEach(r => {
    const focus = children.find(k => k.child === r.child)?.focus;
    r.tomorrow = r.action === 'Change'
      ? (r.prereqStatus === 'Not yet' ? `Waits: prerequisite ${r.prereq} first` : !r.taughtTomorrow ? 'Waits: not taught tomorrow' : r.changeRank! <= S.ChangesPerDay ? 'Change tomorrow' : 'Waiting: over capacity')
      : r.action === 'Check' ? (focus ? 'Check tomorrow (focus child)' : 'Waiting: focus slots full') : '';
    r.nextStep = r.prereqStatus === 'Not yet' && r.stage === 'Not yet' ? `Teach ${r.prereq} first; this standard waits`
      : r.changeCheck === 'Not working: try next option' ? `Switch to the next option on the Menu; after ${S.EscOptions} failed options, specialist review`
      : r.watch && r.stage !== 'Not yet' ? 'Focus check tomorrow; no lesson change yet'
      : r.coverage === 'No scored evidence' ? 'Focus check tomorrow in the child\'s response mode'
      : menuFirst(r.stage);
    r.rule = !r.action ? ''
      : r.changeCheck === 'Not working: try next option' ? `Change not working: ${r.last3} of the last 3 answers succeeded after ${r.sessionsSinceChange} since the change (needs 2)`
      : r.action === 'Change' ? `Not yet: 90% sure recent accuracy is under ${f2(S.NotYetCeil)} (high end ${f2(r.high)})`
      : r.watch ? `Watch: the last ${S.WatchN} scored answers were misses`
      : r.coverage === 'No scored evidence' ? 'Coverage: no scored answer yet on this standard'
      : r.coverage === 'Overdue' ? `Coverage: last scored ${r.daysSince} school days ago (limit ${S.CoverageD})`
      : r.stage === 'Not enough evidence' ? `Not enough evidence: ${r.n} of ${S.MinEvidence} scored answers`
      : r.stage === 'Independent' ? 'Independent: check with new materials before moving up'
      : r.stage === 'Generalized' ? `Retention: ${r.daysSince} school days since the last check (check after ${S.MaintR})` : '';
    r.lowData = !!r.action && r.n < 2;
    r.why = `${r.stage} at level ${r.level}: independent low end ${f2(r.low)} vs bar ${f2(S.Bar)} over ${r.days} of ${S.MinDays} days; recent accuracy high end ${f2(r.high)} vs Not-yet line ${f2(S.NotYetCeil)}; ${r.n} of ${S.MinEvidence} sessions minimum; new materials ${r.genDays} of ${S.GenChecks} days`;
  });

  // The class: stage counts at each child's current level, and the decision from today's whole-class scan only
  const present = roster.filter(k => k.present).length;
  const classLines: ClassLine[] = unitStds.map(std => {
    const cur = rows.filter(r => r.standard === std && r.current);
    const counts = Object.fromEntries(STAGES.map(s => [s, cur.filter(r => r.stage === s).length])) as Record<Stage, number>;
    const scan = obs.filter(o => o.standard === std && o.mode === 'Class scan' && o.date === asOf);
    const scanned = scan.length, seenWrong = scan.filter(o => o.outcome === 'Seen wrong').length, missRate = scanned ? seenWrong / scanned : null;
    const ny = counts['Not yet'], t = taught(std);
    const decision = !t ? 'Not taught tomorrow: no class change'
      : !scanned ? (ny >= S.GroupMin ? `No scan today. Small group from individual data: ${ny} children at Not yet` : 'No scan today')
      : scanned / present < S.MinScanShare ? `Too few scanned (${scanned} of ${present}): no class decision`
      : missRate! >= S.ReteachShare ? `Whole-class reteach: ${seenWrong} of ${scanned} seen wrong (line ${pct(S.ReteachShare)})`
      : ny >= S.GroupMin ? `Small group: ${ny} children at Not yet` : `No class change: ${seenWrong} of ${scanned} seen wrong`;
    return { standard: std, counts, watch: cur.filter(r => r.watch).length, present, scanned, seenWrong, missRate, taughtTomorrow: t, decision };
  });

  // The nightly safety net
  // Evidence_Calc: sessions needed when the oldest one was not independent (recency-weighted), and misses in a row for Not yet
  const geo = (l: number, k: number) => (1 - Math.pow(l, k)) / (1 - l);
  let oneMiss = 2; while (oneMiss <= 101 && betaInv(1 - S.IndConf, 1 + geo(S.DecayInd, oneMiss - 1), 1 + Math.pow(S.DecayInd, oneMiss - 1)) < S.Bar) oneMiss++;
  const indReachable = (Math.log(1 - S.IndConf) / Math.log(S.Bar) - 1) * (1 - S.DecayInd) < 1;
  const notYetReachable = (Math.log(1 - S.Conf) / Math.log(1 - S.NotYetCeil) - 1) * (1 - S.DecayRecent) < 1;
  const CH: [string, number][] = [
    ['Every child present today has at least one individual check', children.filter(k => k.dailyCoverage).length],
    ['Every child has scored evidence on every active standard within D school days (silence does not count)', rows.filter(r => r.current && r.coverage !== '').length],
    ['No child stays at "Not enough evidence" for more than D school days after their first check at that level (or the unit start)', rows.filter(r => r.evidenceAge).length],
    ['No child is at Not yet without a change running', rows.filter(r => r.current && r.stage === 'Not yet' && !r.changeSince).length],
    ['No change keeps running after it stops working', rows.filter(r => r.changeCheck === 'Not working: try next option').length],
    ['No needed change or check waits more than W days (this counts what waits today)', rows.filter(r => r.tomorrow.startsWith('Wait')).length],
    ['No-response patterns are reviewed, not counted as misses', children.filter(k => k.access).length],
    ['Low check-ins are followed up', children.filter(k => k.wellbeing).length],
    ['Independent can be reached: the recency weight and the long window allow it', indReachable && S.Window >= oneMiss ? 0 : 1],
    ['Not yet can be reached with the recency weight', notYetReachable ? 0 : 1],
    ['The focus rotation reaches every child within D days', Math.ceil(S.ClassSize / S.FocusSlots) <= S.CoverageD ? 0 : 1],
  ];
  const checks = CH.map(([rule, problems], i) => ({ id: i + 1, rule, problems, ok: problems === 0 }));
  return { asOf, tomorrow, configVersion: K.version, observations: obs.length, rows, children, classLines, checks };
}
