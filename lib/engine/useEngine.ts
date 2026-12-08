'use client';
/* The assessment engine on live data (Dec 7, 2026), for the Tomorrow and Results pages.
 *
 * Until the Dec 7 migration (children, observations, plan_changes) is applied and the store syncs it, the multi-day
 * log is kept on this device: each day's records become observations (lib/engine/fromRecords.ts) and are saved by
 * date, so tomorrow's plan sees every earlier day recorded here. A child is followed across days by site, class and
 * student number (the children table replaces this). The lead's decisions on tomorrow's changes are saved the same way.
 * The engine itself (lib/engine/engine.ts) is pure; everything this hook adds is visible on the page. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { St, students, useRuntime, type Student } from '@/lib/runtime';
import { buildPlan, networkdays, workday, type AcceptedChange, type Config, type EngineInput, type Obs, type Plan, type Row } from './engine.ts';
import { recordsToObs } from './fromRecords.ts';
import { DEFAULT_CONFIG, DEFAULTS_REVIEWED } from './defaultConfig.ts';

export interface Decision { child: string; standard: string; level: number; since: string; decision: 'accept' | 'other option' | 'skip'; option: number | null; reason: string | null; at: string; by: string }
interface Log { v: 1; days: Record<string, Obs[]> }
const read = <T,>(k: string, fallback: T): T => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? fallback; } catch { return fallback; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };
const dayNo = (d: string) => Math.round(Date.parse(d + 'T12:00:00Z') / 86400000);

export interface EngineView {
  plan: Plan; yesterday: Plan | null; config: Config; reviewed: boolean; unitMapMissing: boolean; today: Obs[];
  nameOf: (child: string) => string; keyOf: (s: Student) => string; decisions: Decision[];
  decide: (r: Row, decision: Decision['decision'], option: number | null, reason: string | null) => void;
  menuOptions: (r: Row) => string[];
  /** Everything the engine reads tonight (the growth report runs the engine as of past dates from it). */
  input: EngineInput; scope: string;
}

export function useEngine(): EngineView | null {
  const rt = useRuntime(), [ver, setVer] = useState(0);
  const d = rt.ready ? St().get() : null;
  const scope = d ? `${d.session.site}|${d.session.className}` : '';
  const LOG = `dreams-engine-log:v1:${scope}`, DEC = `dreams-engine-decisions:v1:${scope}`;
  const keyOf = useCallback((s: Student) => `${scope}|${s.no}`, [scope]);

  const view = useMemo(() => {
    if (!rt.ready || !d) return null;
    const date = d.session.date, list = students(), config = DEFAULT_CONFIG;
    const closeStandard = config.unitMap.find(u => u.date === date)?.main || undefined;   // the exit ticket checks the day's main standard
    const today = recordsToObs(list as never, { date, startSeq: dayNo(date) * 1000, childKey: s => keyOf(s as unknown as Student), closeStandard });
    const log = read<Log>(LOG, { v: 1, days: {} });
    const obs = [...Object.entries(log.days).filter(([k]) => k !== date).flatMap(([, o]) => o), ...today];
    // No unit map yet: every standard with evidence is treated as taught tomorrow (shown on the page)
    const hol = new Set(config.holidays), tomorrow = workday(date, 1, hol);
    const unitMapMissing = !config.unitMap.length;
    const observationOnly = new Set(config.standards.filter(x => x.kind === 'Observation').map(x => x.code));
    const withEvidence = [...new Set(obs.map(o => o.standard))].filter(c => !observationOnly.has(c));
    const unitMap = unitMapMissing ? [{ date: tomorrow, main: '', others: withEvidence }, { date, main: '', others: withEvidence }] : config.unitMap;
    const cfg: Config = { ...config, unitMap };
    const decisions = read<Decision[]>(DEC, []);
    const latest = new Map<string, Decision>(); decisions.forEach(x => latest.set(`${x.child}|${x.standard}|${x.level}`, x));
    const changes: AcceptedChange[] = [...latest.values()].filter(x => x.decision !== 'skip' && x.since <= tomorrow)
      .map(x => ({ child: x.child, standard: x.standard, level: x.level, since: x.since, option: x.option || 1 }));
    const roster = list.map(s => ({ child: keyOf(s), responseMode: (s as unknown as { response_mode?: string }).response_mode, present: s.present === true, lowCheckins: 0 }));
    const input: EngineInput = { asOf: date, obs, config: cfg, roster, changes };
    const plan = buildPlan(input);
    const prev = workday(date, -1, hol), earlier = obs.filter(o => o.date <= prev);
    const yesterday = earlier.length && networkdays(prev, date, hol) === 2 ? buildPlan({ asOf: prev, obs: earlier, config: cfg, roster, changes: changes.filter(c => c.since <= prev) }) : null;
    const names = new Map(list.map(s => [keyOf(s), s.name]));
    // Menu options: the stage's general row first (what the engine suggests), then any row written for the reason or the
    // lesson part of the child's latest miss (e.g. "Correct in Spanish", "Learn with Pep"). Research synthesis, Dec 8.
    const lc = (x: string) => x.toLowerCase(), PARTS: Record<string, string> = { move: 'move together', pep: 'learn with pep', sent: 'make sentences', read: 'read together', comp: 'comprehension', close: 'closing' };
    const menuOptions = (r: Row) => {
      const part = PARTS[r.lastMissPart] || lc(r.lastMissPart), reason = r.rightInOtherLanguage > 0 ? 'correct in spanish' : lc(r.lastMissReason);
      const fits = (m: Config['menu'][number]) => m.stage === r.stage && (m.reason === 'Any' || lc(m.reason) === reason) && (m.part === 'Any' || lc(m.part) === part);
      const general = cfg.menu.find(m => m.stage === r.stage && m.reason === 'Any' && m.part === 'Any')?.options || [];
      const specific = cfg.menu.filter(m => fits(m) && !(m.reason === 'Any' && m.part === 'Any')).flatMap(m => m.options);
      return [...new Set([...general, ...specific])];
    };
    return { plan, yesterday, config: cfg, reviewed: DEFAULTS_REVIEWED, unitMapMissing, today, decisions, menuOptions, input, scope,
      nameOf: (c: string) => names.get(c) || 'Child ' + c.split('|').pop() };
  }, [rt.ready, rt.v, ver, LOG, DEC, keyOf]); // eslint-disable-line react-hooks/exhaustive-deps

  // Save today's observations into the device log (each day is rebuilt from that day's records)
  useEffect(() => {
    if (!view || !d) return;
    const log = read<Log>(LOG, { v: 1, days: {} });
    if (JSON.stringify(log.days[d.session.date] || []) !== JSON.stringify(view.today)) { log.days[d.session.date] = view.today; write(LOG, log); }
  }, [view, LOG]); // eslint-disable-line react-hooks/exhaustive-deps

  const decide = useCallback((r: Row, decision: Decision['decision'], option: number | null, reason: string | null) => {
    if (!view) return;
    const list = read<Decision[]>(DEC, []);
    list.push({ child: r.child, standard: r.standard, level: r.level, since: view.plan.tomorrow, decision, option, reason, at: new Date().toISOString(), by: St().me()?.name || '' });
    write(DEC, list); setVer(v => v + 1);
  }, [view, DEC]);

  return view ? { ...view, keyOf, decide } : null;
}
