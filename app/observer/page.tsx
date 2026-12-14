'use client';
/* Live view for a visitor (the Secretary on Dec 1), on their own computer. View only, as a split screen:
 *  ┌ Lead iPad: the teacher's Lesson screen, live ┬ Classroom board, live ┐
 *  └ Assessments: each child + every tap          ┴ Standards alignment: DEPR kindergarten    ┘
 * Each pane leads with one figure. Any pane can be expanded to fill the view (its button, or keys 1–4; Esc returns),
 * and Present hides the app around it and goes full screen.
 * The two top panes are real pages in view-only mirror mode (/lesson/?embed=1, board.html?mirror=1): they draw
 * exactly what the lead iPad and the TV show, and can't write data or send board commands.
 * Synced mode: the same Supabase data and board channel as the iPads, read with an observer account (RLS: read only).
 * Local mode: works in another tab on the same device, for rehearsal.
 */
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Shell from '@/components/Shell';
import { BASE, C, demoRoom, isDemo, isScreened, result, St, students, summary, useRuntime, withRoom, type BoardState, type Student, TOT } from '@/lib/runtime';
import { BIG5, BOX_OBS, DOMAIN, INDICATOR, STATUS_LABEL, domainOf, todayEvidence } from '@/lib/big5';
import { DEPR, DEPR_CODES, PART_DEPR } from '@/lib/standards';
import { goalEvidence, type ExecStudent } from '@/lib/exec';
import { boardEvents, boxIndicator, coverage, dataEvents, type Device, type FeedBoard, type FeedEvent, type FeedStudent } from '@/lib/feed';
import { dataPoints } from '@/lib/plan';
import { useTomorrow } from '@/lib/useTomorrow';
import { flagOn } from '@/lib/flags';
import { useMidLessonBoard } from '@/lib/demoBoard';
import { Avatar, LevelPill, fmtTime } from '@/components/ui';
import ExecDashboard, { Scaled } from '@/components/ExecDashboard';

// one feed per room: the demo room, or the team-site room (school/site), on that date
const FEED_KEY = (d: string) => `dreams-observer:feed:v1:${d}${isDemo() ? ':' + demoRoom() : window.WEHELP_CONFIG.classRoom ? ':' + window.WEHELP_CONFIG.classRoom.site : ''}`;
const MAX_FEED = 250;
const loadFeed = (d: string): FeedEvent[] => { try { const x = JSON.parse(localStorage.getItem(FEED_KEY(d)) || '[]'); return Array.isArray(x) ? x : []; } catch { return []; } };
const saveFeed = (d: string, f: FeedEvent[]) => { try { localStorage.setItem(FEED_KEY(d), JSON.stringify(f.slice(0, MAX_FEED))); } catch { /* storage full or blocked */ } };
const DEVICE_LABEL: Record<Device, string> = { lead: 'Lead iPad', assess: 'Assess iPad', board: 'Board' };
/** In the live demo everyone records from a phone, so the feed says so. */
const deviceLabel = (d: Device) => (isDemo() && d !== 'board' ? 'Phone' : DEVICE_LABEL[d]);
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
type Pane = 'lead' | 'board' | 'assess' | 'align';
const PANES: Pane[] = ['lead', 'board', 'assess', 'align'];

export default function Page() {
  const rt = useRuntime();
  // live demo: this tab is the Secretary's view-only screen (this tab only, so a phone remote in another tab keeps its own name)
  if (rt.ready && isDemo()) { try { sessionStorage.setItem('dreams-demo:view', 'observer'); } catch { /* storage blocked */ } }
  return <Shell tab="observer">{rt.ready ? <Live /> : null}</Shell>;
}

/** Who uses which iPad: from the team list (synced), or this device's own sign-in (local). */
function useDevices() {
  const [roles, setRoles] = useState<Record<string, string>>({});
  useEffect(() => {
    const st = St();
    if (st.mode !== 'synced' || !st.client) { const m = st.me(); if (m) setRoles({ [m.name]: m.role }); return; }
    st.client.from('members').select('name, role').then(r => {
      if (r.data) setRoles(Object.fromEntries((r.data as { name: string; role: string }[]).map(m => [m.name, m.role])));
    });
  }, []);
  return (who: string): Device => (roles[who] === 'lead' ? 'lead' : 'assess');
}

