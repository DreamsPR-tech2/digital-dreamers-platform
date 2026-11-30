'use client';
/* Comprehension check (box 8). Collects exactly what tool 4 of the Dec 1 Assessment Center collects (The Lost Phone:
 * five items scored 1 = correct · 0 = incorrect · NS = not scored, each with mode / support / notes; reader level
 * 1 Ready · 2 Achieve · 3 Soar; sequence; correct / scored; NS never counted as 0), laid out like the other screenings:
 * a roster of children, then one child with item tables, a scoring summary and Save & next.
 * Saved on the child as b8 (students.meta when synced). It feeds: the box 8 class-panel mark (the sequencing item),
 * Big 5 evidence (lib/big5.ts COMP_B5), the live feed, Results and the CSV export.
 */
import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Shell from '@/components/Shell';
import AssessNav from '@/components/AssessNav';
import { comp, meName, setField, St, students, summary, useRuntime, type Board8, type CompMark, type Student } from '@/lib/runtime';
import { Avatar, toast } from '@/components/ui';

const Sc = () => window.WeHelpScoring;
const COLS: ['1' | '0' | 'NS', string][] = [['1', 'Correct (1)'], ['0', 'Incorrect (0)'], ['NS', 'NS']];

export default function Page() { return <Shell tab="assess"><Suspense fallback={null}><Body /></Suspense></Shell>; }
function Body() {
  const rt = useRuntime(), q = useSearchParams();
  if (!rt.ready) return null;
  const id = q.get('id');
  return id ? <Sheet id={id} /> : <Roster />;
}

/** Update this child's comprehension check and keep the box 8 class-panel mark in step with the sequencing item. */
function edit(id: string, fn: (b: Board8) => void) {
  setField(id, x => {
    const b: Board8 = JSON.parse(JSON.stringify(x.b8 || {}));
    b.items = b.items || {};
    fn(b); b.at = St().now(); if (!b.observer) b.observer = meName();
    x.b8 = b;
    const o = { ...(x.obs || {}) }, m = Sc().comprehension(St().toRec(x)).obs;
    if (m) o.comp = m; else delete o.comp;
    x.obs = o;
  });
}

function statusPill(s: Student) {
  const c = comp(s);
  if (!c.recorded) return <span className="pill wait">Not started</span>;
  return <>{c.complete ? <span className="pill ok">{c.correct}/{c.scored} correct</span> : <span className="pill re">{c.marked} of 5 marked</span>}
    {c.level ? <span className="pill">Reader {c.level}</span> : null}</>;
}

function Roster() {
  const router = useRouter(), list = students(), here = list.filter(s => s.present !== false);
  const order = Sc().pickerOrder(list.map(St().toRec)).map(i => list[i]), sm = summary();
  return (
    <div className="stack">
      <AssessNav current="board8" />
      <div className="spread"><p className="muted small">After the group retell (box 8), one child at a time: The Lost Phone, with the existing retell and sequencing materials.
        1 = correct · 0 = incorrect · NS = not scored (no attempt or not administered), never counted as 0. Children on the recheck list come first.</p>
        <span className="pill">{here.filter(s => comp(s).complete).length} of {here.length} done</span></div>
      <div className="roster">{order.map(s => { const c = comp(s), i = list.indexOf(s); return (
        <button type="button" key={s.id} className={'stu ' + (c.complete ? 'done' : c.recorded ? 'part' : '')} onClick={() => router.push(`/assess/board8/?id=${s.id}`)}>
          <span className="top"><Avatar name={s.name} /><span><span className="muted tiny">#{s.no}</span><br /><b>{s.name}</b></span>
            {sm.students[i]?.rescreen_needed ? <span className="pill re" style={{ marginLeft: 'auto' }}>recheck</span> : s.present === false ? <span className="pill wait" style={{ marginLeft: 'auto' }}>not here</span> : null}</span>
          <span className="row" style={{ gap: 5 }}>{statusPill(s)}</span></button>); })}</div>
    </div>);
}

