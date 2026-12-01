'use client';
/* Executive Live view (the Secretary's screen, Dec 1): the feedback loop of the platform on one 1920 × 1080 screen.
 *   lesson progress → the standards this part teaches and assesses → evidence recorded live → teaching now ·
 *   tomorrow's plan · progress over time.
 * Everything comes from the shared data and the board state (lib/exec.ts, lib/plan.ts, lib/big5.ts, lib/standards.ts);
 * nothing is staged. When an adult records something, the screen walks the eye through what it touched, in order:
 * the counters and the checkpoint, then the standard, then tomorrow's plan, then the trend (only the ones it changed).
 * Children are shown by student code unless the presenter switches names on (N).
 */
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { BASE, C, comp, isDemo, St, students, summary, useRuntime, withRoom, type BoardState } from '@/lib/runtime';
import { MONTHS } from '@/lib/big5';
import { anonymize, assessed, checkpoints, precheck, classTrend, evidenceRecords, goalEvidence, standardsNow, type Checkpoint, type ExecStudent, type StdCard } from '@/lib/exec';
import { DEPR, DEPR_CODES } from '@/lib/standards';
import { useSettings } from '@/lib/settings';
import type { FeedEvent } from '@/lib/feed';
import { useTomorrow } from '@/lib/useTomorrow';
import B5Chart from '@/components/B5Chart';
import LessonProgress from '@/components/LessonProgress';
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