const ExpandIcon = ({ open }: { open: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {open ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}</svg>);

/** One pane of the split screen: its number and name, one line on what it shows, then its lead figure. */
function PaneBox({ id, n, label, about, figure, unit, sub, max, onMax, children }: { id: Pane; n: number; label: string; about: string; figure: ReactNode; unit?: ReactNode;
  sub?: ReactNode; max: Pane | null; onMax: (p: Pane | null) => void; children: ReactNode }) {
  const isMax = max === id;
  return (
    <section className={'q q-' + id + (isMax ? ' max' : '') + (max && !isMax ? ' hid' : '')} aria-label={label}>
      <header className="qh">
        <i className="qn" aria-hidden="true">{n}</i>
        <div className="qt"><h2>{label}</h2><p>{about}</p></div>
        <button type="button" className="qx" onClick={() => onMax(isMax ? null : id)} aria-pressed={isMax}
          title={isMax ? 'Back to all four (Esc)' : `Expand (${n})`}><ExpandIcon open={isMax} /><span>{isMax ? 'All four' : 'Expand'}</span></button>
      </header>
      <div className="qfigrow"><span className="qfig"><b>{figure}</b>{unit ? <em>{unit}</em> : null}</span>{sub ? <span className="qsub">{sub}</span> : null}</div>
      {children}
    </section>);
}

function Live() {
  const rt = useRuntime(), c = C(), d = St().get(), list = students(), date = d.session.date;
  useMidLessonBoard();
  const deviceOf = useDevices();
  const [feed, setFeed] = useState<FeedEvent[]>([]), [open, setOpen] = useState<string | null>(null), [, tick] = useState(0);
  const [max, setMax] = useState<Pane | null>(null), [present, setPresent] = useState(false), [view, setView] = useState<'exec' | 'detail'>('exec');
  const prevData = useRef<FeedStudent[] | null>(null), prevBoard = useRef<FeedBoard | null>(null), lastAt = useRef<string | null>(null);
  useEffect(() => { setFeed(loadFeed(date)); }, [date]);
  useEffect(() => { const t = setInterval(() => tick(x => x + 1), 15000); return () => clearInterval(t); }, []);

  // Present: hide the app around the live view and go full screen; leaving full screen (Esc) ends it
  const togglePresent = useCallback(() => {
    const on = !document.documentElement.classList.contains('presenting');
    document.documentElement.classList.toggle('presenting', on); setPresent(on);
    try { if (on && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen?.(); } catch { /* not allowed here */ }
  }, []);
  useEffect(() => {
    const onFs = () => { if (!document.fullscreenElement && document.documentElement.classList.contains('presenting')) { document.documentElement.classList.remove('presenting'); setPresent(false); } };
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return;
      if (view === 'detail' && e.key >= '1' && e.key <= '4') { const p = PANES[+e.key - 1]; setMax(m => (m === p ? null : p)); }
      else if (e.key === 'Escape' || e.key === '0') setMax(null);
      else if (e.key.toLowerCase() === 'p') togglePresent();
      else if (e.key.toLowerCase() === 'd' && flagOn('records')) { setMax(null); setView(v => (v === 'exec' ? 'detail' : 'exec')); }   // D: overview ⇄ every record (flag 'records', Dec 12)
    };
    document.addEventListener('fullscreenchange', onFs); window.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('fullscreenchange', onFs); window.removeEventListener('keydown', onKey); document.documentElement.classList.remove('presenting'); };
  }, [togglePresent, view]);

  // every change in the data or on the board → events at the top of the feed
  useEffect(() => {
    const now = new Date().toISOString(), cur = clone(list) as FeedStudent[], bs = rt.board ? clone(rt.board) as FeedBoard : null;
    const evs: FeedEvent[] = [];
    if (prevData.current) evs.push(...dataEvents(prevData.current, cur, c, now, deviceOf));
    else if (!loadFeed(date).length) {
      const n = list.reduce((a, s) => a + dataPoints(s as FeedStudent), 0);
      evs.push({ id: 'open-' + now, at: now, device: 'board', who: 'Live view', what: `Live view opened · ${n} things already recorded today`, align: 'Everything new appears here as it is recorded', dom: null });
    }
    if (prevBoard.current && bs) evs.push(...boardEvents(prevBoard.current, bs, c, now));
    prevData.current = cur; if (bs) prevBoard.current = bs;
    if (evs.length) { lastAt.current = now; setFeed(f => { const nf = [...evs.reverse(), ...f].slice(0, MAX_FEED); saveFeed(date, nf); return nf; }); }
  }, [rt.v]); // eslint-disable-line react-hooks/exhaustive-deps

  const bs: Partial<BoardState> = rt.board || {}, curN = bs.cur || 0, box = curN ? c.boxes[curN - 1] : null;
  const ind = boxIndicator(box?.id), obsQ = box ? BOX_OBS[box.id] : null, goalsNow = box ? PART_DEPR[box.id] || [] : [];
  const here = list.filter(s => s.present !== false), recNow = box ? here.filter(s => s.obs?.[box.id]).length : 0;
  const cov = coverage(list as FeedStudent[]), sm = summary();
  const plan = useTomorrow()!;
  const points = list.reduce((a, s) => a + dataPoints(s as FeedStudent), 0);
  const color = (id?: string) => (id ? `var(--${c.boxes.find((b: { id: string }) => b.id === id)?.color})` : 'var(--navy)');
  const st = St().status(), synced = st.mode === 'synced', dataLive = !synced || (!!st.online && !st.error);
  const taps = feed.filter(e => e.device !== 'board');
  const depr = goalEvidence(list as unknown as ExecStudent[]), goalsHit = DEPR_CODES.filter(k => depr[k]).length, goalsAll = DEPR_CODES.length;
  const marked = list.filter(s => s.present !== undefined).length;

  if (view === 'exec') return <ExecDashboard feed={feed} lastAt={lastAt.current} present={present}
    dataLive={dataLive} synced={synced} onDetail={() => setView('detail')} />;

  return (
    <div className={'liveview' + (present ? ' presenting' : '')}>
      <div className="livebar">
        <div className="lt"><b>We Help! · ¡Ayudamos!</b>
          <span>Live from {d.session.site} · {new Date(date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span></div>
        <div className="lchips">
          <span className={'dotlive' + (dataLive ? ' on' : '')}>{synced ? (dataLive ? 'iPads live' : 'Reconnecting…') : 'This device only'}</span>
          <span className={'dotlive' + (rt.connected ? ' on' : '')}>{rt.connected ? 'Board live' : 'Board not open'}</span>
          <span className="lsince">{lastAt.current ? `Last change ${fmtTime(lastAt.current)}` : 'Waiting for a change'}</span>
          <button type="button" className="btn white sm" onClick={() => setView('exec')} title="Back to the overview (D)">Overview</button>
          <button type="button" className="btn white sm" onClick={togglePresent} title="Full screen (P)">{present ? 'Exit full screen' : 'Present full screen'}</button></div>
      </div>

      <ol className="story" aria-label="How to read this screen">
        <li className="s-lead"><i>1</i><span><b>The teacher</b> runs the lesson from an iPad</span></li>
        <li className="s-board"><i>2</i><span><b>The board</b> shows each part to the class</span></li>
        <li className="s-assess"><i>3</i><span><b>Assistants</b> record what each child does</span></li>
        <li className="s-align"><i>4</i><span><b>Every record</b> counts toward a DEPR standard and tomorrow’s plan</span></li>
      </ol>

      <div className={'quad' + (max ? ' has-max' : '')}>
        <PaneBox id="lead" n={1} label="The teacher’s iPad" about="The lesson lead’s screen, live. Each tap here moves the classroom board." max={max} onMax={setMax}
          figure={box ? <span className="partfig" style={{ ['--bc' as string]: color(box.id) }}><i>{box.n}</i>{box.title}</span> : 'Not started'}
          unit={box ? `part ${box.n} of ${c.boxes.length} of the lesson` : 'the lesson begins when the teacher opens the board'}>
          <Scaled src={withRoom(`${BASE}/lesson/?embed=1`)} w={1180} title="Lead iPad: the Lesson screen, view only" />
        </PaneBox>

        <PaneBox id="board" n={2} label="The classroom board" about="Exactly what the children see on the classroom TV, in English and Spanish." max={max} onMax={setMax}
          figure={marked ? here.length : 'No attendance yet'} unit={marked ? `of ${list.length} children here today` : 'taken at the start of the lesson'}>
          <div className="mirror board"><iframe src={withRoom(`${BASE}/board/board.html?mirror=1&date=${date}`)} title="Classroom board, view only" tabIndex={-1} />
            {rt.connected ? null : <div className="offcover"><b>The board isn’t on yet</b><span>It appears here as soon as the teacher opens it on the classroom TV.</span></div>}</div>
        </PaneBox>

        <PaneBox id="assess" n={3} label="What we learn about each child" about="Assistants record each child on their own iPads while the lesson runs: no separate test." max={max} onMax={setMax}
          figure={obsQ ? <>{recNow}<small>/{here.length}</small></> : points} unit={obsQ ? 'children recorded on this part' : 'things recorded today'}
          sub={obsQ ? <>They answer: “{obsQ.question}”</> : undefined}>
          <div className="qb">
            <div className="minis">
              {obsQ ? <span><b>{points}</b> things recorded today</span> : null}
              <span><b>{sm.screened}/{here.filter(isScreened).length}</b> initial screens</span>
              <span><b>{sm.stop_percent === null ? '–' : sm.stop_percent + '%'}</b> stopped on the STOP signal</span>
            </div>
            <div className="assess">
              <div className="kidlist" aria-label="Each child">{list.map(s => <KidRow key={s.id} s={s} boxes={c.boxes} open={open === s.id} onOpen={() => setOpen(open === s.id ? null : s.id)} />)}</div>
              <div className="feed" aria-live="polite" aria-label="Every tap, newest first">
                {taps.length ? taps.map(e => <div key={e.id} className={'fe dev-' + e.device}>
                  <span className="ft">{fmtTime(e.at)}</span>
                  <div><b>{e.child ? <span className="fc">{e.child}</span> : null}{e.what}</b>
                    <span className="fa"><i className="sw" style={{ background: e.dom === 'reg' ? 'var(--plum)' : e.dom ? DOMAIN[e.dom].color : 'var(--line)' }} />{e.align}</span>
                    <span className="fd">{e.who === 'Live view' ? 'Live view' : `${deviceLabel(e.device)} · ${e.who}`}</span></div></div>)
                  : <p className="small muted">Each tap on an Assess iPad appears here.</p>}
              </div>
            </div>
          </div>
        </PaneBox>

        <PaneBox id="align" n={4} label="The standard it meets" about="Each part gives evidence for Puerto Rico Department of Education (DEPR) kindergarten standards. SEL and executive function are observed separately." max={max} onMax={setMax}
          figure={box ? (goalsNow.length ? goalsNow.join(' · ') : 'No skill standard') : 'No part on yet'} unit={box ? (goalsNow.length ? DEPR[goalsNow[0]].level + ' · DEPR ' + DEPR[goalsNow[0]].program : 'routine and self-regulation') : 'the standard for each part shows here'}
          sub={box && goalsNow.length ? DEPR[goalsNow[0]].text : undefined}>
          <div className="qb align">
            {box ? <p className="teach"><span className="partfig sm" style={{ ['--bc' as string]: color(box.id) }}><i>{box.n}</i>{box.title}</span>
              teaches {ind ? <>“{INDICATOR[ind].text}”, Big 5 {domainOf(ind).name}.</> : <>self-regulation, outside the Big 5.</>}</p> : null}
            <div className="alstat">
              <div><b>{goalsHit}<small>/{goalsAll}</small></b><span>DEPR standards with evidence today</span></div>
              <div><b>{plan.stats.changes}</b><span>changes in tomorrow’s plan</span></div>
              <div><b>{plan.stats.children}<small>/{plan.stats.total}</small></b><span>children with a plan of their own</span></div>
            </div>
            <div className="covgrid" aria-label="Big 5 evidence so far">
              {cov.doms.map(dm => <div key={dm.id} className={'cov' + (ind && domainOf(ind).id === dm.id ? ' now' : '')} title={DOMAIN[dm.id].name}>
                <span><span className="sw" style={{ background: dm.color }} />{dm.name}</span>
                <div className="meter"><i style={{ width: `${dm.of ? (dm.kids / dm.of) * 100 : 0}%`, background: dm.color }} /></div><em>{dm.kids}/{dm.of}</em></div>)}
              <div className={'cov' + (box && !ind ? ' now' : '')}><span><span className="sw" style={{ background: 'var(--plum)' }} />Self-regulation · executive function check</span>
                <div className="meter"><i style={{ width: `${sm.stop_percent ?? 0}%`, background: 'var(--plum)' }} /></div><em>{sm.stop_percent === null ? '–' : sm.stop_percent + '%'}</em></div>
            </div>
            <div className="gchips" aria-label="DEPR standards">{DEPR_CODES.map(k => DEPR[k]).map(g => { const n = depr[g.code] || 0;
              return <span key={g.code} className={'gchip' + (n ? ' on' : '') + (goalsNow.includes(g.code) ? ' now' : '')} title={g.text}>{g.code}{n ? <em>{n}</em> : null}</span>; })}</div>
            <p className="tiny muted">Bars: children with Big 5 evidence today. Without this data, every child would get the same lesson tomorrow. <Link href="/tomorrow/">See tomorrow’s plan</Link></p>
          </div>
        </PaneBox>
      </div>
    </div>);
}

function KidRow({ s, boxes, open, onOpen }: { s: Student; boxes: { id: string; n: number; title: string }[]; open: boolean; onOpen: () => void }) {
  const r = result(s), ev = todayEvidence(s), st = (s.stop || []).filter(Boolean), done = 5 - r.missing.length;
  const doms = BIG5.map(dm => ({ dm, on: dm.ind.some(i => ev[i.id] && ev[i.id].status !== 'nop') }));
  return (
    <div className={'krow' + (s.present === false ? ' away' : '') + (open ? ' open' : '')}>
      <button type="button" className="krh" onClick={onOpen} aria-expanded={open}>
        <Avatar name={s.name} /><b>{s.name}</b>
        <div className="dots" aria-label="Lesson parts">{boxes.map(b => <i key={b.id} className={s.obs?.[b.id] || ''} title={`${b.n} ${b.title}: ${s.obs?.[b.id] || 'not recorded'}`} />)}</div>
        <span className="qcmini">{s.present === false ? 'not here' : r.complete ? <>{r.start_total}/{TOT()} <LevelPill L={r.start_level} pre="L" /></> : done ? `screen ${done}/5` : ''}{st.length ? ` · stopped ${st.filter(v => v === 'Y').length}/${st.length}` : ''}</span>
        <span className="okdoms" aria-label="Big 5 domains with evidence">{doms.map(({ dm, on }) => <i key={dm.id} title={dm.name + (on ? ': evidence today' : ': none yet')} style={on ? { background: dm.color, borderColor: dm.color } : undefined} />)}</span>
      </button>
      {open ? <ul className="okev">{Object.values(ev).length ? Object.values(ev).map(e => <li key={e.ind}>
        <b>{STATUS_LABEL[e.status]}</b> · {INDICATOR[e.ind].text}<span>{e.source} · {domainOf(e.ind).name}</span></li>)
        : <li className="muted">Nothing recorded yet.</li>}</ul> : null}
    </div>);
}
