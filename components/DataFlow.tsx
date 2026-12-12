'use client';
/* How data informs the lesson (Dec 11), on the executive Live view (components/ExecDashboard.tsx).
 *  FlowStrip: the nine parts in order, each with what its data does; the part on the board is lit, and the band under
 *             parts 1–4 is the initial screen running alongside.
 *  UseNow:    the part on the board: the decision the data is making right now, the numbers behind it, and who is called.
 * Both read lib/dataflow.ts, which uses the same rules as the teacher's iPad and the board. */
import type { CSSProperties } from 'react';
import { stdName } from '@/lib/standards';
import { FLOW, SCREEN_PARTS, USE_LABEL, flowStep, type FlowNow } from '@/lib/dataflow';   // Dec 12: no key under the strip; each part's icon still marks its kind
import './dataflow.css';

type Box = { id: string; n: number; title: string; color: string };
const ICON: Record<string, string> = { decides: '◆', calls: '☝', collects: '●' };

export function FlowStrip({ boxes, cur }: { boxes: Box[]; cur: number }) {
  const first = boxes.findIndex(b => b.id === SCREEN_PARTS[0]), last = boxes.findIndex(b => b.id === SCREEN_PARTS[SCREEN_PARTS.length - 1]);
  const screenNow = SCREEN_PARTS.includes(boxes[cur - 1]?.id);
  const closeAt = boxes.findIndex(b => b.id === 'close');   // Dec 12: the recheck (same screen, lowest scorers) runs under Closing
  return (
    <div className="df-strip" style={{ ['--n' as string]: boxes.length } as CSSProperties} aria-label="How data informs each part of the lesson">
      {boxes.map(b => { const f = FLOW.find(x => x.part === b.id), state = b.n === cur ? 'on' : b.n < cur ? 'done' : 'next';
        return <div key={b.id} className={'df-step ' + state + (f ? ' u-' + f.use : '')} style={{ ['--bc' as string]: `var(--${b.color})` } as CSSProperties}
          aria-current={state === 'on' ? 'step' : undefined} title={f?.rule}>
          <span className="df-t"><em>{b.n}</em>{b.title}</span>
          {f ? <span className="df-u"><i aria-hidden="true">{ICON[f.use]}</i>{f.short}</span> : null}
        </div>; })}
      {first >= 0 && last >= first ? <div className={'df-screen' + (screenNow ? ' on' : cur > last + 1 ? ' done' : '')} style={{ gridColumn: `${first + 1} / ${last + 2}` }}>
        Initial screen, 1:1, runs alongside parts {first + 1}–{last + 1}</div> : null}
      {closeAt >= 0 ? <div className={'df-screen re' + (cur >= closeAt + 1 ? ' on' : '')} style={{ gridColumn: `${closeAt + 1} / ${closeAt + 2}` }}>Recheck, 1:1, at the end</div> : null}
    </div>);
}

export function UseNow({ part, now, who }: { part: string | null; now: FlowNow | null; who: (name: string) => string }) {
  const f = flowStep(part);
  if (!f) return <div className="df-now empty"><span className="df-k">Using the data now</span><p>Each part’s data decision appears here as the teacher moves the board.</p></div>;
  const groups = now?.call?.groups.filter(g => g.kids.length) || [];
  return (
    <div className={'df-now u-' + f.use} aria-live="polite" aria-label="How the data is used right now">
      <span className="df-k"><i aria-hidden="true">{ICON[f.use]}</i>{USE_LABEL[f.use]} · now</span>
      <b className="df-h">{now?.headline || f.short}{now?.followed === false ? <em className="df-ov">teacher override</em> : null}</b>
      <p className="df-why">{now?.because || f.rule}</p>
      {groups.length ? <div className="df-call">{groups.slice(0, 2).map(g => <div key={g.title}>
        <span className="df-gt">{g.title}</span>
        <ul>{g.kids.slice(0, 3).map(k => <li key={k.id}><b>{who(k.name)}</b><span>{who(k.why)}</span></li>)}</ul></div>)}</div>
        : now?.call ? <p className="df-why muted">No child matches yet: nothing recorded for this rule.</p> : null}
      <div className="df-col" aria-label="Collected in this part">
        {f.streams.filter(s => !s.concurrent).map(s => <span key={s.how}><i>Collects</i>{s.how}
          {s.codes.length ? <em>{s.codes.map(c => `${c} ${stdName(c)}`).join(' · ')}</em> : s.how.startsWith('Exit') ? <em>set by the unit map</em> : null}</span>)}
      </div>
    </div>);
}
