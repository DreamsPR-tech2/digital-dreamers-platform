'use client';
/* Tomorrow (Nov 30): today's records → the DEPR standards → tomorrow's lesson, in three steps (lib/tomorrow.ts).
 *  1 What we collected today · 2 What it tells us, by DEPR standard · 3 Tomorrow: the class (one line per rule, each
 *  with its "because") and each child (reading level, focus with support, strengths). The lead can edit the class
 *  lines, save the plan on this device, and set up tomorrow's board. */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Shell, { isObserver, leadOnly } from '@/components/Shell';
import { C, comp, St, students, summary, useRuntime } from '@/lib/runtime';
import { type ClassLine, type TPlan } from '@/lib/tomorrow';
import { useTomorrow } from '@/lib/useTomorrow';
import { DEPR } from '@/lib/standards';
import { Avatar, Ico, LevelPill, toast } from '@/components/ui';

const KEY = (d: string) => `dreams-plan:v3:${d}`;
interface Saved { plan: TPlan; at: string; by: string }
const load = (d: string): Saved | null => { try { const s = JSON.parse(localStorage.getItem(KEY(d)) || 'null'); return s?.plan?.rows ? s : null; } catch { return null; } };
const SCOPE: Record<ClassLine['scope'], string> = { class: 'Whole class', group: 'Small group', same: 'Same as today' };

export default function Page() { const rt = useRuntime(); return <Shell tab="tomorrow">{rt.ready ? <Tomorrow /> : null}</Shell>; }

