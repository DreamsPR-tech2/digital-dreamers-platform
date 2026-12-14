'use client';
/* Executive Live view (the Secretary's screen, Dec 1): the feedback loop of the platform on one 1920 × 1080 screen.
 *   lesson progress → the standards this part teaches and assesses → evidence recorded live → teaching now ·
 *   tomorrow's plan · progress over time.
 * Everything comes from the shared data and the board state (lib/exec.ts, lib/plan.ts, lib/standards.ts);
 * nothing is staged. When an adult records something, the screen walks the eye through what it touched, in order:
 * the counters and the checkpoint, then the standard, then tomorrow's plan, then the trend (only the ones it changed).
 * Children are shown by student code unless the presenter switches names on (N).
 */
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { BASE, C, comp, TOT, isDemo, St, students, summary, useRuntime, withRoom, type BoardState } from '@/lib/runtime';
import { anonymize, assessed, checkpoints, partStandards, precheck, evidenceRecords, goalEvidence, standardsNow, type Checkpoint, type ExecStudent, type PartStd, type StdCard } from '@/lib/exec';
import { DEPR, DEPR_CODES, deprStatus, stdName } from '@/lib/standards';
import { useSettings } from '@/lib/settings';
import { flagOn } from '@/lib/flags';
import type { FeedEvent } from '@/lib/feed';
import { useTomorrow } from '@/lib/useTomorrow';
import { FlowStrip, UseNow } from '@/components/DataFlow';
import { SCREEN_PARTS, flowNow } from '@/lib/dataflow';
import { Logo, fmtTime } from '@/components/ui';

