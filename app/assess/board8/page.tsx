'use client';
/* Comprehension check (box 8), mirroring tool 4 of the Dec 1 Assessment Center (DREAMS_Dec1_Assessment_Center.html):
 * The Lost Phone, five items scored 1 = correct · 0 = incorrect · NS = not scored (no attempt or not administered),
 * each with mode / support / notes (recorded, not scored); reader level 1 Ready · 2 Achieve · 3 Soar; sequence
 * (two pictures, three pictures, NS); correct / scored. NS is never counted as 0.
 * Saved on the child as b8 (students.meta when synced). It feeds: the box 8 class-panel mark (the sequencing item),
 * Big 5 evidence (lib/big5.ts COMP_B5), the live feed, Results and the CSV export.
 */
import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Shell from '@/components/Shell';
import AssessNav from '@/components/AssessNav';
import { comp, meName, setField, St, students, useRuntime, type Board8, type CompMark, type Student } from '@/lib/runtime';
import { toast } from '@/components/ui';

const Sc = () => window.WeHelpScoring;

export default function Page() { return <Shell tab="assess"><Suspense fallback={null}><Body /></Suspense></Shell>; }
function Body() {
  const rt = useRuntime(), q = useSearchParams();
  if (!rt.ready) return null;
  return <Sheet id={q.get('id')} />;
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

function Pick({ value, options, onPick, label }: { value: string | undefined | null; options: string[]; onPick: (v: string) => void; label: string }) {
  return <select value={value || ''} aria-label={label} onChange={e => onPick(e.target.value)}><option value="">Select</option>{options.map(o => <option key={o}>{o}</option>)}</select>;
}

function Item({ label, m, onSet }: { label: string; m: CompMark; onSet: (f: keyof CompMark, v: string) => void }) {
  return (
    <div className="cc-item">
      <div className="cc-line"><strong>{label}</strong>
        {(['1', '0', 'NS'] as const).map(v => <button key={v} type="button" className={'cc-b s' + v + (m.score === v ? ' on' : '')} aria-pressed={m.score === v}
          onClick={() => onSet('score', m.score === v ? '' : v)}>{v}</button>)}</div>
      <details className="cc-more" open={!!(m.mode || m.support || m.note)}><summary>Mode / support / notes</summary>
        <div className="cc-row">
          <Pick label={`${label}: mode`} value={m.mode} options={Sc().COMP_MODES} onPick={v => onSet('mode', v)} />
          <Pick label={`${label}: support`} value={m.support} options={Sc().COMP_SUPPORTS} onPick={v => onSet('support', v)} />
          <input type="text" placeholder="Actual response or NS reason" defaultValue={m.note || ''} onChange={e => onSet('note', e.target.value)} />
        </div></details>
    </div>);
}

function Sheet({ id }: { id: string | null }) {
  const router = useRouter(), list = students(), here = list.filter(s => s.present !== false);
  const order = Sc().pickerOrder(list.map(St().toRec)).map(i => list[i]);
  const s: Student | undefined = (id && St().student(id)) || order.find(x => x.present !== false && !comp(x).complete) || order[0];
  const done = here.filter(x => comp(x).complete).length;
  // keep this child on screen while they are scored (otherwise finishing them would jump to the next child)
  useEffect(() => { if (!id && s) router.replace(`/assess/board8/?id=${s.id}`); }, [id, s, router]);
  if (!s) return <div className="stack"><AssessNav current="board8" /><p className="empty">No children on the roster yet.</p></div>;
  const b = s.b8 || {}, c = comp(s), items = b.items || {};
  const go = (x: string) => router.push(`/assess/board8/?id=${x}`);
  const setItem = (k: string) => (f: keyof CompMark, v: string) => edit(s.id, x => { x.items![k] = { ...(x.items![k] || {}), [f]: v }; });
  const nextKid = () => { const nx = order.find(x => x.id !== s.id && x.present !== false && !comp(x).complete);
    toast(`${s.name}: comprehension check saved`); if (nx) go(nx.id); };
  return (
    <div className="stack cc">
      <AssessNav current="board8" />
      <div className="card pad cc-key"><b>1 = Correct · 0 = Incorrect · NS = Not scored (no attempt or not administered)</b>
        <p className="small">Check one box per row. Tap again to clear. NS is never counted as 0. Speech, pointing, eye gaze, gesture, sign and AAC count. Mode and support are recorded, not scored.</p></div>
      <section className="card pad stack sm">
        <div className="spread"><h2>Board 8 · Comprehension</h2><span className="pill">{done} of {here.length} children complete</span></div>
        <div className="row"><select value={s.id} aria-label="Child" onChange={e => go(e.target.value)}>
          {order.map(x => <option key={x.id} value={x.id}>#{x.no} {x.name}{x.present === false ? ' · not here' : comp(x).complete ? ' · done' : comp(x).marked ? ` · ${comp(x).marked}/5` : ''}</option>)}</select>
          {result8(s)}</div>
        <p className="small muted">The Lost Phone · Use existing retell and sequencing materials.</p>
        {Sc().COMP_ITEMS.map(it => <Item key={it.id} label={it.label} m={items[it.id] || {}} onSet={setItem(it.id)} />)}
        <div className="cc-line"><strong>Reader</strong><Pick label="Reader level" value={b.level ? String(b.level) : ''} options={['1', '2', '3']} onPick={v => edit(s.id, x => { x.level = v ? +v : null; })} />
          <small className="muted">1 Ready · 2 Achieve · 3 Soar</small></div>
        <div className="cc-line"><strong>Sequence</strong><Pick label="Sequence" value={b.sequence} options={Sc().COMP_SEQUENCE} onPick={v => edit(s.id, x => { x.sequence = v || null; })} /></div>
        <p className="cc-score">Correct / scored: <b>{c.correct}/{c.scored}</b>{c.not_scored ? <span className="muted small"> · {c.not_scored} NS</span> : null}</p>
      </section>
      <div className="navrow"><button type="button" className="btn ghost" onClick={() => { if (!confirm(`Clear ${s.name}’s comprehension check?`)) return;
          setField(s.id, x => { delete x.b8; if (x.obs) { const o = { ...x.obs }; delete o.comp; x.obs = o; } }); toast('Cleared'); }}>Clear</button>
        <span className="grow" /><button type="button" className="btn pri big" onClick={nextKid}>Next child →</button></div>
    </div>);
}

function result8(s: Student) {
  const c = comp(s);
  return c.recorded ? <span className={'pill ' + (c.complete ? 'ok' : '')}>{c.complete ? 'Complete' : `${c.marked} of 5 marked`}{c.level ? ` · Reader ${c.level}` : ''}</span>
    : <span className="pill wait">Not started</span>;
}
