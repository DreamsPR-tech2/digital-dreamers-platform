'use client';
/* Executive function (Nov 30: was "Stop check"): every child × every STOP in “Let’s Explore Puerto Rico”, laid out like
 * By part. 5 STOPs by default (more are added as the lead calls them, or with + Add a STOP). The column in focus (the
 * latest STOP, or the one tapped) has buttons; the other columns are dropdowns.
 * ✓ = stopped within about 3 seconds, in their own way · ✗ = kept going, or stopped only after a second cue or a touch ·
 * blank = away or not seen (a blank is never a ✗). Separate from literacy; outside the Big 5.
 * Same data as before (students.stop, Y / N per STOP), so the class summary, plan and CSV are unchanged. */
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import Shell from '@/components/Shell';
import AssessNav from '@/components/AssessNav';
import { C, setField, St, students, summary, useRuntime, type Mark, type Student } from '@/lib/runtime';

const HELP: [string, string][] = [['help_asked', 'Asked for help'], ['help_offered', 'Offered help'], ['support', 'Used support']];
const DEFAULT_STOPS = 5;

export default function Page() { const rt = useRuntime(); return <Shell tab="assess">{rt.ready ? <Ef /> : null}</Shell>; }

function mark(s: Student, i: number, v: Mark) {
  setField(s.id, x => { const st = (x.stop || []).slice(); while (st.length <= i) st.push(null); st[i] = v; while (st.length && !st[st.length - 1]) st.pop(); x.stop = st; });
}

