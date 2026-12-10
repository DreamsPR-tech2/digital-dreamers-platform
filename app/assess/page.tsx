'use client';
/* Assess overview: where each assessment stands right now, then every child × every assessment.
 * Initial (the 13-point screen, 1:1 during parts 1–4) · Executive function (each STOP in the game) · Recheck (the bottom
 * three, the same screen at the end) · Comprehension check (box 8). By part is in Setup (on by default). */
import Link from 'next/link';
import type { ReactNode } from 'react';
import Shell from '@/components/Shell';
import AssessNav from '@/components/AssessNav';
import { C, comp, result, St, students, summary, useRuntime, type Student, TOT } from '@/lib/runtime';
import { precheck } from '@/lib/exec';
import { useSettings } from '@/lib/settings';
import { fmtTime, LevelPill } from '@/components/ui';

export default function Page() { const rt = useRuntime(); return <Shell tab="assess">{rt.ready ? <Overview /> : null}</Shell>; }

function Card({ title, href, n, of, unit, children, live }: { title: string; href: string; n: number; of: number; unit: string; children?: ReactNode; live?: boolean }) {
  const pct = of ? Math.round((n / of) * 100) : 0;
  return (
    <Link href={href} className={'card pad ovc' + (live ? ' live' : '') + (of && n >= of ? ' done' : '')}>
      <div className="spread"><h3>{title}</h3>{live ? <span className="pill blue">Now</span> : of && n >= of ? <span className="pill ok">Complete</span> : null}</div>
      <div className="ovfig"><b>{n}<small>/{of}</small></b><span>{unit}</span></div>
      <div className="meter" aria-hidden="true"><i style={{ width: pct + '%' }} /></div>
      <div className="ovbody small">{children}</div>
    </Link>);
}

function Overview() {
  const rt = useRuntime(), list = students(), sm = summary(), d = St().get(), set = useSettings(), boxes = C().boxes;
  const here = list.filter(s => s.present !== false), cur = rt.connected ? rt.board?.cur ?? 0 : 0;
  const pre = precheck({ students: list as never, results: sm.students as never });
  const stops = d.activity.stops.length, turn = d.stop.turn;
  const atStop = here.filter(s => (s.stop || [])[turn - 1]).length;
  const sel = list.filter((s, i) => sm.students[i].recheck_selected), reDone = sel.filter(s => result(s).re_complete).length;
  const cc = here.map(comp), ccDone = cc.filter(c => c.complete).length;
  const obs = here.reduce((a, s) => a + Object.keys(s.obs || {}).length, 0);
  return (
    <div className="stack">
      <AssessNav current="overview" />
      <div className="ovgrid">
        <Card title="Initial" href="/assess/primary/" n={pre.done} of={pre.of} unit="children screened (items 3–7)" live={!!pre.now || (cur >= 1 && cur <= 4)}>
          {pre.now ? <p><b>Now: {pre.now.name}</b> · {pre.now.items} of {pre.now.of} items · {pre.now.by || 'screener'} since {fmtTime(pre.now.since)}</p> : <p className="muted">{pre.done >= pre.of && pre.of ? 'Every child here is screened.' : 'Nobody being screened right now.'}</p>}
          <p>{([1, 2, 3] as const).map(L => <span key={L} style={{ marginRight: 10 }}><LevelPill L={L} /> {pre.levels[L]}</span>)}{pre.avg !== null ? <span className="muted">average {pre.avg}/{TOT()}</span> : null}</p>
        </Card>
        <Card title="Executive function" href="/assess/stop/" n={atStop} of={here.length} unit={stops ? `children marked at STOP ${turn}` : 'children marked'} live={cur === 4}>
          <p>{stops ? `${stops} STOP${stops === 1 ? '' : 's'} called in the game · ${d.stop.turns} columns` : `No STOP called yet · ${d.stop.turns} stops ready`}</p>
          <p>{sm.stop_yes + sm.stop_no ? <>Stopped on cue: <b>{sm.stop_yes} of {sm.stop_yes + sm.stop_no}</b> marks ({sm.stop_percent}%)</> : <span className="muted">Nothing marked yet.</span>}</p>
        </Card>
        <Card title="Recheck" href="/assess/second/" n={reDone} of={sel.length} unit="of the bottom three rechecked" live={cur > boxes.length && reDone < sel.length}>
          {sel.length ? <p>{sel.map(s => { const r = result(s); return <span key={s.id} style={{ marginRight: 12 }}><b>{s.name}</b> {r.start_total}/{TOT()}{r.re_total !== null ? ` → ${r.re_total}/${TOT()}` : r.rescreened ? ' · in progress' : ' · to do'}</span>; })}</p>
            : <p className="muted">The bottom three appear once initial screens are saved.</p>}
        </Card>
        <Card title="Comprehension check" href="/assess/board8/" n={ccDone} of={here.length} unit="children complete (5 items)" live={cur === boxes.length}>
          <p>Correct / scored so far: <b>{cc.reduce((a, c) => a + c.correct, 0)}/{cc.reduce((a, c) => a + c.scored, 0)}</b>
            {cc.some(c => c.recorded && !c.complete) ? <span className="muted"> · {cc.filter(c => c.recorded && !c.complete).length} in progress</span> : null}</p>
        </Card>
        {set.byPart ? <Card title="By part" href="/assess/parts/" n={obs} of={here.length * boxes.length} unit="part marks recorded"><p className="muted">Every child × every part of the lesson.</p></Card> : null}
      </div>

      <div className="card pad stack sm">
        <div className="spread"><h3>Each child</h3><span className="small muted">{here.length} here · {list.length - here.length} not here</span></div>
        <div className="tablewrap"><table className="res ovtab"><thead><tr><th>Child</th><th>Initial</th><th>Executive function</th><th>Recheck</th><th>Comprehension</th></tr></thead>
          <tbody>{list.map(s => <KidRow key={s.id} s={s} />)}</tbody></table></div>
      </div>
    </div>);
}

function KidRow({ s }: { s: Student }) {
  const r = result(s), c = comp(s), st = (s.stop || []).filter(Boolean), away = s.present === false;
  const open = !!s.started_at && !s.finished_at && !r.complete;
  return (
    <tr className={away ? 'away' : ''}>
      <td><b>#{s.no} {s.name}</b>{away ? <small className="muted"> · not here</small> : null}</td>
      <td>{r.complete ? <><b>{r.start_total ?? '–'}/{TOT()}</b> <LevelPill L={r.start_level} /></> : open ? <span className="pill blue">screening · {r.items.filter(i => i.done).length}/5</span>
        : r.items.some(i => i.done) ? <span className="pill wait">{r.items.filter(i => i.done).length}/5</span> : <span className="muted">–</span>}</td>
      <td>{st.length ? <>{st.filter(v => v === 'Y').length}/{st.length} stopped</> : <span className="muted">–</span>}</td>
      <td>{r.recheck_selected ? (r.rescreened ? <span className={'pill ' + (r.re_complete ? 'ok' : 're')}>{r.re_total ?? r.re_partial_total}/{TOT()}{r.re_change !== null ? ` (${r.re_change >= 0 ? '+' : ''}${r.re_change})` : ''}</span> : <span className="pill re">to do</span>) : <span className="muted">–</span>}</td>
      <td>{c.recorded ? (c.complete ? <><b>{c.correct}/{c.scored}</b>{c.level ? <small className="muted"> · reader {c.level}</small> : null}</> : <span className="pill wait">{c.marked}/5</span>) : <span className="muted">–</span>}</td>
    </tr>);
}
