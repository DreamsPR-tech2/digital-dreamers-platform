'use client';
/* Who takes the initial screen (Dec 12; Dec 14 narrowed to the screen): one switch per child on the roster. Every child
 * is recorded by part, on the executive function check and the comprehension check, and shows in the results and plans;
 * only the children switched on take the 1:1 initial screen and can be picked for its recheck. Saved with the room. */
import { classList, St, useRuntime } from '@/lib/runtime';
import { toast } from '@/components/ui';

export default function AssessRoster({ onChange }: { onChange?: () => void }) {
  useRuntime();
  const all = classList(), on = all.filter(s => s.assess !== false).length;
  const setAll = (v: boolean) => { St().update(d => d.students.forEach(s => { if (v) delete s.assess; else s.assess = false; })); toast(v ? 'Every child takes the initial screen' : 'Nobody takes the initial screen'); onChange?.(); };
  const flip = (id: string) => { St().update(d => { const s = d.students.find(x => x.id === id); if (!s) return; if (s.assess === false) delete s.assess; else s.assess = false; }); onChange?.(); };
  return (
    <div className="stack sm">
      <div className="spread"><b>Initial screen</b><span className="pill">{on} of {all.length} screened</span></div>
      <p className="small muted">Tap a child to switch them on or off. Only the children switched on take the 1:1 initial screen and can be picked for its recheck. Every child is still recorded by part, on the executive function check and the comprehension check, and appears in the results.</p>
      {all.length ? <div className="chips">{all.map(s => (
        <button key={s.id} type="button" className={'chip' + (s.assess !== false ? ' on' : '')} aria-pressed={s.assess !== false} onClick={() => flip(s.id)}>
          {s.assess !== false ? '✓ ' : ''}{s.no}. {s.name}</button>))}</div> : <p className="small muted">Save a roster first.</p>}
      <div className="row"><button type="button" className="btn ghost sm" onClick={() => setAll(true)}>All on</button>
        <button type="button" className="btn ghost sm" onClick={() => setAll(false)}>All off</button></div>
    </div>);
}
