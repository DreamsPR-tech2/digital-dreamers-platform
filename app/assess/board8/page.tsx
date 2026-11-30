'use client';
/* Comprehension check (box 8): the teacher recording sheet from the Dec 1 Classroom Retell and Vocabulary Packet, p. 9, one per child.
 * Story comprehension (first individual attempt; self-correction allowed before feedback): First B, Next C, Last A,
 * who found it, where (if asked): Y / N / NR and I / P / M. (The packet's English print word check is not collected: Nov 30.)
 * Saved on the child as b8 (students.meta when synced). It feeds the metrics already on the site:
 *  - the box 8 class-panel mark (obs.comp: all three in place independently ✓, with a cue ◐, otherwise ○),
 *  - Big 5 evidence (cp4 story order, cp3 who/where), Results and the CSV export (b8_… columns).
 */
import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Shell from '@/components/Shell';
import AssessNav from '@/components/AssessNav';
import { comp, meName, result, setField, St, students, summary, useRuntime, type Board8, type CompMark, type Student } from '@/lib/runtime';
import { Avatar, LevelPill, toast } from '@/components/ui';

const Sc = () => window.WeHelpScoring;
const MODES = ['speech', 'point', 'AAC', 'sign', 'eye gaze', 'writing'];
const LANGS = ['EN', 'ES', 'mixed'];
const FORMATS = ['card order', 'open retell'];

export default function Page() { return <Shell tab="assess"><Suspense fallback={null}><Body /></Suspense></Shell>; }
function Body() {
  const rt = useRuntime(), q = useSearchParams();
  if (!rt.ready) return null;
  const id = q.get('id');
  return id ? <Sheet id={id} /> : <Roster />;
}

/** Update this child's comprehension check and keep the box 8 class-panel mark in step with the retell. */
function edit(id: string, fn: (b: Board8) => void) {
  setField(id, x => {
    const b: Board8 = JSON.parse(JSON.stringify(x.b8 || {}));
    b.items = b.items || {}; b.words = b.words || {};
    fn(b); b.at = St().now(); if (!b.observer) b.observer = meName();
    x.b8 = b;
    const c = Sc().comprehension(St().toRec(x));
    if (c.obs) x.obs = { ...(x.obs || {}), comp: c.obs };
  });
}

function retellPill(s: Student) {
  const c = comp(s);
  if (!c.recorded) return <span className="pill wait">Not recorded</span>;
  return <>{c.positions !== null ? <span className={'pill ' + (c.positions_indep === 3 ? 'ok' : c.positions === 3 ? '' : 're')}>{c.positions}/3 in order · {c.positions_indep} ind.</span> : null}
    {c.who ? <span className="pill">who: {c.who}</span> : null}
    {c.level ? <LevelPill L={c.level as 1 | 2 | 3} /> : null}</>;
}

function Roster() {
  const router = useRouter(), list = students(), sm = summary();
  const order = Sc().pickerOrder(list.map(St().toRec));
  const done = list.filter(s => comp(s).events_tested === 3).length;
  return (
    <div className="stack">
      <AssessNav current="board8" />
      <p className="note">After the group retell (box 8), record each child’s <b>first individual attempt</b>, before peer answers or feedback; self-correction is allowed.
        Y = correct · N = incorrect · NR = no response · I = independent · P = extra cue · M = modeled answer. Usual AAC or access supports alone do not count as prompting. Children on the recheck list come first.</p>
      <div className="row"><span className="pill">{done} of {list.length} retells recorded</span><span className="small muted">Answer key: First B (phone missing) · Next C (Lily asks for help) · Last A (phone returned) · the street sweeper, by the bus stop · optional places: clinic, supermarket, bus stop</span></div>
      <div className="roster">{order.map(i => { const s = list[i], r = sm.students[i], c = comp(s); return (
        <button type="button" key={s.id} className={'stu ' + (c.events_tested === 3 ? 'done' : c.recorded ? 'part' : '')} onClick={() => router.push(`/assess/board8/?id=${s.id}`)}>
          <span className="top"><Avatar name={s.name} /><span><span className="muted tiny">#{s.no}</span><br /><b>{s.name}</b></span>
            {r.rescreen_needed ? <span className="pill re" style={{ marginLeft: 'auto' }}>recheck</span> : s.present === false ? <span className="pill wait" style={{ marginLeft: 'auto' }}>not here</span> : null}</span>
          <span className="row" style={{ gap: 5 }}>{retellPill(s)}</span></button>); })}</div>
    </div>);
}

function Chips({ value, options, onPick }: { value: string | null | undefined; options: string[]; onPick: (v: string | null) => void }) {
  return <div className="chips">{options.map(o => <button key={o} type="button" className={'chip' + (value === o ? ' on' : '')} aria-pressed={value === o} onClick={() => onPick(value === o ? null : o)}>{o}</button>)}</div>;
}
function MarkRow({ label, m, onRes, onSup }: { label: string; m: CompMark | undefined; onRes: (v: CompMark['res']) => void; onSup: (v: CompMark['sup']) => void }) {
  const res = m?.res || null, sup = m?.sup || null;
  return <tr><td>{label}</td>
    <td className="b8cell">{(['Y', 'N', 'NR'] as const).map(v => <button key={v} type="button" className={'b8b r' + v + (res === v ? ' on' : '')} aria-pressed={res === v} onClick={() => onRes(res === v ? null : v)}>{v}</button>)}</td>
    <td className="b8cell supc">{(['I', 'P', 'M'] as const).map(v => <button key={v} type="button" disabled={res !== 'Y' && res !== 'N'} className={'b8b s' + v + (sup === v ? ' on' : '')} aria-pressed={sup === v}
      title={Sc().COMP_SUP[v]} onClick={() => onSup(sup === v ? null : v)}>{v}</button>)}</td></tr>;
}