function Tomorrow() {
  const d = St().get(), c = C(), list = students(), sm = summary(), viewer = isObserver(), live = useTomorrow();
  const [saved, setSaved] = useState<Saved | null>(null), [edit, setEdit] = useState(false), [draft, setDraft] = useState<TPlan | null>(null);
  useEffect(() => { setSaved(load(d.session.date)); }, [d.session.date]);
  const P = draft || saved?.plan || live!;
  const here = list.filter(s => s.present !== false);
  const anything = list.some(s => s.present !== undefined) || sm.screened > 0;
  if (!anything) return (
    <div className="card pad stack" style={{ textAlign: 'center', alignItems: 'center' }}>
      <h2>Tomorrow’s plan</h2><p className="muted">Nothing is recorded for today yet. The plan is built from the initial screen, the comprehension check and the executive function check.</p>
      {viewer ? null : <Link href="/lesson/" className="btn red big"><Ico n="play" s={16} c="#fff" fill /> Start the lesson</Link>}</div>);

  const setLine = (i: number, text: string) => setDraft(p => { const q: TPlan = JSON.parse(JSON.stringify(p || P)); q.lines[i].text = text; return q; });
  const save = () => { const s: Saved = { plan: draft || P, at: new Date().toISOString(), by: St().me()?.name || '' };
    try { localStorage.setItem(KEY(d.session.date), JSON.stringify(s)); } catch { /* storage blocked */ } setSaved(s); setDraft(null); setEdit(false); toast('Plan saved on this iPad'); };
  const rebuild = () => { try { localStorage.removeItem(KEY(d.session.date)); } catch { /* ignore */ } setSaved(null); setDraft(null); toast('Rebuilt from the latest data'); };
  const B = P.board, bbName = c.brainBreaks.find((b: { id: string }) => b.id === B.bb)?.en;
  const applyBoard = () => {
    if (!leadOnly()) return;
    if (!confirm(`Set up the board for ${P.label}? It goes back to part 1 with today’s game and attendance cleared, then applies the four settings below.`)) return;
    const s = St().board; s.send('reset'); if (B.level) s.send('setLevel', B.level, 'tomorrow plan'); s.send('setBrainBreak', B.bb || '');
    s.send('setWord', B.word); s.send('setLetter', B.letter); s.send('goto', 1); toast('Board set up for tomorrow');
  };
  const partOf = (id: string) => c.boxes.find((b: { id: string }) => b.id === id) as { n: number; title: string; color: string } | undefined;
  const order = (l: ClassLine) => (partOf(l.part)?.n ?? 9);
  const lines = P.lines.map((l, i) => ({ l, i })).sort((a, b) => order(a.l) - order(b.l));
  const collected: [string, string][] = [
    ['Children here', `${here.length} of ${list.length}`], ['Initial screens', `${sm.screened} of ${here.length}`],
    ['Comprehension checks', `${here.filter(s => comp(s).complete).length} of ${here.length}`],
    ['STOPs marked', `${here.reduce((a, s) => a + (s.stop || []).filter(Boolean).length, 0)}`], ['Rechecks', `${sm.rechecked} of ${sm.recheck_count}`],
  ];
  const byId = Object.fromEntries(list.map(s => [s.id, s]));

  return (
    <div className="stack">
      <div className="hero">
        <div><div className="hk">Tomorrow · We Help! day 2</div><h1>{P.label}</h1>
          <p>Built from today’s records, step by step: what we collected → what it tells us about each DEPR standard → what changes tomorrow, for the class and for each child. Every change says why.</p>
          {saved ? <p className="small" style={{ marginTop: 8 }}>Saved {new Date(saved.at).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}{saved.by ? ' by ' + saved.by : ''}.</p> : <p className="small" style={{ marginTop: 8 }}>Draft: built automatically; review, edit and save.</p>}</div>
        {viewer ? null : <div className="row noprint" style={{ justifyContent: 'flex-end' }}>
          {edit ? <button className="btn white" type="button" onClick={() => { setDraft(null); setEdit(false); }}>Cancel</button> : <button className="btn white" type="button" onClick={() => setEdit(true)}>Edit</button>}
          <button className="btn red" type="button" onClick={save}>Save plan</button>
          <button className="btn white" type="button" onClick={() => window.print()}>Print</button>
          {saved && !edit ? <button className="btn white" type="button" onClick={rebuild}>Rebuild from latest data</button> : null}</div>}
      </div>

      <section className="card pad stack sm"><h2 className="stepttl"><i>1</i>What we collected today</h2>
        <div className="tstats">{collected.map(([k, v]) => <div key={k}><b>{v}</b><span>{k}</span></div>)}</div>
        <p className="tiny muted">Not scored (NS) and not administered never count. {P.stats.records} child-standard results came from these records.</p></section>

      <section className="card pad stack sm"><h2 className="stepttl"><i>2</i>What it tells us · by DEPR standard</h2>
        <p className="small muted">For each standard: children here who met it on their own, met it with support, or are not yet there. The same results as the Class page and the observer view.</p>
        <div className="tablewrap"><table className="res dtab"><tbody>{P.rows.map(r => { const ev = r.met + r.sup + r.not, tot = ev + r.none || 1;
          return <tr key={r.code}><td style={{ width: 110 }}><b className="dcode">{r.code}</b><span className="tiny muted" style={{ display: 'block' }}>{DEPR[r.code].level}</span></td>
            <td className="small">{DEPR[r.code].text}</td>
            <td className="dbar"><div className="dmeter" aria-hidden="true"><i className="met" style={{ width: (r.met / tot) * 100 + '%' }} /><i className="sup" style={{ width: (r.sup / tot) * 100 + '%' }} /><i className="not" style={{ width: (r.not / tot) * 100 + '%' }} /></div>
              <span className="tiny"><b>{r.met}</b> met · <b>{r.sup}</b> with support · <b>{r.not}</b> not yet{r.none ? <span className="muted"> · {r.none} no evidence</span> : null}</span></td></tr>; })}
          <tr><td><b className="dcode">Executive function</b><span className="tiny muted" style={{ display: 'block' }}>Self-regulation</span></td><td className="small">Stops on the cue in the game (no DEPR literacy standard).</td>
            <td className="tiny">{sm.stop_yes + sm.stop_no ? <><b>{sm.stop_yes}</b> of {sm.stop_yes + sm.stop_no} STOPs stopped ({sm.stop_percent}%)</> : <span className="muted">Nothing marked</span>}</td></tr>
        </tbody></table></div></section>

      <section className="card pad stack sm"><h2 className="stepttl"><i>3</i>Tomorrow · the class <span className="muted small">{P.stats.changes} change{P.stats.changes === 1 ? '' : 's'}</span></h2>
        <p className="small muted">The rule for each group of standards: half or more of the children with evidence “not yet” → a whole-class change; one or more → a small group; none → the part stays as it is.</p>
        <div className="stack sm">{lines.map(({ l, i }) => { const p = partOf(l.part);
          return <div key={l.id + i} className={'tline ' + l.scope}>
            <span className="tpart" style={{ ['--bc' as string]: p ? `var(--${p.color})` : 'var(--navy)' }}>{p ? <><i>{p.n}</i>{p.title}</> : 'Lesson'}</span>
            <div className="grow"><span className={'tscope ' + l.scope}>{SCOPE[l.scope]}</span>
              {edit ? <input type="text" value={l.text} onChange={e => setLine(i, e.target.value)} /> : <b className="ttext">{l.text}</b>}
              <span className="tbecause">Because: {l.because}</span></div>
            <span className="tcodes">{l.codes.map(cd => <span key={cd} className="pill" title={DEPR[cd]?.text}>{cd}</span>)}</span></div>; })}</div>
      </section>

      <section className="card pad stack sm"><div className="spread"><h3>Tomorrow’s board</h3>
        {viewer ? null : <button className="btn navy noprint" type="button" onClick={applyBoard}><Ico n="board" s={16} c="#fff" /> Set up tomorrow’s board</button>}</div>
        <div className="tstats four">{([['Reader', B.level ? `Level ${B.level}` : '–', P.boardWhy.level], ['Brain Break', bbName || 'Teacher picks', P.boardWhy.bb],
          ['Word wall starts on', c.words[B.word]?.en.toUpperCase(), P.boardWhy.word], ['Letters start on', `${c.letters[B.letter]?.L} · ${c.letters[B.letter]?.word}`, P.boardWhy.letter]] as [string, string, string][])
          .map(([k, v, why]) => <div key={k}><b>{v}</b><span>{k}</span><small>{why}</small></div>)}</div></section>

      <section className="card pad stack sm"><h2 className="stepttl"><i>3</i>Tomorrow · each child <span className="muted small">{P.stats.children} with a support of their own</span></h2>
        <div className="tkids">{list.map(s => { const k = P.kids[s.id]; if (!k) return null;
          return <div key={s.id} className={'card tkid' + (s.present === false ? ' away' : '')}>
            <div className="row" style={{ flexWrap: 'nowrap', gap: 8 }}><Avatar name={s.name} /><b className="grow" style={{ color: 'var(--navy)' }}>{byId[s.id].name}</b>{k.level ? <LevelPill L={k.level as 1 | 2 | 3} /> : <span className="pill wait">No level</span>}</div>
            {k.focus.length ? <div className="tsec"><small>Focus</small>{k.focus.map(f => <div key={f.code}><span className="pill re">{f.code}</span> {f.support}</div>)}</div> : null}
            {k.notes.map(n => <div key={n} className="small">• {n}</div>)}
            {k.strengths.length ? <div className="tsec"><small>Strengths</small><div>{k.strengths.map(cd => <span key={cd} className="pill ok" title={DEPR[cd]?.text}>{cd}</span>)}</div></div> : null}
            {!k.focus.length && !k.notes.length ? <span className="tiny muted">{k.strengths.length ? 'No focus needed: the class plan as it is.' : 'No evidence yet.'}</span> : null}
          </div>; })}</div>
      </section>
    </div>);
}
