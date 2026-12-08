'use client';
/* My class (Nov 30): the class's progress on the Puerto Rico Department of Education (DEPR) standards for this lesson,
 * the same ones the observer view lists (lib/standards.ts), from what the team records.
 *  1 By standard: for each standard, children here who met it, met it with support, are not yet there, or have no
 *    evidence. The kindergarten English Program, then Español and Social Studies.
 *  2 Each child: ✓ ◐ ○ for each standard (the reader level is placement only) and their initial screen. Tap a child to open
 *    their page (not for observers).
 *  3 How the lesson feeds the standards: which record counts toward which code.
 * A record is evidence on the lesson's tasks, not mastery of the standard. Observers can view this page. */
import { useRouter } from 'next/navigation';
import Shell, { isObserver } from '@/components/Shell';
import { result, students, useRuntime } from '@/lib/runtime';
import { DEPR, DEPR_CODES, SOURCE_DEPR, deprStatus, type DeprMark, type DeprResult } from '@/lib/standards';
import { useSettings } from '@/lib/settings';
import { Avatar, LevelPill } from '@/components/ui';

export default function Page() { const rt = useRuntime(); return <Shell tab="class">{rt.ready ? <Class /> : null}</Shell>; }

const ICON: Record<DeprMark, string> = { met: '✓', sup: '◐', not: '○' };
const WORD: Record<DeprMark, string> = { met: 'met', sup: 'with support', not: 'not yet' };
const G8 = DEPR_CODES.filter(c => DEPR[c].program === 'English'), K = DEPR_CODES.filter(c => DEPR[c].program !== 'English');
const SOURCE_NAME: Record<string, string> = {
  'item:3': 'Initial screen item 3 · receptive vocabulary', 'item:4': 'Initial screen item 4 · expressive vocabulary', 'item:5': 'Initial screen item 5 · two-step direction',
  'item:6': 'Initial screen item 6 · target sound /h/', 'item:7': 'Initial screen item 7 · anchor sentence “We help.”', 'item:8': 'Initial screen item 8 · sentence frame (bonus)',
  'comp:C0': 'Comprehension check · identifies a story character', 'comp:C1': 'Comprehension check · identifies the lost object', 'comp:C2': 'Comprehension check · recalls a story event',
  'comp:C3': 'Comprehension check · sequences story pictures', 'comp:C4': 'Comprehension check · communicates how someone helped', 'reader': 'Comprehension check · reader level',
  'obs:move': 'Class panel (By part) · Move together', 'obs:pep': 'Class panel (By part) · Learn with Pep', 'obs:sent': 'Class panel (By part) · Make Sentences', 'obs:close': 'Class panel (By part) · Closing',
  'obs:read': 'Class panel (By part) · Read together', 'obs:comp': 'Class panel (By part) · Comprehension',
};

function Cell({ r }: { r: DeprResult | undefined }) {
  if (!r) return <td className="dp none" title="No evidence yet">—</td>;
  return <td className={'dp ' + r.mark} title={`${WORD[r.mark]} · ${r.source}`}>{r.level ? `L${r.level}` : ICON[r.mark]}</td>;
}