function Sheet({ id }: { id: string }) {
  const router = useRouter(), s = St().student(id);
  if (!s) return <div className="empty">This child isn’t on the roster. <button className="btn" onClick={() => router.push('/assess/board8/')}>Back</button></div>;
  const b = s.b8 || {}, c = comp(s), r = result(s), boardL = St().board.state()?.level || null;
  const lvl = b.level ?? boardL ?? r.start_level ?? null;
  // the level shown (board → primary screen) is saved with the first mark, so the CSV and Results have it
  const ed = (fn: (b: Board8) => void) => edit(id, x => { if (x.level === undefined && lvl) x.level = lvl; fn(x); });
  const setItem = (k: string, f: 'res' | 'sup', v: string | null) => ed(x => { const m = { ...(x.items![k] || {}) } as CompMark; (m as Record<string, unknown>)[f] = v; if (f === 'res' && v === 'NR') m.sup = null; if (f === 'res' && v === 'Y' && !m.sup) m.sup = 'I'; x.items![k] = m; });
  const nextKid = () => { const list = students(), order = Sc().pickerOrder(list.map(St().toRec)).map(i => list[i]);
    const nx = order.find(x => x.id !== id && comp(x).events_tested < 3 && x.present !== false); router.push(nx ? `/assess/board8/?id=${nx.id}` : '/assess/board8/'); };
  return (
    <div className="stack b8">
      <div className="scr-top"><button className="btn ghost" type="button" onClick={() => router.push('/assess/board8/')}>← Roster</button><Avatar name={s.name} /><span className="who">{s.name}</span>
        <span className="pill">Student code #{s.no}</span>{r.rescreen_needed ? <span className="pill re">on the recheck list</span> : null}</div>
      <div className="card pad stack sm">
        <h2>Comprehension check <span className="muted small">· box 8 · one per student · {St().get().session.date}</span></h2>
        <div className="b8grid">
          <div><b>Reader level</b><Chips value={lvl ? String(lvl) : null} options={['1', '2', '3']} onPick={v => ed(x => { x.level = v ? +v : null; })} />
            {!b.level && lvl ? <span className="tiny muted">{boardL ? 'from the board' : 'from the primary screen'}; tap to confirm</span> : null}</div>
          <label><b>Observer</b><input type="text" defaultValue={b.observer || meName()} onChange={e => { const v = e.target.value; ed(x => { x.observer = v; }); }} /></label>
          <div><b>Mode</b><Chips value={b.mode} options={MODES} onPick={v => ed(x => { x.mode = v; })} /></div>
          <div><b>Language</b><Chips value={b.language} options={LANGS} onPick={v => ed(x => { x.language = v; })} /></div>
        </div>
        <label><b>Task access or supports used</b><input type="text" defaultValue={b.supports || ''} onChange={e => { const v = e.target.value; ed(x => { x.supports = v; }); }} /></label>
      </div>

      <div className="card pad stack sm">
        <h3>Story comprehension</h3>
        <p className="small muted" style={{ margin: 0 }}>First individual attempt; self-correction allowed before feedback. Y = correct; N = incorrect; NR = no response; blank = untested. I = independent; P = extra cue; M = modeled answer.</p>
        <div className="tablewrap"><table className="p9-tab b8tab"><thead><tr><th className="w">Item</th><th>Result</th><th className="supc">Support</th></tr></thead><tbody>
          {Sc().COMP_ITEMS.map(it => <MarkRow key={it.id} label={it.label} m={b.items?.[it.id]} onRes={v => setItem(it.id, 'res', v ?? null)} onSup={v => setItem(it.id, 'sup', v ?? null)} />)}</tbody></table></div>
        <div className="sumbox">
          <div className="stat"><small>Correct event positions</small><b>{c.positions ?? '–'}<em> / 3</em></b></div>
          <div className="stat"><small>Independent event positions (Y + I)</small><b>{c.positions_indep ?? '–'}<em> / 3</em></b></div>
          <div className="stat"><small>Box 8 class panel</small><b>{c.obs === 'ok' ? '✓' : c.obs === 'sup' ? '◐' : c.obs === 'no' ? '○' : '–'}<em> {c.obs ? 'set from the retell' : 'after all three'}</em></b></div>
        </div>
        <div className="b8grid">
          <div><b>Format</b><Chips value={b.format} options={FORMATS} onPick={v => ed(x => { x.format = v; })} /></div>
          <label><b>Extension or detail</b><input type="text" defaultValue={b.detail || ''} placeholder={lvl === 3 ? 'Detail the child pointed to or told' : lvl === 2 ? 'Place order, if asked' : ''} onChange={e => { const v = e.target.value; ed(x => { x.detail = v; }); }} /></label>
        </div>
      </div>


      <div className="card pad stack sm"><label><b>Next teaching step</b><input type="text" defaultValue={b.next_step || ''} onChange={e => { const v = e.target.value; ed(x => { x.next_step = v; }); }} /></label></div>
      <div className="navrow"><button type="button" className="btn" onClick={() => window.print()}>Print</button>
        <button type="button" className="btn ghost" onClick={() => { if (!confirm(`Clear ${s.name}’s comprehension check?`)) return; setField(id, x => { delete x.b8; if (x.obs) { const o = { ...x.obs }; delete o.comp; x.obs = o; } }); toast('Cleared'); }}>Clear</button>
        <span className="grow" /><button type="button" className="btn pri big" onClick={() => { toast(`${s.name}: comprehension check saved`); nextKid(); }}>Next child →</button></div>
    </div>);
}
