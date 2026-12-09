'use client';
/* My class (Nov 30; Dec 8 on the engine's stages): the class's progress on this unit's skills, in the same words as
 * Lesson, Results and Tomorrow (components/EnginePlan.tsx):
 *  1 By skill: for each skill, grouped by area, how many children here are at each stage (No stage yet, Not yet,
 *    Acquiring, Independent and up). Skills with no records yet are listed as such.
 *  2 Each child, skill by skill: the same chart as Results; tap a cell for the answers behind it.
 *  3 How the lesson feeds the skills: which record counts toward which skill.
 * Stages come from the assessment engine (lib/engine/), never from a single record. Observers can view this page. */
import Shell from '@/components/Shell';
import { useRuntime } from '@/lib/runtime';
import { DEPR, DEPR_CODES, SOURCE_DEPR, areaName, byArea, stdName } from '@/lib/standards';
import { useSettings } from '@/lib/settings';
import { useEngine } from '@/lib/engine/useEngine';
import { EachChild, measureName } from '@/components/EnginePlan';
import type { Stage } from '@/lib/engine/engine';

export default function Page() { const rt = useRuntime(); return <Shell tab="class">{rt.ready ? <Class /> : null}</Shell>; }

/** The bar's four bands, in the stage words every page uses. Independent, Generalized and Maintained share one band. */
const BANDS: { id: string; name: string; stages: Stage[] }[] = [
  { id: 'ny', name: 'Not yet', stages: ['Not yet'] },
  { id: 'acq', name: 'Acquiring', stages: ['Acquiring'] },
  { id: 'ind', name: 'Independent or higher', stages: ['Independent', 'Generalized', 'Maintained'] },
  { id: 'none', name: 'No stage yet', stages: ['Not enough evidence'] },
];

function Class() {
  const byPart = useSettings().byPart, E = useEngine();
  const cur = E ? E.plan.rows.filter(r => r.current) : [];
  const kids = E ? [...new Set(E.plan.rows.map(r => r.child))] : [];
  const sources = Object.entries(SOURCE_DEPR).map(([k, codes]) => [k, codes.filter(c => DEPR_CODES.includes(c))] as const)
    .filter(([k, codes]) => codes.length && (byPart || !k.startsWith('obs:')));
  const tag = (c: string) => <span className="std" title={`${c} · ${DEPR[c]?.text ?? ''}`}><b>{stdName(c)}</b> <small className="dcode">{c}</small></span>;

  return (
    <div className="stack">
      <div><h1 style={{ fontSize: '1.6em' }}>My class</h1>
        <p className="muted small" style={{ maxWidth: 920 }}>Where the class is on this unit’s skills (DEPR kindergarten standards), in the same stages as Results and Tomorrow:
          No stage yet, Not yet, Acquiring, then Independent and up. A stage comes from every answer recorded so far, never from one.</p></div>

      <div className="card pad stack sm">
        <div className="spread"><h3>By skill</h3><span className="tiny muted">{kids.length} children · {BANDS.map(b => <span key={b.id} className="cband"><i className={'cb ' + b.id} />{b.name}</span>)}</span></div>
        <div className="tablewrap"><table className="res dtab"><tbody>
          {byArea(DEPR_CODES).map(([area, codes]) => [
            <tr key={'g' + area} className="dgroup"><th colSpan={2}>{areaName(area)}</th></tr>,
            ...codes.map(code => { const rs = cur.filter(r => r.standard === code);
              const n = BANDS.map(b => rs.filter(r => b.stages.includes(r.stage)).length), tot = kids.length || 1;
              return <tr key={code}><td>{tag(code)}<span className="tiny muted" style={{ display: 'block' }}>{DEPR[code].text}</span></td>
                <td className="dbar">{rs.length ? <><div className="dmeter" aria-hidden="true">{BANDS.slice(0, 3).map((b, i) => <i key={b.id} className={'cb ' + b.id} style={{ width: (n[i] / tot) * 100 + '%' }} />)}</div>
                  <span className="tiny">{BANDS.map((b, i) => n[i] ? <span key={b.id}>{i && BANDS.slice(0, i).some((_, j) => n[j]) ? ' · ' : ''}<b>{n[i]}</b> {b.name.toLowerCase()}</span> : null)}</span></>
                  : <span className="tiny muted">No records yet</span>}</td></tr>; })])}
        </tbody></table></div>
      </div>

      {E ? <EachChild E={E} /> : null}

      <div className="card pad stack sm">
        <h3>How the lesson feeds the skills</h3>
        <p className="tiny muted">Recorded during the lesson; no separate test. Each record counts toward the skills the kindergarten master list assigns it. SEL and executive function (Go/Stop, Brain Break) are observations, recorded apart from the skills.</p>
        <div className="tablewrap"><table className="res"><tbody>{sources.map(([k, codes]) => <tr key={k}><td className="small">{measureName(k)}</td>
          <td className="small">{codes.map(c => <span key={c} style={{ marginRight: 10 }}>{tag(c)}</span>)}</td></tr>)}</tbody></table></div>
      </div>
    </div>);
}