function Sel({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return <label className="p9-sel"><span>{label}</span><select value={value} onChange={e => onChange(e.target.value)}>
    <option value="">Select</option>{options.map(o => <option key={o} value={o}>{o}</option>)}</select></label>;
}

function Sheet({ id }: { id: string }) {
  const router = useRouter(), s = St().student(id);
  if (!s) return <div className="empty">This child isn’t on the roster. <button className="btn" onClick={() => router.push('/assess/board8/')}>Back to the roster</button></div>;
  const b = s.b8 || {}, c = comp(s), items = b.items || {}, list = students();
  const set = (k: string, f: keyof CompMark, v: string) => edit(s.id, x => { x.items![k] = { ...(x.items![k] || {}), [f]: v }; });
  const score = (k: string, v: string) => set(k, 'score', items[k]?.score === v ? '' : v);
  const order = Sc().pickerOrder(list.map(St().toRec)).map(i => list[i]);
  const next = () => { toast(`${s.name}: comprehension check saved`);
    const nx = order.find(x => x.id !== s.id && x.present !== false && !comp(x).complete); router.push(nx ? `/assess/board8/?id=${nx.id}` : '/assess/board8/'); };
  return (
    <div className="stack p9">
      <div className="scr-top"><button className="btn ghost" type="button" onClick={() => router.push('/assess/board8/')}>← Roster</button><Avatar name={s.name} /><span className="who">{s.name}</span>
        <span className="pill">Student code #{s.no}</span>{c.complete ? <span className="pill ok">Complete</span> : <span className="pill wait">{c.marked} of 5 marked</span>}</div>

      <section className="p9-item card">
        <h2><span>Comprehension check · The Lost Phone</span><span className="pts">5 items</span></h2>
        <div className="body">
          <div className="how">Use the existing retell and sequencing materials. Check one box per row; tap again to clear. NS = no attempt or not administered, never counted as 0.
            Speech, pointing, eye gaze, gesture, sign and AAC all count.</div>
          <table className="p9-tab"><thead><tr><th className="w">Item</th>
            {COLS.map(([v, l]) => { const n = Sc().COMP_ITEMS.filter(it => items[it.id]?.score === v).length;
              return <th key={v}>{l}{v !== 'NS' ? <span className={'tally' + (n ? ' on' : '')} aria-label={`${n} marked`}>{n}</span> : null}</th>; })}</tr></thead>
            <tbody>{Sc().COMP_ITEMS.map(it => <tr key={it.id}><td>{it.label}</td>
              {COLS.map(([v, l]) => { const on = items[it.id]?.score === v;
                return <td key={v} className="box"><button type="button" className={'tick m' + (v === '1' ? 'C' : v === '0' ? 'I' : 'NR') + (on ? ' on' : '')} aria-pressed={on}
                  aria-label={`${it.label}: ${l}`} onClick={() => score(it.id, v)}>{on ? '✓' : ''}</button></td>; })}</tr>)}</tbody></table>
        </div>
      </section>

      <section className="p9-item card">
        <h2><span>Mode, support and notes</span><span className="pts">Recorded, not scored</span></h2>
        <div className="body">
          <table className="p9-tab cc-tab"><thead><tr><th className="w">Item</th><th>Response mode</th><th>Support</th><th className="w">Actual response or NS reason</th></tr></thead>
            <tbody>{Sc().COMP_ITEMS.map(it => { const m = items[it.id] || {};
              return <tr key={it.id}><td>{it.label}</td>
                <td><select aria-label={`${it.label}: mode`} value={m.mode || ''} onChange={e => set(it.id, 'mode', e.target.value)}><option value="">Select</option>{Sc().COMP_MODES.map(o => <option key={o}>{o}</option>)}</select></td>
                <td><select aria-label={`${it.label}: support`} value={m.support || ''} onChange={e => set(it.id, 'support', e.target.value)}><option value="">Select</option>{Sc().COMP_SUPPORTS.map(o => <option key={o}>{o}</option>)}</select></td>
                <td><input type="text" aria-label={`${it.label}: notes`} defaultValue={m.note || ''} onChange={e => set(it.id, 'note', e.target.value)} /></td></tr>; })}</tbody></table>
        </div>
      </section>

      <section className="p9-item card">
        <h2><span>Reader and sequence</span></h2>
        <div className="body"><div className="p9-row2">
          <Sel label="Reader level (1 Ready · 2 Achieve · 3 Soar)" value={b.level ? String(b.level) : ''} options={['1', '2', '3']} onChange={v => edit(s.id, x => { x.level = v ? +v : null; })} />
          <Sel label="Sequence" value={b.sequence || ''} options={Sc().COMP_SEQUENCE} onChange={v => edit(s.id, x => { x.sequence = v || null; })} />
        </div></div>
      </section>

      <section className="card pad stack sm p9-sec">
        <h2>Scoring Summary</h2>
        <div className="p9-tiles">
          <div className="tile"><div className="n">{c.correct} / {c.scored}</div><div className="t">correct / scored</div></div>
          <div className="tile"><div className="n">{c.level ? `Reader ${c.level}` : '–'}</div><div className="t">{c.level ? Sc().COMP_LEVELS[c.level] : 'reader level'}</div></div>
          <div className="tile"><div className="n">{c.not_scored}</div><div className="t">not scored (NS)</div></div>
        </div>
        <p className="p9-note">Sequencing (“Sequences story pictures”) also sets the box 8 mark on the class panel: correct on their own ✓, correct with support ◐, incorrect ○.</p>
      </section>

      <div className="navrow"><button type="button" className="btn ghost" onClick={() => { if (!confirm(`Clear ${s.name}’s comprehension check?`)) return;
          setField(s.id, x => { delete x.b8; if (x.obs) { const o = { ...x.obs }; delete o.comp; x.obs = o; } }); toast('Cleared'); }}>Clear</button>
        <span className="grow" /><button type="button" className="btn pri big" onClick={next}>Save and next child →</button></div>
    </div>);
}
