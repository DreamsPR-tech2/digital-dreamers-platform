'use client';
/* Who is assessed today (Dec 12): one switch per child on the roster. Switched-off children stay on the roster and on
 * "Who is here?", but every assessment queue (initial screen, by part, executive function, comprehension check, recheck),
 * the class panel, the results and the plans leave them out. Saved with the room, so each classroom keeps its own choice. */
import { classList, St, useRuntime } from '@/lib/runtime';
import { toast } from '@/components/ui';

export default function AssessRoster({ onChange }: { onChange?: () => void }) {
  useRuntime();
  const all = classList(), on = all.filter(s => s.assess !== false).length;
  const setAll = (v: boolean) => { St().update(d => d.students.forEach(s => { if (v) delete s.assess; else s.assess = false; })); toast(v ? 'Every child is assessed' : 'Nobody is assessed'); onChange?.(); };
  const flip = (id: string) => { St().update(d => { const s = d.students.find(x => x.id === id); if (!s) return; if (s.assess === false) delete s.assess; else s.assess = false; }); onChange?.(); };
  return (
    <div className="stack sm">
      <div className="spread"><b>Assessed today</b><span className="pill">{on} of {all.length} assessed</span></div>
      <p className="small muted">Tap a child to switch them on or off. Only the children switched on are queued for the initial screen, by part, executive function, the comprehension check and the recheck, and only they appear in the results. Everyone stays on the attendance list.</p>
      {all.length ? <div className="chips">{all.map(s => (
        <button key={s.id} type="button" className={'chip' + (s.assess !== false ? ' on' : '')} aria-pressed={s.assess !== false} onClick={() => flip(s.id)}>
          {s.assess !== false ? '✓ ' : ''}{s.no}. {s.name}</button>))}</div> : <p className="small muted">Save a roster first.</p>}
      <div className="row"><button type="button" className="btn ghost sm" onClick={() => setAll(true)}>All on</button>
        <button type="button" className="btn ghost sm" onClick={() => setAll(false)}>All off</button></div>
    </div>);
}
