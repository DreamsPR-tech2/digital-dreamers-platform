'use client';
/* Tomorrow's plan from the assessment engine (Dec 7, 2026): the safety net, the class, the changes the lead decides
 * on, the focus children, what waits and why, and each child's stage on each standard. Every line comes from
 * lib/engine/engine.ts and carries its numbers; nothing here decides anything. */
import { useState } from 'react';
import { DEPR } from '@/lib/standards';
import type { Row, Stage } from '@/lib/engine/engine';
import type { EngineView } from '@/lib/engine/useEngine';

const STAGE_PILL: Record<Stage, string> = { 'Not enough evidence': 'wait', 'Not yet': 'no', Acquiring: 're', Independent: 'ok', Generalized: 'ok', Maintained: 'ok' };
export const StagePill = ({ s }: { s: Stage }) => <span className={'pill ' + STAGE_PILL[s]}>{s}</span>;
const fmt = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const code = (c: string) => <b className="dcode" title={DEPR[c]?.text}>{c}</b>;
/** Board part ids (lib/big5 layout) as the board names them; other sources already carry a name. */
const PART_NAME: Record<string, string> = { intro: 'Intro', today: 'Today we will', ready: 'Brain Break', move: 'Move together', pep: 'Learn with Pep', sent: 'Make Sentences', read: 'Read together', comp: 'Comprehension', close: 'Closing' };
const ev = (s: string) => s.replace(/\bover 1 days\b/, 'over 1 day');
const partName = (p: string) => PART_NAME[p] || p;
/** No-response escalation (research synthesis, Dec 8): silence is never a miss; it changes how the child is asked. */
const REPROBE: Record<string, string> = { 'Re-probe': 'Re-probe in Spanish or by pointing, with a familiar adult', 'Access check': 'Access check in a focus slot (silent across languages and modes)' };

function Decide({ r, E, viewer }: { r: Row; E: EngineView; viewer: boolean }) {
  const opts = E.menuOptions(r), last = [...E.decisions].reverse().find(x => x.child === r.child && x.standard === r.standard && x.level === r.level && x.since === E.plan.tomorrow);
  const [pick, setPick] = useState(1);
  if (last) return <span className="tiny"><b>{last.decision === 'skip' ? 'Skipped' : last.decision === 'accept' ? 'Accepted' : `Option ${last.option}`}</b>{last.reason ? ` · “${last.reason}”` : ''}{last.by ? ` · ${last.by}` : ''}</span>;
  if (viewer) return null;
  return <span className="row noprint" style={{ gap: 6, flexWrap: 'wrap' }}>
    <button className="btn small" type="button" onClick={() => E.decide(r, 'accept', r.changeOption ? r.changeOption + 1 : 1, null)}>Accept</button>
    {opts.length > 1 ? <><select value={pick} onChange={e => setPick(+e.target.value)} aria-label="Menu option">{opts.map((o, i) => <option key={i} value={i + 1}>{i + 1}. {o}</option>)}</select>
      <button className="btn small white" type="button" onClick={() => E.decide(r, 'other option', pick, null)}>Use this option</button></> : null}
    <button className="btn small white" type="button" onClick={() => { const why = prompt('Why skip this change? (saved with the plan)'); if (why) E.decide(r, 'skip', null, why); }}>Skip…</button>
  </span>;
}