function Class() {
  const router = useRouter(), list = students(), viewer = isObserver(), byPart = useSettings().byPart;
  const here = list.filter(s => s.present !== false);
  const rows = list.map(s => ({ s, st: deprStatus(s as never, { parts: byPart }), r: result(s) }));
  const count = (code: string) => { const n = { met: 0, sup: 0, not: 0, none: 0 };
    rows.filter(x => x.s.present !== false).forEach(x => { const m = x.st[code]?.mark; if (m) n[m]++; else n.none++; }); return n; };
  const open = (id: string) => { if (!viewer) router.push(`/child/?id=${id}`); };
  const sources = Object.entries(SOURCE_DEPR).filter(([k]) => byPart || !k.startsWith('obs:'));

  const ByStandard = ({ codes, title }: { codes: string[]; title: string }) => <>
    <tr className="dgroup"><th colSpan={3}>{title}</th></tr>
    {codes.map(code => { const n = count(code), tot = here.length || 1;
      return <tr key={code}><td><b className="dcode">{code}</b><span className="tiny muted" style={{ display: 'block' }}>DEPR {DEPR[code].program}</span></td>
        <td className="small">{DEPR[code].text}</td>
        <td className="dbar"><div className="dmeter" aria-hidden="true">
          <i className="met" style={{ width: (n.met / tot) * 100 + '%' }} /><i className="sup" style={{ width: (n.sup / tot) * 100 + '%' }} /><i className="not" style={{ width: (n.not / tot) * 100 + '%' }} /></div>
          <span className="tiny"><b>{n.met}</b> met · <b>{n.sup}</b> with support · <b>{n.not}</b> not yet{n.none ? <span className="muted"> · {n.none} no evidence</span> : null}</span></td></tr>; })}
  </>;

  return (
    <div className="stack">
      <div><h1 style={{ fontSize: '1.6em' }}>My class</h1>
        <p className="muted small" style={{ maxWidth: 920 }}>Progress on the Puerto Rico Department of Education (DEPR) standards for this lesson: the kindergarten English Program, then Español and Social Studies
          of the Dec 1 pilot, the same ones as the observer view. Built from what the team records; a record shows evidence on the lesson’s tasks, not mastery of the standard.</p></div>

      <div className="card pad stack sm">
        <div className="spread"><h3>By standard</h3><span className="tiny muted">{here.length} children here · ✓ met · ◐ with support · ○ not yet</span></div>
        <div className="tablewrap"><table className="res dtab"><tbody>
          <ByStandard codes={G8} title="English Program" />
          <ByStandard codes={K} title="Español and Social Studies" />
        </tbody></table></div>
      </div>

      <div className="card pad stack sm">
        <div className="spread"><h3>Each child</h3><span className="tiny muted">✓ met · ◐ with support · ○ not yet · — no evidence · L = reader level{viewer ? '' : ' · tap a child to open their page'}</span></div>
        <div style={{ overflowX: 'auto' }}><table className="b5grid dkids"><thead><tr><th>Child</th><th>Initial screen</th>
          {[...G8, ...K].map(code => <th key={code} title={DEPR[code].text}><span className={'dlv ' + (DEPR[code].program === 'English' ? 'g8' : 'k')}>{DEPR[code].program === 'English' ? 'EN' : DEPR[code].program === 'Español' ? 'ES' : 'SS'}</span>{code.replace(/^K\./, '')}</th>)}</tr></thead>
          <tbody>{rows.map(({ s, st, r }) => <tr key={s.id} className={s.present === false ? 'away' : ''} style={{ cursor: viewer ? 'default' : 'pointer' }} onClick={() => open(s.id)}>
            <td className="nm"><span className="row" style={{ gap: 8, flexWrap: 'nowrap' }}><Avatar name={s.name} /><span><b style={{ color: 'var(--navy)' }}>{s.name}</b>
              {s.present === false ? <span className="tiny muted" style={{ display: 'block' }}>not here</span> : null}</span></span></td>
            <td>{r.complete ? <span className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>{r.start_total !== null ? <span className="pill">{r.start_total}/9</span> : null}<LevelPill L={r.start_level} /></span> : <span className="pill wait">Not screened</span>}</td>
            {[...G8, ...K].map(code => <Cell key={code} r={st[code]} />)}</tr>)}</tbody></table></div>
      </div>

      <div className="card pad stack sm">
        <h3>How the lesson feeds the standards</h3>
        <p className="tiny muted">Recorded during the lesson; no separate test. Each record counts toward the standards the kindergarten master list assigns it. SEL and executive function (Go/Stop, Brain Break) are observations, recorded separately from these results.</p>
        <div className="tablewrap"><table className="res"><tbody>{sources.map(([k, codes]) => <tr key={k}><td className="small">{SOURCE_NAME[k] || k}</td>
          <td className="small">{codes.map(c => <span key={c} className="pill" title={DEPR[c].text} style={{ marginRight: 4 }}>{c}</span>)}</td></tr>)}</tbody></table></div>
      </div>
    </div>);
}
