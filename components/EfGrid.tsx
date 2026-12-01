'use client';
/* The executive function grid: every child × every STOP in the game (5 by default, more as STOPs are called or added).
 * The column in focus (the latest STOP, or the one tapped) has ✓ / ✗ buttons; the others are dropdowns.
 * Used by Assess → Executive function and by the Lesson page's game part: the same marks (students.stop) either way. */
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { C, setField, St, students, useRuntime, type Mark, type Student } from '@/lib/runtime';

export const DEFAULT_STOPS = 5;
export function markStop(s: Student, i: number, v: Mark) {
  setField(s.id, x => { const st = (x.stop || []).slice(); while (st.length <= i) st.push(null); st[i] = v; while (st.length && !st[st.length - 1]) st.pop(); x.stop = st; });
}
/** Which STOP is in focus, how many columns, and a setter. Follows each new STOP called in the game. */
export function useEfFocus() {
  const d = St().get(), stops = d.activity.stops;
  const N = Math.max(d.stop.turns || 0, DEFAULT_STOPS, stops.length), focus = Math.min(Math.max(d.stop.turn || 1, 1), N);
  const latest = stops.length, seen = useRef(latest);
  useEffect(() => { // a new STOP was called: focus its column
    if (latest > seen.current && d.stop.turn !== latest) St().update(x => { x.stop.turn = latest; });
    seen.current = latest;
  }, [latest, d.stop.turn]);
  const setFocus = (n: number) => St().update(x => { x.stop.turn = n; x.stop.turns = Math.max(x.stop.turns || 0, n, DEFAULT_STOPS); });
  return { N, focus, latest, setFocus };
}

export default function EfGrid() {
  const rt = useRuntime(), c = C(), list = students(), { N, focus, latest, setFocus } = useEfFocus();
  const bs = rt.board, live = !!(rt.connected && bs && c.boxes[(bs.cur || 1) - 1]?.id === 'move' && bs.signal === 'stop');
  const mark = markStop;
  return (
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
      </table>);
}