function Ef() {
  const rt = useRuntime(), d = St().get(), list = students(), sm = summary(), c = C(), stops = d.activity.stops;
  const N = Math.max(d.stop.turns || 0, DEFAULT_STOPS, stops.length), focus = Math.min(Math.max(d.stop.turn || 1, 1), N);
  const latest = stops.length, seen = useRef(latest);
  useEffect(() => { // a new STOP was called: focus its column
    if (latest > seen.current && d.stop.turn !== latest) St().update(x => { x.stop.turn = latest; });
    seen.current = latest;
  }, [latest, d.stop.turn]);
  const bs = rt.board, conn = rt.connected, onGame = conn && bs && c.boxes[(bs.cur || 1) - 1]?.id === 'move';
  const live = !!(onGame && bs?.signal === 'stop'), place = bs?.place != null ? c.places[bs.place] : null;
  const status = !conn ? { cls: '', t: 'Board not open', s: 'Each STOP the lesson lead calls still opens its column here.' }
    : !onGame ? { cls: '', t: `The board is on part ${bs?.cur} · ${c.boxes[(bs?.cur || 1) - 1]?.title}`, s: 'The game is part 4. Each STOP will open its column here.' }
    : live ? { cls: 'stop', t: `STOP ${latest}${place ? ' at ' + place.landmark : ''}: mark it now`, s: 'Did each child freeze within about 3 seconds, in their own way?' }
    : bs?.signal === 'go' ? { cls: 'go', t: `GO${place ? ': going to ' + place.landmark : ''}`, s: 'Everyone is moving. STOP comes next.' }
    : { cls: 'go', t: 'Game on', s: 'Waiting for GO.' };
  const here = list.filter(s => s.present !== false), atFocus = here.filter(s => (s.stop || [])[focus - 1]).length;
  const setFocus = (n: number) => St().update(x => { x.stop.turn = n; x.stop.turns = Math.max(x.stop.turns || 0, n, DEFAULT_STOPS); });
  const placeOf = (n: number) => { const at = stops.find(x => x.n === n); return at ? c.places.find((p: { id: string }) => p.id === at.place)?.landmark : null; };
  return (
    <div className="stack">
      <AssessNav current="stop" />
      <div className={'qcard' + (live ? ' live' : '')} style={{ ['--bc' as string]: 'var(--c8)' }}>
        <div className="qtop"><span className="n">{focus}</span>
          <span className="grow"><small>Executive function · STOP {focus}{placeOf(focus) ? ` · ${placeOf(focus)}` : ''}{latest ? ` · ${latest} called in the game` : ''}</small>
            <b>Did each child stop on the cue?</b></span>
          <span className="pill blue">{atFocus} of {here.length} marked</span>
          {latest && focus !== latest ? <button type="button" className="btn red" onClick={() => setFocus(latest)}>Back to the latest STOP ({latest})</button> : null}</div>
        <div className="legend"><span><b>✓</b>Stopped within ~3 s, in their own way</span><span><b>✗</b>Kept going, or needed a second cue or a touch</span>
          <span className="muted">Blank = away or not seen, never ✗. Never stop necessary mobility or involuntary movement; never physically stop a child for scoring.</span></div>
      </div>
      <div className={'flowbar ' + status.cls} role="status" aria-live="polite"><b>{status.t}</b><span>{status.s}</span></div>
      <div className="card pad" style={{ overflowX: 'auto' }}>
        <table className="parts ef">
          <thead><tr><th className="nmh">Child</th>
            {Array.from({ length: N }, (_, i) => i + 1).map(n => <th key={n} className={n === focus ? 'focus' : n <= latest ? 'done' : ''}>
              <button type="button" className="phead" aria-pressed={n === focus} onClick={() => setFocus(n)}>
                <span className="n" style={{ background: n <= latest ? 'var(--c8)' : 'var(--ink-3)' }}>{n}</span><span className="t">STOP {n}</span>
                {n === latest && live ? <span className="nowtag">Now</span> : null}</button></th>)}
            <th><button type="button" className="btn ghost sm" onClick={() => St().update(x => { x.stop.turns = Math.min(20, N + 1); x.stop.turn = N + 1; })}>+ Add a STOP</button></th></tr></thead>
          <tbody>{list.map(s => { const st = s.stop || [], away = s.present === false, y = st.filter(v => v === 'Y').length, m = st.filter(Boolean).length;
            return <tr key={s.id}><td className="nm"><Link href={`/child/?id=${s.id}`}>{s.name}</Link>{away ? <small>not here</small> : null}</td>
              {Array.from({ length: N }, (_, i) => { const v = st[i] || null;
                return <td key={i} className={'cell' + (i + 1 === focus ? ' fcol' : '')}>{i + 1 === focus
                  ? <div className="tri two" role="group" aria-label={`${s.name}, STOP ${i + 1}`}>
                      <button type="button" className={'ok' + (v === 'Y' ? ' on' : '')} aria-pressed={v === 'Y'} title="Stopped" disabled={away} onClick={() => mark(s, i, v === 'Y' ? null : 'Y')}>✓</button>
                      <button type="button" className={'no' + (v === 'N' ? ' on' : '')} aria-pressed={v === 'N'} title="Did not stop" disabled={away} onClick={() => mark(s, i, v === 'N' ? null : 'N')}>✗</button></div>
                  : <label className={'psel ' + (v === 'Y' ? 'ok' : v === 'N' ? 'no' : '') + (away ? ' away' : '')}>
                      <span aria-hidden="true">{v === 'Y' ? '✓' : v === 'N' ? '✗' : '—'}</span><i aria-hidden="true">▾</i>
                      <select value={v || ''} disabled={away} aria-label={`${s.name}, STOP ${i + 1}`} onChange={e => mark(s, i, (e.target.value || null) as Mark)}>
                        <option value="">— Not marked</option><option value="Y">✓ Stopped</option><option value="N">✗ Did not stop</option></select></label>}</td>; })}
              <td className="tot">{m ? `${y}/${m}` : ''}</td></tr>; })}</tbody>
        </table>
      </div>
      <div className="card pad"><b>Class summary</b> · {sm.stop_yes + sm.stop_no ? <>Stopped on cue on <b>{sm.stop_yes} of {sm.stop_yes + sm.stop_no}</b> marks ({sm.stop_percent}%).{' '}
        {(sm.stop_percent ?? 0) >= 50 ? 'Mostly stopped: keep the routine and move on.' : 'Mostly not yet: play the stop-and-go part again tomorrow before adding a new skill.'} One session shows today’s response, not lasting gains.</> : 'Nothing marked yet.'}</div>
      <details className="card pad"><summary><b>Notes for each child</b> <span className="muted small">(help asked or offered, supports, engagement)</span></summary>
        <div className="stack sm" style={{ marginTop: 10 }}>{list.filter(s => s.present !== false).map(s => <div key={s.id} className="row" style={{ gap: 8 }}>
          <b style={{ minWidth: 110 }}>{s.name}</b>
          <div className="chips">{HELP.map(([k, l]) => <button key={k} type="button" className={'chip' + (s[k] ? ' on' : '')} onClick={() => setField(s.id, x => { if (x[k]) delete x[k]; else x[k] = St().now(); })}>{l}</button>)}
            <button type="button" className={'chip' + (s.game_engaged === true ? ' on' : '')} onClick={() => setField(s.id, x => { if (x.game_engaged === true) delete x.game_engaged; else x.game_engaged = true; })}>Engaged</button></div>
          <input type="text" className="grow" defaultValue={s.game_note || ''} placeholder="Note (children never see this)" onChange={e => { const val = e.target.value; setField(s.id, x => { x.game_note = val; }); }} /></div>)}</div></details>
    </div>);
}