export default function EnginePlan({ E, viewer }: { E: EngineView; viewer: boolean }) {
  const P = E.plan, name = E.nameOf, S = E.config.settings;
  const bad = P.checks.filter(c => !c.ok);
  const changes = P.rows.filter(r => r.tomorrow === 'Change tomorrow');
  const waiting = P.rows.filter(r => r.tomorrow.startsWith('Wait'));
  const focus = P.children.filter(k => k.focus);
  const kids = [...new Set(P.rows.map(r => r.child))];
  const nextOption = (r: Row) => { const o = E.menuOptions(r); return r.changeCheck.startsWith('Not working') ? (o[(r.changeOption || 1)] || r.nextStep) : r.nextStep; };
  return (<>
    <section className="card pad stack sm"><div className="tiny muted">
      Built by the assessment engine from <b>{P.observations}</b> observations through {fmt(P.asOf)} · settings <b>{E.config.version}</b>{E.reviewed ? '' : ' (default, not yet reviewed by the experts)'}
      {E.unitMapMissing ? ' · no unit map yet: every standard with evidence is treated as taught tomorrow' : ''}
      {' · '}The same records always give the same plan.</div></section>

    <section className="card pad stack sm"><h2 className="stepttl"><i>2</i>Safety net <span className="muted small">{bad.length ? `${bad.length} of ${P.checks.length} rules need a look` : `all ${P.checks.length} rules hold`}</span></h2>
      {bad.length ? bad.map(c => <div key={c.id} className="tline group"><div className="grow"><b className="ttext">{c.rule.replace(/\bD\b/g, String(S.CoverageD)).replace(/\bW\b/g, String(S.WaitW))}</b><span className="tbecause">{c.problems} found</span></div></div>)
        : <p className="small muted">No child slipped through by these rules.</p>}
      {P.children.filter(k => k.dailyCoverage || k.access || k.wellbeing).map(k => <div key={k.child} className="small">• <b>{name(k.child)}</b>: {[k.dailyCoverage, k.access, k.wellbeing].filter(Boolean).join(' · ')}</div>)}
      {P.rows.filter(r => r.reprobe).map(r => <div key={'rp' + r.child + r.standard + r.level} className="small">• <b>{name(r.child)}</b> · {code(r.standard)}: {REPROBE[r.reprobe]} <span className="tiny muted">({r.nrLookback} no responses in the last {S.AccessDays} school days; never counted as misses)</span></div>)}
    </section>

    <section className="card pad stack sm"><h2 className="stepttl"><i>3</i>The class</h2>
      <p className="small muted">How many children are at each stage, at each child’s current level. A class change comes only from today’s whole-class scan; individual changes never wait for it.</p>
      <div className="tablewrap"><table className="res"><thead><tr><th>Standard</th><th>Not enough evidence</th><th>Not yet</th><th>Acquiring</th><th>Independent</th><th>Generalized</th><th>Maintained</th><th>Class decision</th></tr></thead>
        <tbody>{P.classLines.map(c => <tr key={c.standard}><td>{code(c.standard)}</td>{(['Not enough evidence', 'Not yet', 'Acquiring', 'Independent', 'Generalized', 'Maintained'] as Stage[]).map(s => <td key={s} className="n">{c.counts[s] || ''}</td>)}<td className="small">{c.decision}</td></tr>)}</tbody></table></div>
    </section>

    <section className="card pad stack sm"><h2 className="stepttl"><i>4</i>Changes tomorrow <span className="muted small">{changes.length} of up to {S.ChangesPerDay} a day</span></h2>
      {changes.length ? changes.map(r => <div key={r.child + r.standard + r.level} className="tline class"><div className="grow">
        <span className="tscope class">{name(r.child)} · {r.standard} · level {r.level}</span>
        <b className="ttext">{nextOption(r)}{r.lowData ? <span className="pill wait" style={{ marginLeft: 8 }}>low data</span> : null}</b>
        <span className="tbecause"><b>Rule:</b> {r.rule}. <b>Data:</b> {ev(r.evidence)}{r.lastMissPart ? `; latest miss in ${partName(r.lastMissPart)}${r.lastMissReason ? ` (${r.lastMissReason})` : ''}` : ''}. {r.why}</span>
        <Decide r={r} E={E} viewer={viewer} /></div></div>) : <p className="small muted">No lesson changes: no child is at Not yet at a level taught tomorrow.</p>}
    </section>

    <section className="card pad stack sm"><h2 className="stepttl"><i>5</i>Focus children <span className="muted small">{focus.length} of {S.FocusSlots} slots</span></h2>
      <p className="small muted">Checked closely tomorrow, on top of the exit ticket. The child with the most urgent check goes first.</p>
      <div className="tkids">{focus.sort((a, b) => a.focusRank! - b.focusRank!).map(k => <div key={k.child} className="card tkid">
        <b style={{ color: 'var(--navy)' }}>{k.focusRank}. {name(k.child)}</b>
        {P.rows.filter(r => r.child === k.child && r.action === 'Check').map(r => <div key={r.standard + r.level} className="small">{code(r.standard)} L{r.level}: {r.nextStep}{r.reprobe ? ` · ${REPROBE[r.reprobe]}` : ''} <span className="tiny muted">({r.rule}{r.lowData ? '; low data' : ''})</span></div>)}</div>)}</div>
    </section>

    {waiting.length ? <section className="card pad stack sm"><h2 className="stepttl"><i>6</i>Waiting <span className="muted small">{waiting.length}</span></h2>
      {waiting.map(r => <div key={r.child + r.standard + r.level} className="small">• <b>{name(r.child)}</b> · {code(r.standard)} L{r.level}: {r.tomorrow}. <span className="muted">{r.stage}{r.watch ? ', Watch' : ''}.</span></div>)}
      <p className="tiny muted">Nothing that waits is dropped: it is listed here every day until it runs.</p></section> : null}

    <section className="card pad stack sm"><h2 className="stepttl"><i>7</i>Each child</h2>
      <div className="tkids">{kids.map(k => <div key={k} className="card tkid"><b style={{ color: 'var(--navy)' }}>{name(k)}</b>
        {P.rows.filter(r => r.child === k && r.current).map(r => <div key={r.standard} className="tsec"><small>{r.standard} · level {r.level}</small>
          <div><StagePill s={r.stage} />{r.watch ? <> <span className="pill re">Watch</span></> : null}{r.promptDependent ? <> <span className="pill re" title={`Right with help ${Math.round((r.supportedShare || 0) * 100)}% of the time, rarely without it`}>Needs help to answer</span></> : null}{r.reprobe ? <> <span className="pill wait">{r.reprobe}</span></> : null} <span className="tiny muted">{ev(r.evidence)}</span></div></div>)}</div>)}</div>
    </section>
  </>);
}