export default function ExecDashboard({ feed, lastAt, present, onPresent, onDetail, dataLive, synced }: {
  feed: FeedEvent[]; lastAt: string | null; present: boolean; onPresent: () => void; onDetail: () => void; dataLive: boolean; synced: boolean;
}) {
  const rt = useRuntime(), c = C(), d = St().get(), list = students() as unknown as ExecStudent[], sm = summary();
  const bs: Partial<BoardState> = rt.board || {}, N = c.boxes.length, cur = bs.cur || 0, box = cur >= 1 && cur <= N ? c.boxes[cur - 1] : null;
  const [names, setNames] = useState(false), [big, setBig] = useState(false), [feedSrc, setFeedSrc] = useState<'lead' | 'board'>('lead');
  const here = list.filter(s => s.present !== false);
  const who = (t: string) => (names ? t : anonymize(t, list));
  const childLabel = (name?: string) => { if (!name) return ''; const s = list.find(x => x.name === name); return names || !s ? name : `Student #${s.no}`; };

  // ---- what the screen shows (all derived) ----
  const records = list.reduce((a, s) => a + evidenceRecords(s), 0);
  const assessedN = here.filter(assessed).length;
  const byPart = useSettings().byPart;   // By part off (Setup, this computer): no lesson-part counts here either
  const goals = goalEvidence(list, { parts: byPart });
  const goalsHit = DEPR_CODES.filter(k => goals[k]).length;
  const cps = checkpoints({ students: list, results: sm.students, compDone: list.map(s => comp(s as never).complete), boxes: c.boxes, cur,
    stopsCalled: d.activity?.stops?.length || 0, stopWatched: 0 });   // every child here is marked (Nov 30)
  const screening = cps[0].state === 'active' || cps[0].state === 'partial';
  const std = standardsNow(box?.id ?? null, { screening: screening && cps[0].n < cps[0].of, goals, parts: byPart });
  // parts 1–4: the initial screen (the precheck) runs 1:1 alongside, shown as its own block beside the part's goal
  const showPre = cur >= 1 && cur <= 4, pre = precheck({ students: list as never, results: sm.students });
  const screenCodes = std.cards.filter(x => x.role === 'screen').map(x => x.code);
  const stdCards = showPre ? std.cards.filter(x => x.role !== 'screen') : std.cards;
  const trend = useMemo(() => classTrend(list), [rt.v]); // eslint-disable-line react-hooks/exhaustive-deps
  const plan = useTomorrow()!;   // tomorrow's plan, built from today's records by DEPR standard (lib/tomorrow.ts)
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
      if (k === 'n') setNames(x => !x); else if (k === 't') setBig(x => !x); else if (e.key === 'Escape') setBig(false);
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, []);

  const latest = feed.find(e => e.device !== 'board' && e.who !== 'Live view') || null;
  const shownChanges = [...changes].sort((a, b) => (seen.current.get(b.key) || 0) - (seen.current.get(a.key) || 0)).slice(0, 3);
  const unit = c.unit || {}, date = new Date(d.session.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const color = (id?: string) => (id ? `var(--${c.boxes.find((b: { id: string }) => b.id === id)?.color})` : 'var(--navy)');

  return (
    <div className={'xd' + (present ? ' presenting' : '') + (big ? ' has-big' : '')}>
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
          <span className="xd-ctl">
            <button type="button" onClick={() => setNames(x => !x)} aria-pressed={names} title="Show names or student codes (N)">{names ? 'Names' : 'Codes'}</button>
            <button type="button" onClick={onDetail} title="Every child and every tap (D)">Detail</button>
            <button type="button" onClick={onPresent} title="Full screen (P)">{present ? 'Exit' : 'Present'}</button></span>
        </div>
      </header>

      {/* 2 · lesson progress */}
      <div className="xd-prog">{cur ? <LessonProgress cur={cur} all /> : <p className="xd-empty">The lesson hasn’t started: the progress bar fills in as the teacher moves the board.</p>}</div>

      {/* 3 · standards in this part */}
      <section className={'xd-std' + (showPre ? ' with-pre' : '')} aria-label="Standards in this part">
        <div className="xd-std-h">
          <h2>Standards in this part</h2>
          <p>Puerto Rico Department of Education (DEPR): Grade 8 expectations and the instructional-level (K) targets of the Dec 1 pilot. Each card counts the children with a record for it today.</p>
        </div>
        <div className="xd-std-cards">
          {stdCards.length ? stdCards.slice(0, showPre ? 2 : 4).map(s => <StdCardView key={s.code + s.role} s={s} here={here.length}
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
              <small>{pre.avg !== null ? `average ${pre.avg}/9` : 'levels appear as screens are saved'}</small></div>
          </div>
          <div className={'xd-pre-now' + (pre.now ? ' on' : '')}>
            {pre.now ? <><i className="xd-pre-dot" aria-hidden="true" /><span><b>Now: {names ? pre.now.name : `Student #${pre.now.no}`}</b>
              {` · ${pre.now.items} of ${pre.now.of} items done`}{pre.now.partial ? ` · ${pre.now.partial}/9 so far` : ''}</span>
              <em>{pre.now.by ? `${pre.now.by} · ` : ''}since {fmtTime(pre.now.since)}</em></>
              : <span>{pre.done >= pre.of && pre.of ? 'Every child here is prechecked' : 'Between children: the next one starts when the screener opens them'}</span>}
          </div>
          {screenCodes.length ? <span className="xd-pre-goals">Gives evidence for {screenCodes.join(' · ')}</span> : null}
        </div> : null}
      </section>

      {/* 4 · live evidence */}
      <section className="xd-ev" aria-label="Live evidence collection">
        <div className="xd-ev-main">
          <div className="xd-ev-h"><h2>Evidence collected during instruction</h2><span>No separate test: each record is made while the lesson runs.</span></div>
          <div className="xd-metrics">
            <Metric v={assessedN} of={here.length} label="children with evidence today" flash={<Flash on={pulse.records} id={pulse.id} delay={STEP.count} />} />
            <Metric v={records} label="evidence records, each tied to a goal" flash={<Flash on={pulse.records} id={pulse.id} delay={STEP.count} />} />
            <Metric v={goalsHit} of={DEPR_CODES.length} label="DEPR standards with evidence today" flash={<Flash on={pulse.goals.length > 0} id={pulse.id} delay={STEP.std} />} />
          </div>
          <Timeline cps={cps} cur={cur} pulse={pulse} byPart={byPart} />
        </div>
        <aside className="xd-latest" aria-live="polite" aria-label="Latest record">
          <h3>Latest record</h3>
          {latest ? <div className="xd-l-body" key={latest.id}>
            <span className="xd-l-time">{fmtTime(latest.at)} · {latest.who}</span>
            {latest.child ? <b className="xd-l-kid">{childLabel(latest.child)}</b> : null}
            <p className="xd-l-what">{latest.what}</p>
            <span className="xd-l-goal">{latest.align}</span>
          </div> : <p className="xd-empty">Each record an adult makes on an iPad or phone appears here.</p>}
        </aside>
      </section>

      {/* 5 · teaching now · tomorrow · over time */}
      <div className="xd-three">
        <section className={'xd-p xd-now' + (big ? ' big' : '')} aria-label="Teaching now">
          <header className="xd-p-h"><h2>Teaching now</h2>
            {box ? <span className="xd-chip" style={{ ['--bc' as string]: color(box.id) } as CSSProperties}><i>{box.n}</i>{box.title}</span> : null}
            <span className="xd-seg" role="group" aria-label="Which screen">
              <button type="button" aria-pressed={feedSrc === 'lead'} onClick={() => setFeedSrc('lead')}>Teacher</button>
              <button type="button" aria-pressed={feedSrc === 'board'} onClick={() => setFeedSrc('board')}>Class board</button></span>
            <button type="button" className="xd-x" onClick={() => setBig(x => !x)} aria-pressed={big} title="Expand (T) · Esc to close">{big ? 'Close' : 'Expand'}</button>
          </header>
          <p className="xd-now-line">{nowLine(box?.id, bs, c, here.length, list.length)}</p>
          <div className="xd-feed">
            {feedSrc === 'lead' ? <Scaled src={withRoom(`${BASE}/lesson/?embed=1`)} w={1180} title="The teacher’s Lesson screen, view only" className="mirror xd-mirror" />
              : <div className="mirror board xd-mirror"><iframe src={withRoom(`${BASE}/board/board.html?mirror=1&date=${d.session.date}`)} title="Classroom board, view only" tabIndex={-1} /></div>}
            {feedSrc === 'board' && !rt.connected ? <div className="offcover"><b>The board isn’t on yet</b><span>It appears here when the teacher opens it.</span></div> : null}
          </div>
        </section>

        <section className="xd-p xd-plan" aria-label="Tomorrow’s plan">
          <header className="xd-p-h"><h2>Tomorrow’s plan</h2><span className="xd-p-sub">{plan.label}</span></header>
          <div className="xd-plan-fig"><b><Num v={plan.stats.changes} /></b><span>changes from today’s evidence<br /><em>{plan.stats.children} of {plan.stats.total} children get a support of their own</em></span></div>
          <span className={'xd-state' + (saved ? ' ok' : '')}>{saved ? `Teacher saved a version${saved.by ? ' (' + saved.by + ')' : ''} · ${fmtTime(saved.at)} · on this computer` : 'Draft, built automatically · the teacher reviews it before tomorrow'}</span>
          <ol className="xd-loop">
            {shownChanges.length ? shownChanges.map(x => <li key={x.key} className={pulse.plan.includes(x.key) ? 'new' : ''}>
              <Flash on={pulse.plan.includes(x.key)} id={pulse.id} delay={STEP.plan} />
              <span className="xd-saw"><i>Evidence</i>{x.l.because}</span>
              <span className="xd-do"><i>Response</i><b className="xd-part" style={{ ['--bc' as string]: color(x.b) } as CSSProperties}>{c.boxes.find((b: { id: string }) => b.id === x.b)?.n}</b>{who(x.l.text)}</span></li>)
              : <li className="xd-empty">No changes yet: each part stays as planned until the evidence shows a child needs something different.</li>}
          </ol>
          <Link className="xd-more" href={withRoom('/tomorrow/')}>The whole plan, with the reason for each line →</Link>
        </section>

        <section className="xd-p xd-trend" aria-label="Progress over time">
          <Flash on={pulse.trend} id={pulse.id} delay={STEP.trend} />
          <header className="xd-p-h"><h2>Progress over time</h2><span className="xd-p-sub">Big 5 checkpoints · DEPR standards</span></header>
          {trend.withHistory ? <>
            <div className="xd-trend-fig">{(() => { const o = trend.overall, last = o[3] ?? o[2], first = o.find(v => v !== null);
              return <><b>{last ?? '–'}</b><span>class average, Big 5 checkpoints (0–100)<br /><em>{first !== undefined && first !== null && last !== null ? `${MONTHS[o.indexOf(first)]} ${first} → Dec ${last} (provisional)` : ''}</em></span></>; })()}</div>
            <div className="xd-chart"><B5Chart data={trend.data} h={150} /></div>
            <p className="xd-note">Sep–Nov: checkpoint history of {trend.withHistory} children{isDemo() ? ' (fictional)' : ''}. Dec: November blended with today’s evidence, provisional until the December checkpoint. A score shows evidence, not mastery.</p>
          </> : <p className="xd-empty">No checkpoint history for this roster yet: today’s records start it.</p>}
          <div className="xd-goals" aria-label="DEPR standards: children with evidence today">
            {DEPR_CODES.map(k => <span key={k} className={'xd-g' + (goals[k] ? ' on' : '') + (std.cards.some(s => s.code === k) ? ' now' : '')} title={`${DEPR[k].level} · ${DEPR[k].text} · children with evidence today`}>
              <Flash on={pulse.goals.includes(k)} id={pulse.id} delay={STEP.trend} />{k}{goals[k] ? <em>· {goals[k]}</em> : null}</span>)}</div>
        </section>
      </div>
    </div>);
}

const ROLE: Record<StdCard['role'], string> = { part: 'Taught and assessed now', check: 'Assessed now', screen: 'Assessed 1:1, alongside' };
function StdCardView({ s, here, flash }: { s: StdCard; here: number; flash: ReactNode }) {
  const n = s.evidence ?? 0;
  return (
    <div className={'xd-sc ' + s.role}>{flash}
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
function Timeline({ cps, cur, pulse, byPart }: { cps: Checkpoint[]; cur: number; pulse: Pulse; byPart: boolean }) {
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
  const parts = cps.filter(x => x.part && x.id !== 'stop' && x.id !== 'b8');
  const subs = (p: number) => cps.filter(x => x.part === p && (x.id === 'stop' || x.id === 'b8'));
  return (
    <div className="xd-tl" aria-label="Assessment checkpoints">
      <div className="xd-tl-side"><Node cp={screen} pulse={pulse} /></div>
      <div className="xd-tl-parts">
        <i className="xd-tl-line" aria-hidden="true" />
        {parts.map(p => <div key={p.id} className="xd-tl-col"><Node cp={p} now={p.part === cur} pulse={pulse} />{subs(p.part!).map(s => <Node key={s.id} cp={s} sub pulse={pulse} />)}</div>)}
      </div>
      <div className="xd-tl-side"><Node cp={recheck} pulse={pulse} /></div>
    </div>);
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
    case 'wall': { const w = c.words?.[(b.word as number) ?? 0]; return w ? `Power Words: ${w.en.toUpperCase()} / ${w.es.toUpperCase()}.` : 'Power Words.'; }
    case 'pep': { const l = c.letters?.[(b.letter as number) ?? 0]; return l ? `Letters and sounds: ${l.L} for ${l.word}.` : 'Letters and sounds.'; }
    case 'read': return `Shared reading of the story${b.level ? `, reader Level ${b.level}` : ''}.`;
    case 'comp': return 'Story retell: First · Next · Last, then each child on their own.';
    default: return '';
  }
}