/** A page drawn at a fixed design width (an iPad screen), scaled to fit its box. View only: no clicks reach it. */
export function Scaled({ src, w, title, className = 'mirror' }: { src: string; w: number; title: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null), [sz, setSz] = useState({ s: 0.5, h: 800 });
  useEffect(() => {
    const el = box.current; if (!el) return;
    const fit = () => { const s = Math.min(el.clientWidth / w, 1.4); setSz({ s, h: el.clientHeight / s }); };
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, [w]);
  return <div ref={box} className={className}><iframe src={src} title={title} tabIndex={-1} style={{ width: w, height: sz.h, transform: `scale(${sz.s})` }} /></div>;
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** A number that counts to its new value (instantly with reduced motion). */
function Num({ v }: { v: number }) {
  const [shown, setShown] = useState(v), from = useRef(v);
  useEffect(() => {
    const a = from.current; from.current = v;
    if (a === v || reduced()) { setShown(v); return; }
    let raf = 0; const t0 = performance.now();
    const step = (t: number) => { const p = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - p, 3); setShown(Math.round(a + (v - a) * e)); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [v]);
  return <>{shown}</>;
}
/** A brief highlight over its parent, started `delay` ms after a new record (one step of the walk-through). */
const Flash = ({ on, id, delay = 0 }: { on: boolean; id: number; delay?: number }) =>
  on ? <i className="xfl" key={id} aria-hidden="true" style={{ animationDelay: `${delay}ms` }} /> : null;
/** Steps of the walk-through after a new record, in ms. */
const STEP = { count: 0, check: 200, std: 650, plan: 1100, trend: 1550 };

interface Pulse { id: number; cps: string[]; goals: string[]; plan: string[]; trend: boolean; records: boolean }
const NO_PULSE: Pulse = { id: 0, cps: [], goals: [], plan: [], trend: false, records: false };
const PLAN_KEY = (d: string) => `dreams-plan:v3:${d}`;

export default function ExecDashboard({ feed, lastAt, present, dataLive, synced, onDetail: onDetailIn }: {
  feed: FeedEvent[]; lastAt: string | null; present: boolean; dataLive: boolean; synced: boolean; onDetail?: () => void;
}) {
  const rt = useRuntime(), c = C(), d = St().get(), list = students() as unknown as ExecStudent[], sm = summary();
  const bs: Partial<BoardState> = rt.board || {}, N = c.boxes.length, cur = bs.cur || 0, box = cur >= 1 && cur <= N ? c.boxes[cur - 1] : null;
  const [names, setNames] = useState(false);
  const showPlan = flagOn('adapt');
  const onDetail = flagOn('records') ? onDetailIn : undefined;   // Every record: hidden for now (Dec 12); ?flags=records shows it   // Adapt and Grow: hidden for now (Dec 12); ?flags=adapt shows them on this browser
  const here = list.filter(s => s.present !== false);
  const who = (t: string) => (names ? t : anonymize(t, list));
  const childLabel = (name?: string) => { if (!name) return ''; const s = list.find(x => x.name === name); return s ? (names ? name : `Student #${s.no}`) : 'A student'; };   // never a raw name

  // ---- what the screen shows (all derived) ----
  const records = list.reduce((a, s) => a + evidenceRecords(s), 0);
  const assessedN = here.filter(assessed).length;
  const byPart = useSettings().byPart;   // By part off (Setup, this computer): no lesson-part counts here either
  const goals = goalEvidence(list, { parts: byPart });
  const goalsHit = DEPR_CODES.filter(k => goals[k]).length;
  const partStds = partStandards(list, { parts: byPart, bb: bs.bb });   // the timeline's standard circles
  const cps = checkpoints({ students: list, results: sm.students, compDone: list.map(s => comp(s as never).complete), boxes: c.boxes, cur,
    stopsCalled: d.activity?.stops?.length || 0, stopWatched: 0 });   // every child here is marked (Nov 30)
  const screening = cps[0].state === 'active' || cps[0].state === 'partial';
  const std = standardsNow(box?.id ?? null, { screening: screening && cps[0].n < cps[0].of, goals, parts: byPart, bb: bs.bb, pepPart: bs.pepPart });
  // parts 1–4: the initial screen (the precheck) runs 1:1 alongside, shown as its own block beside the part's goal
  const showPre = !!box && SCREEN_PARTS.includes(box.id), pre = precheck({ students: list as never, results: sm.students });
  const screenCodes = std.cards.filter(x => x.role === 'screen').map(x => x.code);
  const stdCards = showPre ? std.cards.filter(x => x.role !== 'screen') : std.cards;
  // progress toward the DEPR standards: each child's result on each standard today (the Class page's numbers)
  const deprRows = useMemo(() => { const st = here.map(s => deprStatus(s as never, { parts: byPart }));
    return DEPR_CODES.map(code => { const n = { code, met: 0, sup: 0, not: 0 }; st.forEach(r => { const m = r[code]?.mark; if (m) n[m]++; }); return n; });
  }, [rt.v, byPart]); // eslint-disable-line react-hooks/exhaustive-deps
  const tot = deprRows.reduce((a, r) => ({ met: a.met + r.met, all: a.all + r.met + r.sup + r.not }), { met: 0, all: 0 });
  const trend = { overall: deprRows.map(r => [r.met, r.sup, r.not]) };
  const plan = useTomorrow()!;   // tomorrow's plan, built from today's records by DEPR standard (lib/tomorrow.ts)
  // how the data is used right now in this part (the teacher's who-to-call list, the Brain Break pick, the reader level)
  const now = flowNow(box?.id ?? null, { board: { ...bs, letters: c.letters, compAsks: c.comp?.asks } as never, students: list as never, results: sm.students,
    classLevel: sm.class_level, levelCounts: sm.level_counts, screened: sm.screened, levelLog: d.levelLog,
    activityName: id => c.brainBreaks?.find((x: { id: string; en: string }) => x.id === id)?.en || id });
  const changes = useMemo(() => plan.lines.filter(l => l.scope !== 'same').map(l => ({ b: l.part, l, key: l.id + '|' + l.text })), [plan]);

  // tomorrow's plan status: a teacher-saved version on this device, or the live draft
  const [saved, setSaved] = useState<{ at: string; by?: string } | null>(null);
  useEffect(() => { try { const x = JSON.parse(localStorage.getItem(PLAN_KEY(d.session.date)) || 'null'); setSaved(x?.at ? { at: x.at, by: x.by } : null); } catch { setSaved(null); } }, [rt.v, d.session.date]);

  // ---- the walk-through after each new record: what changed, in order ----
  const [pulse, setPulse] = useState<Pulse>(NO_PULSE);
  const prev = useRef<{ records: number; cps: Record<string, number>; goals: Record<string, number>; plan: Set<string>; trend: string } | null>(null);
  const seen = useRef(new Map<string, number>()), seq = useRef(0);
  useEffect(() => {
    const snap = { records, cps: Object.fromEntries(cps.map(x => [x.id, x.n])), goals: { ...goals }, plan: new Set(changes.map(x => x.key)),
      trend: JSON.stringify(trend.overall) };
    const p = prev.current; prev.current = snap;
    changes.forEach(x => { if (!seen.current.has(x.key)) seen.current.set(x.key, p ? ++seq.current : 0); });
    if (!p) return;
    const cpsCh = Object.keys(snap.cps).filter(k => snap.cps[k] !== p.cps[k]);
    const goalsCh = Object.keys({ ...snap.goals, ...p.goals }).filter(k => (snap.goals[k] || 0) !== (p.goals[k] || 0));
    const planNew = [...snap.plan].filter(k => !p.plan.has(k));
    if (snap.records === p.records && !cpsCh.length && !goalsCh.length && !planNew.length) return;
    setPulse(q => ({ id: q.id + 1, cps: cpsCh, goals: goalsCh, plan: planNew, trend: snap.trend !== p.trend, records: snap.records !== p.records }));
  }, [rt.v]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return;
      const k = e.key.toLowerCase();
      if (k === 'n') setNames(x => !x);
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, []);

  const taps = feed.filter(e => e.device !== 'board' && e.who !== 'Live view').length;   // records in the full feed (D)
  const latest = feed.find(e => e.device !== 'board' && e.who !== 'Live view') || null;
  const shownChanges = [...changes].sort((a, b) => (seen.current.get(b.key) || 0) - (seen.current.get(a.key) || 0)).slice(0, 3);
  const unit = c.unit || {}, date = new Date(d.session.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const color = (id?: string) => (id ? `var(--${c.boxes.find((b: { id: string }) => b.id === id)?.color})` : 'var(--navy)');

  return (
    <div className={'xd' + (present ? ' presenting' : '') + (showPlan ? '' : ' no-plan')}>
      {/* 1 · header */}
      <header className="xd-top">
        <Logo h={34} />
        <div className="xd-title"><b>{unit.title}<i> · {unit.titleEs}</i></b>
          <span>{unit.eyebrow} · {d.session.site}{d.session.className ? ` · ${d.session.className}` : ''} · {date}</span></div>
        <div className="xd-status">
          {isDemo() || d.demo ? <span className="xd-demo" title="Every child in this room is fictional">Demo data · fictional children</span> : null}
          <span className={'xd-live' + (dataLive ? ' on' : '')}>{synced ? (dataLive ? 'Records live' : 'Reconnecting…') : 'This device only'}</span>
          <span className={'xd-live' + (rt.connected ? ' on' : '')}>{rt.connected ? 'Board live' : 'Board not open'}</span>
          <span className="xd-since">{lastAt ? `Updated ${fmtTime(lastAt)}` : 'Waiting for the first record'}</span>
          {onDetail ? <button type="button" className="btn white sm" onClick={onDetail} title="Every record, the iPads and the board (D)">Every record</button> : null}
        </div>
      </header>

      {/* 2 · lesson progress */}
      {/* how data informs each part: the same rules as the teacher's iPad and the board (lib/dataflow.ts) */}
      <div className="xd-prog"><FlowStrip boxes={c.boxes} cur={cur} /></div>

      {/* 3 · standards in this part */}
      <section className={'xd-std with-use' + (showPre ? ' with-pre' : '')} aria-label="Standards in this part">
        <div className="xd-std-h">
          <h2>Department of Education standards in this part</h2>
        </div>
        <div className="xd-std-cards">
          {stdCards.length ? stdCards.slice(0, showPre ? 2 : 4).map(s => <StdCardView key={s.code + s.role} s={s} here={s.role === 'screen' ? here.filter(x => (x as { assess?: boolean }).assess !== false).length : here.length}
            flash={<Flash on={pulse.goals.includes(s.code)} id={pulse.id} delay={STEP.std} />} />)
            : box ? <p className="xd-empty">{box.title} builds routine and self-regulation: the pilot standards assign it no literacy standard.{showPre ? ' The initial screen running alongside is assessed against DEPR standards.' : ''}</p>
            : <p className="xd-empty">The standards for each part appear here as the teacher moves the board.</p>}
        </div>
        {showPre ? <div className="xd-pre" aria-live="polite" aria-label="Concurrent precheck">
          <Flash on={pulse.cps.includes('screen')} id={pulse.id} delay={STEP.check} />
          <span className="xd-sc-k">Concurrent precheck · initial screen, 1:1</span>
          <div className="xd-pre-row">
            <div className="xd-pre-fig"><b><Num v={pre.done} /><small>/{pre.of}</small></b><span>children prechecked</span></div>
            <div className="xd-pre-lv">{([1, 2, 3] as const).map(L => <span key={L} className={'lv' + L}><em>L{L}</em>{pre.levels[L]}</span>)}
              <small>{pre.avg !== null ? `average ${pre.avg}/${TOT()}` : 'levels appear as screens are saved'}</small></div>
          </div>
          <div className={'xd-pre-now' + (pre.now ? ' on' : '')}>
            {pre.now ? <><i className="xd-pre-dot" aria-hidden="true" /><span><b>Now: {names ? pre.now.name : `Student #${pre.now.no}`}</b>
              {` · ${pre.now.items} of ${pre.now.of} items done`}{pre.now.partial ? ` · ${pre.now.partial}/${TOT()} so far` : ''}</span>
              <em>{pre.now.by ? `${pre.now.by} · ` : ''}since {fmtTime(pre.now.since)}</em></>
              : <span>{pre.done >= pre.of && pre.of ? 'Every child here is prechecked' : 'Between children: the next one starts when the screener opens them'}</span>}
          </div>
          {screenCodes.length ? <span className="xd-pre-goals">Gives evidence for {screenCodes.join(' · ')}</span> : null}
        </div> : null}
        <UseNow part={box?.id ?? null} now={now} who={t => (list.some(x => x.name === t) ? childLabel(t) : who(t))} />
      </section>

      {/* 4 · live evidence */}
      <section className="xd-ev" aria-label="Live evidence collection">
        <div className="xd-ev-main">
          <div className="xd-ev-h"><h2 className="xd-stepn">{showPlan ? <i>1</i> : null}Assessment timeline</h2><span className="xd-tag">Evidence is recorded while the teacher teaches: no separate test</span>
            {byPart ? <span className="xd-tl-key"><span className="xd-sd-k" aria-hidden="true" />Under each part: the standards it assesses and the children with evidence. Hover a standard to read it.</span> : null}</div>
          <div className="xd-metrics">
            <Metric v={assessedN} of={here.length} label="children with evidence today" flash={<Flash on={pulse.records} id={pulse.id} delay={STEP.count} />} />
            <Metric v={records} label="evidence records, each tied to a DEPR standard" flash={<Flash on={pulse.records} id={pulse.id} delay={STEP.count} />} />
            <Metric v={goalsHit} of={DEPR_CODES.length} label="DEPR standards with evidence today" flash={<Flash on={pulse.goals.length > 0} id={pulse.id} delay={STEP.std} />} />
          </div>
          <Timeline cps={cps} cur={cur} pulse={pulse} byPart={byPart} stds={partStds} here={here.length} />
        </div>
        <aside className="xd-latest" aria-live="polite" aria-label="Latest record">
          <h3>Latest record{onDetail && taps ? <button type="button" className="xd-all" onClick={onDetail}>All {taps} →</button> : null}</h3>
          {latest ? <div className="xd-l-body" key={latest.id}>
            <span className="xd-l-time">{fmtTime(latest.at)} · {latest.who}</span>
            {latest.part ? <dl className="xd-l-rows">   {/* Dec 12: Student · Lesson part · Collection · Standard */}
              <dt>Student</dt><dd><b>{latest.child ? childLabel(latest.child) : '–'}</b></dd>
              <dt>Lesson part</dt><dd>{latest.part}</dd>
              <dt>Collection</dt><dd>{latest.how}</dd>
              <dt>Standard</dt><dd>{latest.codes?.length ? latest.codes.map(code => <StdTip key={code} code={code} />)
                : <span className="muted">No DEPR standard (attendance or routine)</span>}</dd>
            </dl> : <>   {/* a record stored before Dec 12: no parts */}
              {latest.child ? <b className="xd-l-kid">{childLabel(latest.child)}</b> : null}
              <p className="xd-l-what">{latest.what}</p>
              {(() => { const codes = (latest.align.match(/K\.[A-Z0-9.]+[a-zA-Z]?/g) || []).map(c => c.replace(/\.$/, '')).filter(c => DEPR[c]);   // older records: the codes in the text, hoverable too
                return codes.length ? <span className="xd-l-goal xd-l-codes">{codes.map(code => <StdTip key={code} code={code} />)}</span> : <span className="xd-l-goal">{latest.align}</span>; })()}</>}
          </div> : <p className="xd-empty">Each record an adult makes on an iPad or phone appears here.</p>}
        </aside>
      </section>

      {/* 5 · teaching now · tomorrow · over time */}
      {/* the product in three steps: 1 Assess (the evidence box above) → 2 Adapt → 3 Grow, the same loop in every classroom */}
      {showPlan ? <div className="xd-three xd-flow two">

        <section className="xd-p xd-plan" aria-label="Tomorrow’s plan">
          <header className="xd-p-h"><h2 className="xd-stepn"><i>2</i>Adapt</h2><span className="xd-p-sub">{plan.label}</span></header>
          <p className="xd-tag">Tomorrow’s lesson closes today’s gaps</p>
          <div className="xd-plan-fig"><b><Num v={plan.stats.changes} /></b><span>changes for tomorrow<br /><em>{plan.stats.children} of {plan.stats.total} children get their own support · {saved ? 'saved by the teacher' : 'draft for the teacher'}</em></span></div>
          <ol className="xd-loop">
            {shownChanges.length ? shownChanges.map(x => <li key={x.key} className={pulse.plan.includes(x.key) ? 'new' : ''}>
              <Flash on={pulse.plan.includes(x.key)} id={pulse.id} delay={STEP.plan} />
              <span className="xd-saw"><i>Evidence</i>{x.l.because}</span>
              <span className="xd-do"><i>Response</i><b className="xd-part" style={{ ['--bc' as string]: color(x.b) } as CSSProperties}>{c.boxes.find((b: { id: string }) => b.id === x.b)?.n}</b>{who(x.l.text)}</span></li>)
              : <li className="xd-empty">No changes yet: each part stays as planned until the evidence shows a child needs something different.</li>}
          </ol>
          <Link className="xd-more" href={withRoom('/tomorrow/')}>The full plan →</Link>
        </section>

        <section className="xd-p xd-trend" aria-label="Grow: progress toward the Department of Education standards">
          <Flash on={pulse.trend} id={pulse.id} delay={STEP.trend} />
          <header className="xd-p-h"><h2 className="xd-stepn"><i>3</i>Grow</h2><span className="xd-p-sub">today · {here.length} children</span></header>
          <p className="xd-tag">Every child moves toward the Department of Education standards</p>
          <div className="xd-trend-fig"><b>{tot.all ? Math.round((tot.met / tot.all) * 100) + '%' : '–'}</b><span>of today’s results met on their own<br /><em>{tot.met} of {tot.all} results · evidence, not mastery</em></span></div>
          <div className="xd-dgrid" aria-label="Each DEPR standard: met, with support, not yet" title="Bars: children met · with support · not yet, of the children here">
            {deprRows.map(r => { const ev = r.met + r.sup + r.not, w = (n: number) => (here.length ? (n / here.length) * 100 : 0) + '%';
              return <div key={r.code} className={'xd-dr' + (std.cards.some(s => s.code === r.code) ? ' now' : '')} title={`${DEPR[r.code].level} · ${DEPR[r.code].text} · ${r.met} met · ${r.sup} with support · ${r.not} not yet`}>
                <Flash on={pulse.goals.includes(r.code)} id={pulse.id} delay={STEP.trend} />
                <span className="c">{r.code}</span>
                <span className="b"><i className="met" style={{ width: w(r.met) }} /><i className="sup" style={{ width: w(r.sup) }} /><i className="not" style={{ width: w(r.not) }} /></span>
                <span className="n">{ev ? `${r.met}/${ev}` : '–'}</span></div>; })}
          </div>
        </section>
      </div> : null}
    </div>);
}

/** A standard's code; hover or focus it to read the standard (its plain name, the DEPR wording and the program). */
function StdTip({ code }: { code: string }) {
  const d = DEPR[code], tip = d ? `${stdName(code)}: ${d.text} · DEPR ${d.program}${d.kind === 'Observation' ? ' (an observation)' : ''}` : code;
  return <span className="std-tip" tabIndex={0} data-tip={tip} aria-label={`${code}. ${tip}`}>{code}</span>;
}

const ROLE: Record<StdCard['role'], string> = { part: 'Taught and assessed now', check: 'Assessed now', screen: 'Assessed 1:1, alongside' };
function StdCardView({ s, here, flash }: { s: StdCard; here: number; flash: ReactNode }) {
  const n = s.evidence ?? 0;
  return (
    <div className={'xd-sc ' + (s.role === 'check' ? 'chk' : s.role)}>   {/* not 'check': the app's .check is a checkbox row (display: flex, row) */}{flash}
      <span className="xd-sc-k">DEPR {s.program} · {s.level}</span>
      <b className="xd-code">{s.code}</b>
      <p>{s.text}</p>
      <span className="xd-role">{ROLE[s.role]} · {s.how}</span>
      <span className="xd-sc-ev"><i style={{ width: `${here ? Math.min(100, (n / here) * 100) : 0}%` }} />{n ? <>{n} of {here} children with evidence</> : 'No evidence yet'}</span>
    </div>);
}

function Metric({ v, of, label, flash }: { v: number; of?: number; label: string; flash: ReactNode }) {
  return <div className="xd-m">{flash}<b><Num v={v} />{of !== undefined ? <small>/{of}</small> : null}</b><span>{label}</span></div>;
}

const CP_WORD: Record<Checkpoint['state'], string> = { upcoming: 'Upcoming', active: 'Recording now', partial: 'Partly recorded', done: 'Complete' };
function Node({ cp, now, pulse, sub }: { cp: Checkpoint; now?: boolean; pulse: Pulse; sub?: boolean }) {
  const pct = cp.of ? Math.round((cp.n / cp.of) * 100) : 0;
  return (
    <div className={'xd-n ' + cp.state + (now ? ' now' : '') + (sub ? ' sub' : '')} title={`${cp.label}: ${CP_WORD[cp.state]}${cp.note ? ' · ' + cp.note : ''}`}>
      <Flash on={pulse.cps.includes(cp.id)} id={pulse.id} delay={STEP.check} />
      <span className="ring" style={{ ['--p' as string]: `${pct}%` } as CSSProperties}><span>{cp.part && !sub ? cp.part : cp.state === 'done' ? '✓' : ''}</span></span>
      <span className="lbl"><b>{cp.label}</b><em>{cp.of ? `${cp.n}/${cp.of}` : '–'}{cp.note && !cp.part ? ` · ${cp.note}` : sub && cp.note ? ` · ${cp.note}` : ''}</em></span>
    </div>);
}
function Timeline({ cps, cur, pulse, byPart, stds, here }: { cps: Checkpoint[]; cur: number; pulse: Pulse; byPart: boolean; stds: Record<string, PartStd[]>; here: number }) {
  const screen = cps.find(x => x.id === 'screen')!, recheck = cps.find(x => x.id === 'recheck')!;
  if (!byPart) {   // By part off: only the assessments that are recorded, in lesson order
    const when: Record<string, string> = { screen: 'parts 1–4, 1:1', stop: 'part 4, the game', b8: 'part 8, each child', recheck: 'at the end' };
    const seq = ['screen', 'stop', 'b8', 'recheck'].map(id => cps.find(x => x.id === id)!).filter(Boolean);
    const live = (id: string) => (id === 'screen' ? cur >= 1 && cur <= 4 : id === 'stop' ? cur === 4 : id === 'b8' ? cur === 8 : cur > 8);
    return (
      <div className="xd-tl xd-tl4" aria-label="Assessment checkpoints">
        <i className="xd-tl-line" aria-hidden="true" />
        {seq.map(cp => <div key={cp.id} className="xd-tl-col"><Node cp={{ ...cp, part: undefined, note: when[cp.id] }} now={live(cp.id)} pulse={pulse} /></div>)}
      </div>);
  }
  // Dec 12: each part's ring, then the standards it assesses as small circles (children here with evidence); the
  // initial screen on the left with its standards; the recheck below Closing, the last thing in the lesson.
  const parts = cps.filter(x => x.part && x.id !== 'stop' && x.id !== 'b8');
  const NONE: Record<string, string> = { intro: 'No skill standard', today: 'No skill standard', close: 'Exit ticket' };
  // Dec 12: the initial screen sits under the parts it runs alongside (1–4), bracketed, as the recheck sits under Closing
  const nScr = parts.filter(p => SCREEN_PARTS.includes(p.id)).length;
  const col = (p: Checkpoint) => <div key={p.id} className={'xd-tl-col' + (p.part === cur ? ' now' : '')}>
    <Node cp={p} now={p.part === cur} pulse={pulse} />
    {stds[p.id]?.length ? <Stds list={stds[p.id]} of={here} /> : NONE[p.id] ? <span className="xd-sd-none" title={p.id === 'close' ? 'The exit ticket is scored on the day’s main standard (the unit map)' : 'This part builds routine; it assesses no skill standard'}>{NONE[p.id]}</span> : null}
    {p.id === 'close' ? <div className="xd-re"><i className="xd-re-link" aria-hidden="true" />
      <Node cp={{ ...recheck, note: undefined }} now={cur >= parts.length} pulse={pulse} sub /><Stds list={stds.recheck} of={recheck.of} /></div> : null}
  </div>;
  return (
    <div className="xd-tl xd-tl2" aria-label="Assessment timeline">
      <div className="xd-tl-parts" style={{ ['--np' as string]: parts.length } as CSSProperties}>
        <i className="xd-tl-line" aria-hidden="true" />
        <div className="xd-tl-grp" style={{ gridColumn: `1 / ${nScr + 1}`, ['--ng' as string]: nScr } as CSSProperties}>
          {parts.slice(0, nScr).map(col)}
          <div className={'xd-scr' + (cur >= 1 && cur <= nScr ? ' now' : '')}>
            <i className="xd-scr-brk" aria-hidden="true" />
            <div className="xd-scr-body">
              <Node cp={{ ...screen, note: `1:1, alongside parts 1–${nScr}` }} now={cur >= 1 && cur <= nScr} pulse={pulse} sub />
              <Stds list={stds.screen} of={screen.of} />
            </div>
          </div>
        </div>
        {parts.slice(nScr).map(col)}
      </div>
    </div>);
}

/** The standards one assessment touches: a small ring per code (children here with evidence), the code and its plain
 * name; hover or focus for the standard itself. */
function Stds({ list, of }: { list: PartStd[]; of: number }) {
  return <ul className="xd-sds">{list.map(x => { const d = DEPR[x.code], pct = of ? Math.round((x.n / of) * 100) : 0;
    const tip = d ? `${stdName(x.code)}: ${d.text} · DEPR ${d.program}${d.kind === 'Observation' ? ' (an observation)' : ''} · ${x.n} of ${of} children with evidence` : x.code;
    return <li key={x.code} className={'xd-sd' + (x.n ? '' : ' none') + (of && x.n >= of ? ' all' : '')} tabIndex={0} data-tip={tip} aria-label={`${x.code}. ${tip}`}>
      <span className="ring" style={{ ['--p' as string]: `${pct}%` } as CSSProperties} aria-hidden="true" />
      <span className="t"><b>{x.code}</b><em>{stdName(x.code)}</em></span><span className="c">{x.n}/{of}</span></li>; })}</ul>;
}

/** One line on what the class is doing in this part, from the board state. */
function nowLine(id: string | undefined, bs: Partial<BoardState>, c: ReturnType<typeof C>, here: number, total: number): string {
  const b = bs as Record<string, unknown>;
  switch (id) {
    case undefined: return 'The lesson starts when the teacher opens the board.';
    case 'intro': return `Greeting and attendance: ${b.here ?? here} of ${b.total ?? total} here.`;
    case 'today': return 'The class reads the plan for today, picture by picture.';
    case 'ready': { const bb = c.brainBreaks?.find((x: { id: string }) => x.id === b.bb); return bb ? `Brain Break: ${bb.en}.` : 'Brain Break: getting bodies ready to learn.'; }
    case 'move': { const p = typeof b.place === 'number' ? c.places?.[b.place as number] : null; return `Movement game: go to a community place, do its action, freeze on STOP${p ? ` · now: ${p.en}` : ''}.`; }
    case 'pep': { if ((b as { pepPart?: string }).pepPart === 'letters') { const l = c.letters?.[(b.letter as number) ?? 0]; return l ? `Learn with Pep, letters and sounds: ${l.L} for ${l.word}.` : 'Learn with Pep, letters and sounds.'; }
      const w = c.words?.[(b.word as number) ?? 0]; return w ? `Learn with Pep, Power Words: ${w.en.toUpperCase()} / ${w.es.toUpperCase()}.` : 'Learn with Pep, Power Words.'; }
    case 'sent': return 'Make Sentences: the class fills the sentence frame, then each focus child makes their own.';
    case 'close': return 'Closing: the exit ticket, the feelings check-out and the angel moment.';
    case 'read': return `Shared reading of the story${b.level ? `, reader Level ${b.level}` : ''}.`;
    case 'comp': return 'Story retell: First · Next · Last, then each child on their own.';
    default: return '';
  }
}