/** Results: what today's evidence changed. Each child's stage as of the last school day vs. today, by the same
 * engine and settings, plus today's evidence by lesson part. Only new observations can move a stage. */
export function StageChanges({ E }: { E: EngineView }) {
  const P = E.plan, Y = E.yesterday, name = E.nameOf;
  const before = new Map((Y?.rows || []).map(r => [`${r.child}|${r.standard}|${r.level}`, r]));
  // A stage change is a row whose stage differs from the last school day. A row seen for the first time counts only
  // when it already has a stage: "new → Not enough evidence" is first evidence, not a change.
  const fresh = P.rows.filter(r => !before.has(`${r.child}|${r.standard}|${r.level}`) && r.n > 0);
  const moved = P.rows.filter(r => { const b = before.get(`${r.child}|${r.standard}|${r.level}`); return b ? b.stage !== r.stage : r.n > 0 && r.stage !== 'Not enough evidence'; });
  const firstOnly = fresh.filter(r => r.stage === 'Not enough evidence');
  const parts = new Map<string, number>(); E.today.forEach(o => { const p = PART_NAME[o.part] || o.part; parts.set(p, (parts.get(p) || 0) + 1); });
  return <div className="card pad stack sm"><h3>What today changed · assessment engine</h3>
    <p className="small"><b>Evidence today:</b> {E.today.length ? [...parts].map(([p, n]) => `${p} ${n}`).join(' · ') : 'none recorded yet'}</p>
    {moved.length ? moved.map(r => { const b = before.get(`${r.child}|${r.standard}|${r.level}`);
      return <div key={r.child + r.standard + r.level} className="small">• <b>{name(r.child)}</b> · {code(r.standard)} L{r.level}: {b ? <StagePill s={b.stage} /> : <span className="pill wait">new</span>} → <StagePill s={r.stage} /> <span className="tiny muted">{ev(r.evidence)}</span></div>; })
      : <p className="small muted">No stage changed today.</p>}
    {firstOnly.length ? <p className="small muted">First evidence, no stage yet: {firstOnly.length} child × standard {firstOnly.length === 1 ? 'pair' : 'pairs'} across {new Set(firstOnly.map(r => r.child)).size} children. A stage needs at least {E.config.settings.MinEvidence} scored answers, and Independent also needs {E.config.settings.MinDays} school days; each child’s counts are on Tomorrow.</p> : null}
    <p className="tiny muted">Same engine and settings ({E.config.version}) run as of the last school day and as of today.{Y ? '' : ' Today is the first day recorded on this device.'}</p></div>;
}
