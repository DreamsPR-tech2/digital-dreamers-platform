'use client';
/* Tomorrow's plan from the assessment engine (Dec 7, 2026), as instructions (Dec 8): the focus children and when to
 * check them, then the lesson part by part (board settings, reteach or small group, checks, each child's change to
 * accept or skip, and groups from each child's stage). The numbers sit folded away under "The data behind this plan".
 * The safety net card and the per-child stage grid left the page Dec 8; the nightly checks still run in the engine. Every line comes from
 * lib/engine/engine.ts and carries its numbers; nothing here decides anything. */
import { useState } from 'react';
import { DEPR, PART_DEPR, areaName, byArea, stdName } from '@/lib/standards';
import { C } from '@/lib/runtime';
import type { Outcome, Row, Stage } from '@/lib/engine/engine';
import type { EngineView } from '@/lib/engine/useEngine';

const STAGE_PILL: Record<Stage, string> = { 'Not enough evidence': 'wait', 'Not yet': 'no', Acquiring: 're', Independent: 'ok', Generalized: 'ok', Maintained: 'ok' };
/** A stage as every page says it (Dec 8): the engine's "Not enough evidence" reads "No stage yet" (the stage is unchanged). */
export const stageName = (s: Stage) => (s === 'Not enough evidence' ? 'No stage yet' : s);
export const StagePill = ({ s }: { s: Stage; short?: boolean }) => <span className={'pill ' + STAGE_PILL[s]} title={s === 'Not enough evidence' ? 'No stage yet: fewer than 3 scored answers' : undefined}>{stageName(s)}</span>;
const fmt = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
/** A standard as people read it: its plain name, with the DEPR code small beside it and the full wording on hover. */
const code = (c: string) => <span className="std" title={`${c} · ${DEPR[c]?.text ?? ''}`}><b>{stdName(c)}</b> <small className="dcode">{c}</small></span>;
const lvl = (n: number) => (n > 1 ? ` · level ${n}` : '');
/** The kind of focus check, in two words, for the dropdown's closed line. */
const checkKind = (r: Row) => r.reprobe === 'Access check' ? 'Access check' : r.reprobe ? 'Re-probe' : r.watch ? 'Watch' : r.coverage === 'No scored evidence' ? 'First check'
  : r.coverage === 'Overdue' ? 'Overdue' : r.stage === 'Independent' ? 'New materials' : r.stage === 'Generalized' ? 'Retention' : 'Check';
const STAGES6: Stage[] = ['Not enough evidence', 'Not yet', 'Acquiring', 'Independent', 'Generalized', 'Maintained'];
/** Board part ids (lib/big5 layout) as the board names them; other sources already carry a name. */
const PART_NAME: Record<string, string> = { intro: 'Intro', today: 'Today we will', ready: 'Brain Break', move: 'Move together', pep: 'Learn with Pep', sent: 'Make Sentences', read: 'Read together', comp: 'Comprehension', close: 'Closing' };
/** The engine's evidence line in the shared words: an answer is on their own, with help, missed. */
export const ev = (s: string) => s.replace(/\bover 1 days\b/, 'over 1 day').replace(/\bindependent\b/g, 'on their own').replace(/\bwith support\b/g, 'with help');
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

/** Where in the lesson a skill is taught and checked: the board part whose class-panel question gives evidence for it.
 * Skills no part asks about (screen items, the comprehension check) are checked one-on-one. */
const ONE = 'one';
const partOf = (std: string) => Object.keys(PART_DEPR).find(p => PART_DEPR[p].includes(std)) || ONE;
/** How to check each skill in a sentence: the question the record that gives its evidence asks (SOURCE_DEPR). */
const ASK: Record<string, string> = {
  'K.LS.1.1b': 'give a two-step direction (go to the place, then do its action) and watch for both steps',
  'K.LS.3.1': 'show a Power Word picture and ask them to say or sign the word',
  'K.LS.4.1': 'name an action and have them point to its picture',
  'K.FS.2.1': 'say “help” and ask what sound it starts with, with the print out of view',
  'K.FS.3.1a': 'show a letter and ask for its sound',
  'K.LS.5.1a': 'ask them to finish “I see a ___” with a helper card',
  'K.R.3.1L': 'ask who helped, where they met and what happened',
  'K.LS.7.1a': 'hand them the three story pictures to put in order: first, next, last',
  'K.CC.3.1': 'ask what a helper in the story does for their job',
  'K.LA.6.1': 'ask them to use a Power Word to tell how someone helped',
};
const askFor = (std: string) => ASK[std] || `check ${stdName(std).toLowerCase()}`;
/** Groups for a part, from each child's stage on the part's skill (current level). */
const GROUPS: { id: string; name: string; how: string; stages: Stage[]; pill: string }[] = [
  { id: 'support', name: 'Extra support', how: 'Seat near you. Model first, then give a choice of two or the point option before asking them to say it.', stages: ['Not yet'], pill: 'no' },
  { id: 'practice', name: 'Practicing', how: 'Ask them right after the model, while it is fresh.', stages: ['Acquiring'], pill: 're' },
  { id: 'ready', name: 'Ready for more', how: 'Ask them first, and have them model for a partner.', stages: ['Independent', 'Generalized', 'Maintained'], pill: 'ok' },
  { id: 'new', name: 'No stage yet', how: 'Listen for one answer from each.', stages: ['Not enough evidence'], pill: 'wait' },
];

/** Tomorrow (Dec 8): what the teacher does, part by part. Who to focus on and when, which groups to use, any whole-class
 * or small-group reteach, and each child's lesson change to accept or skip. The data behind it is folded away below. */
export default function EnginePlan({ E, viewer, boardNote = {}, collected }: { E: EngineView; viewer: boolean; boardNote?: Record<string, string>; collected?: React.ReactNode }) {
  const P = E.plan, name = E.nameOf, S = E.config.settings, c = C();
  const boxes = c.boxes as { id: string; n: number; title: string; es: string; color: string }[];
  const changes = P.rows.filter(r => r.tomorrow === 'Change tomorrow');
  const waiting = P.rows.filter(r => r.tomorrow.startsWith('Wait'));
  const focus = P.children.filter(k => k.focus).sort((a, b) => a.focusRank! - b.focusRank!);
  const checks = P.rows.filter(r => r.action === 'Check' && focus.some(k => k.child === r.child));
  const here = new Set(P.children.filter(k => k.present).map(k => k.child));
  const nextOption = (r: Row) => { const o = E.menuOptions(r); return r.changeCheck.startsWith('Not working') ? (o[(r.changeOption || 1)] || r.nextStep) : r.nextStep; };
  const partTitle = (p: string) => p === ONE ? 'One-on-one, any time' : boxes.find(b => b.id === p)?.title || p;
  const changePart = (r: Row) => (r.lastMissPart && PART_DEPR[r.lastMissPart] ? r.lastMissPart : partOf(r.standard));
  const names = (xs: string[]) => xs.map(name).join(', ');

  const parts = [...boxes.map(b => b.id), ONE].map(p => {
    const stds = p === ONE ? [] : PART_DEPR[p] || [];
    const classMoves = P.classLines.filter(l => stds.includes(l.standard) && l.taughtTomorrow && /reteach|Small group/i.test(l.decision)).map(l => {
      const ny = P.rows.filter(r => r.standard === l.standard && r.current && r.stage === 'Not yet').map(r => r.child);
      return /reteach/i.test(l.decision)
        ? { key: l.standard, text: `Reteach ${stdName(l.standard)} to the whole class before moving on`, why: l.decision }
        : { key: l.standard, text: `Pull a small group for ${stdName(l.standard)}: ${names(ny)}`, why: l.decision };
    });
    const groups: { id: string; name: string; how: string; pill: string; kids: string[] }[] = stds.slice(0, 1).flatMap(std => GROUPS.map(g => ({ ...g, std,
      kids: P.rows.filter(r => r.standard === std && r.current && g.stages.includes(r.stage) && (here.size ? here.has(r.child) || !P.children.find(k => k.child === r.child) : true)).map(r => r.child) })).filter(g => g.kids.length));
    if (groups.length < 2) groups.length = 0;   // everyone in one group: nothing to arrange
    const mineChecks = checks.filter(r => partOf(r.standard) === p).sort((a, b) => (focus.find(k => k.child === a.child)!.focusRank! - focus.find(k => k.child === b.child)!.focusRank!));
    const mineChanges = changes.filter(r => changePart(r) === p);
    return { p, stds, classMoves, groups, mineChecks, mineChanges, note: boardNote[p] };
  }).filter(x => x.note || x.classMoves.length || x.mineChecks.length || x.mineChanges.length || x.groups.length);

  const box = (p: string) => boxes.find(b => b.id === p);
  return (<>
    <section className="card pad stack sm"><h2 className="stepttl"><i>2</i>Your focus children <span className="muted small">{focus.length} of {S.FocusSlots}</span></h2>
      <p className="small muted">Watch these children closely tomorrow, on top of the exit ticket. Each is checked in the part named, so you only need to remember who and when.</p>
      {focus.length ? <ol className="rfocus">{focus.map(k => { const mine = checks.filter(r => r.child === k.child);
        const order = [...boxes.map(b => b.id), ONE], when = [...new Set(mine.map(r => partOf(r.standard)))].sort((a, b) => order.indexOf(a) - order.indexOf(b));
        return <li key={k.child}><b>{name(k.child)}</b><span>{when.map(p => { const b = box(p);
          return <span key={p} className="rpart" style={b ? { ['--bc' as string]: `var(--${b.color})` } : undefined}>{b ? <em>{b.n}</em> : null}{partTitle(p)}
            <small> · {mine.filter(r => partOf(r.standard) === p).map(r => stdName(r.standard)).join(', ')}</small></span>; })}</span></li>; })}</ol>
        : <p className="small muted">No focus children tomorrow.</p>}
    </section>

    <section className="card pad stack sm"><h2 className="stepttl"><i>3</i>Part by part</h2>
      <p className="small muted">Only the parts where something changes or someone needs watching. Every other part runs as usual.</p>
      {parts.map(x => { const b = box(x.p);
        return <div key={x.p} className="rstep" style={{ ['--bc' as string]: b ? `var(--${b.color})` : 'var(--ink-3)' }}>
          <div className="rhead"><span className="rn">{b ? b.n : '·'}</span><h3>{partTitle(x.p)}</h3>{x.stds.length ? <span className="tiny muted">{x.stds.map(stdName).join(', ')}</span> : null}</div>
          {x.note ? <p className="small"><b>Board:</b> {x.note}</p> : null}
          {x.classMoves.map(m => <div key={m.key} className="rdo"><b>{m.text}.</b> <span className="tiny muted">{m.why}.</span></div>)}
          {x.mineChecks.length ? <div className="rdo"><b>Check</b><ul>{[...new Set(x.mineChecks.map(r => r.standard))].map(std => { const rs = x.mineChecks.filter(r => r.standard === std);
            const extra = rs.filter(r => r.reprobe || /response mode/.test(r.nextStep));
            return <li key={std}><b>{names(rs.map(r => r.child))}</b> · {stdName(std)}: {askFor(std)}.
              {extra.map(r => <span key={r.child} className="small"> {name(r.child)}: {r.reprobe ? REPROBE[r.reprobe].toLowerCase() : 'use their response mode (point, sign or AAC)'}.</span>)}</li>; })}</ul></div> : null}
          {x.mineChanges.map(r => <div key={r.child + r.standard + r.level} className="rdo rchange">
            <b>Change for {name(r.child)}:</b> {nextOption(r)}. <span className="tiny muted">{stdName(r.standard)}{lvl(r.level)} · {r.rule}.</span>
            <div><Decide r={r} E={E} viewer={viewer} /></div></div>)}
          {x.groups.length ? <div className="rgroups">{x.groups.map(g => <div key={g.id} className="rgroup"><span className={'pill ' + g.pill}>{g.name} · {g.kids.length}</span>
            <span className="small"><b>{names(g.kids)}</b></span><span className="tiny muted">{g.how}</span></div>)}</div> : null}
        </div>; })}
    </section>

    <details className="card pad stack sm rdata"><summary><b>The data behind this plan</b> <span className="tiny muted">what we collected, each skill by stage, what is waiting</span></summary>
      <div className="tiny muted">
        Built by the assessment engine from <b>{P.observations}</b> observations through {fmt(P.asOf)} · settings <b>{E.config.version}</b>{E.reviewed ? '' : ' (default, not yet reviewed by the experts)'}
        {E.unitMapMissing ? ' · no unit map yet: every standard with evidence is treated as taught tomorrow' : ''} · The same records always give the same plan.</div>
      {collected}
      <h3>The class, by skill</h3>
      <div className="tablewrap"><table className="res"><thead><tr><th>Skill</th><th>No stage yet</th><th>Not yet</th><th>Acquiring</th><th>Independent</th><th>Generalized</th><th>Maintained</th><th>Class decision</th></tr></thead>
        <tbody>{byArea(P.classLines.map(l => l.standard)).map(([area, codes]) => [
          <tr key={'g' + area} className="grp"><td colSpan={8}>{areaName(area)}</td></tr>,
          ...codes.map(std => { const l = P.classLines.find(x => x.standard === std)!;
            return <tr key={std}><td>{code(std)}</td>{STAGES6.map(s => <td key={s} className="n">{l.counts[s] || ''}</td>)}<td className="small">{l.decision}</td></tr>; })])}</tbody></table></div>
      {waiting.length ? <><h3>Waiting <span className="muted small">{waiting.length}</span></h3>
        {[...new Set(waiting.map(r => r.child + '\u0000' + r.tomorrow))].map(k => { const [child, why] = k.split('\u0000'), rs = waiting.filter(r => r.child === child && r.tomorrow === why);
          return <div key={k} className="small">• <b>{name(child)}</b> <span className="muted">({why.replace(/^Wait(s|ing): /, '').toLowerCase()})</span>: {rs.map((r, i) => <span key={r.standard + r.level} title={`${r.standard} · ${r.stage}${r.watch ? ', Watch' : ''}`}>{i ? ', ' : ''}{stdName(r.standard)}{lvl(r.level)}</span>)}</div>; })}
        <p className="tiny muted">Nothing that waits is dropped: it is listed here every day until it runs.</p></> : null}
    </details>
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
    {moved.length ? byArea([...new Set(moved.map(r => r.standard))]).map(([area, codes]) => <div key={area} style={{ display: 'grid', gap: 2 }}><b className="small" style={{ color: 'var(--navy)' }}>{areaName(area)}</b>
      {codes.map(std => { const rs = moved.filter(r => r.standard === std), from = (r: typeof rs[number]) => before.get(`${r.child}|${r.standard}|${r.level}`)?.stage ?? 'new';
        const moves = [...new Set(rs.map(r => from(r) + '>' + r.stage))];
        return <div key={std} className="small"><span className="std" title={`${std} · ${DEPR[std]?.text ?? ''}`}><b>{stdName(std)}</b></span>
          {moves.map(m => { const [a, z] = m.split('>'), who = rs.filter(r => from(r) + '>' + r.stage === m);
            return <div key={m} style={{ paddingLeft: 12 }}>{a === 'new' ? <span className="pill wait">new</span> : <StagePill s={a as Stage} short />} → <StagePill s={z as Stage} short /> {who.map((r, i) => <span key={r.child + r.level} title={ev(r.evidence)}>{i ? ', ' : ''}{name(r.child)}{lvl(r.level)}</span>)} <span className="tiny muted">({who.length})</span></div>; })}</div>; })}</div>)
      : <p className="small muted">No stage changed today.</p>}
    {moved.length ? <p className="tiny muted">Hover a child for the answers behind the change, or a skill for its DEPR code.</p> : null}
    {firstOnly.length ? <p className="small muted">First evidence, no stage yet: {firstOnly.length} child × skill {firstOnly.length === 1 ? 'pair' : 'pairs'} across {new Set(firstOnly.map(r => r.child)).size} children. A stage needs at least {E.config.settings.MinEvidence} scored answers, and Independent also needs {E.config.settings.MinDays} school days. Tap a cell in Each child, skill by skill for the answers so far.</p> : null}
    <p className="tiny muted">Same engine and settings ({E.config.version}) run as of the last school day and as of today.{Y ? '' : ' Today is the first day recorded on this device.'}</p></div>;
}

/** A cell's stage in a word or two, so eight children fit across. Not enough evidence is a dash. */
const CELL: Record<Stage, string> = { 'Not enough evidence': '–', 'Not yet': 'Not yet', Acquiring: 'Acquiring', Independent: 'Independent', Generalized: 'Generalized', Maintained: 'Maintained' };
const flagsOf = (r: Row) => [r.watch ? 'Watch: the last 2 scored answers were misses' : '', r.promptDependent ? `Needs help to answer: right with help ${Math.round((r.supportedShare || 0) * 100)}% of the time, rarely without it` : '',
  r.reprobe ? REPROBE[r.reprobe] : ''].filter(Boolean);

/** Where an answer came from, in the words a teacher uses (measure = the record source from lib/engine/fromRecords.ts). */
const MEASURE: Record<string, string> = {
  'item:3': 'Initial screen · points to the action pictures', 'item:4': 'Initial screen · says words from pictures', 'item:5': 'Initial screen · touches HELP, then gives STOP',
  'item:6': 'Initial screen · first sound /h/ in “help”', 'item:7': 'Initial screen · says “We help.”', 'item:8': 'Initial screen · “I see a ___”',
  'obs:pep-words': 'Learn with Pep · Power Words', 'obs:pep-letters': 'Learn with Pep · letter sounds', 'obs:close': 'Closing · exit ticket',
  'comp:C0': 'Comprehension check · names a story character', 'comp:C1': 'Comprehension check · names who or what is missing', 'comp:C2': 'Comprehension check · recalls a story event',
  'comp:C3': 'Comprehension check · puts the story pictures in order', 'comp:C4': 'Comprehension check · tells how someone helped', reader: 'Reader level placement',
};
const OBS_ASK: Record<string, string> = { move: 'go to the place, then do its action', pep: 'say the Power Word', sent: 'make a sentence with the frame', read: 'who helps, where, what happens', comp: 'put the story pictures in order' };
// comprehension items in the active story's words (Dec 12: kindergarten C1 is who the boy is looking for)
export const measureName = (m: string) => (m.startsWith('comp:') && C().comp?.itemLabels?.[m.slice(5)] ? `Comprehension check · ${C().comp.itemLabels[m.slice(5)].replace(/^./, (x: string) => x.toLowerCase())}` : '') || MEASURE[m] || (m.startsWith('obs:') ? `${partName(m.slice(4))} · class panel${OBS_ASK[m.slice(4)] ? ` (${OBS_ASK[m.slice(4)]})` : ''}` : m);
/** One answer, as the Lesson page's class panel marks it (components/ClassPulse.tsx). */
export const OUTCOME: Record<Outcome, string> = { Independent: 'On their own', 'With support': 'With help', Miss: 'Missed', 'No response': 'No response (never counted as a miss)',
  'Seen correct': 'Seen right (class scan)', 'Seen wrong': 'Seen wrong (class scan)', 'No card': 'No card (class scan)' };
const OUT_PILL: Record<Outcome, string> = { Independent: 'ok', 'With support': 're', Miss: 'no', 'No response': 'wait', 'Seen correct': 'ok', 'Seen wrong': 'no', 'No card': 'wait' };
const day = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

/** Each child, skill by skill (Results, Dec 8): skills down the left, grouped by area, and a column per child. Each cell
 * is that child's stage at their current level; ! marks a flag. Tap a cell for every answer behind it, newest first:
 * the day, where in the lesson or which check, and what happened. */
export function EachChild({ E }: { E: EngineView }) {
  const P = E.plan, name = E.nameOf;
  const [sel, setSel] = useState<{ child: string; std: string } | null>(null);
  const cur = P.rows.filter(r => r.current);
  const kids = [...new Set(P.rows.map(r => r.child))];
  const at = (child: string, std: string) => cur.find(r => r.child === child && r.standard === std);
  const stds = [...new Set(cur.map(r => r.standard))];
  const r = sel ? at(sel.child, sel.std) : undefined, flags = r ? flagsOf(r) : [];
  const answers = r ? E.input.obs.filter(o => o.child === r.child && o.standard === r.standard && o.level === r.level && o.date <= P.asOf).sort((a, b) => b.date.localeCompare(a.date) || b.seq - a.seq) : [];
  return <div className="card pad stack sm"><h3>Each child, skill by skill</h3>
    <p className="small muted">Each child’s stage on each skill, at their current level. – means no stage yet (fewer than 3 scored answers); <b>!</b> marks a flag. Tap a cell for every answer behind it.</p>
    <div className="tablewrap"><table className="res kidgrid"><thead><tr><th>Skill</th>{kids.map(k => <th key={k}>{name(k)}</th>)}</tr></thead>
      <tbody>{byArea(stds).map(([area, codes]) => [
        <tr key={'g' + area} className="grp"><td colSpan={kids.length + 1}>{areaName(area)}</td></tr>,
        ...codes.map(std => <tr key={std}><td>{code(std)}</td>{kids.map(k => { const x = at(k, std);
          if (!x) return <td key={k} />;
          const f = flagsOf(x), on = sel?.child === k && sel?.std === std;
          return <td key={k}><button type="button" className={'kcell pill ' + STAGE_PILL[x.stage] + (on ? ' on' : '')} aria-pressed={on} aria-expanded={on}
            title={`${name(k)} · ${stdName(std)}${lvl(x.level)}: ${stageName(x.stage)}${f.length ? ' · ' + f.join(' · ') : ''}`}
            onClick={() => setSel(on ? null : { child: k, std })}>{CELL[x.stage]}{x.level > 1 ? <small> L{x.level}</small> : null}{f.length ? <b className="kflag">!</b> : null}</button></td>; })}</tr>)])}</tbody></table></div>
    {r ? <div className="kdetail">
      <div className="spread"><b>{name(r.child)} · {stdName(r.standard)}{lvl(r.level)}</b><span className="row" style={{ gap: 6 }}><StagePill s={r.stage} /><button type="button" className="btn small white" onClick={() => setSel(null)}>Close</button></span></div>
      <div className="small">{ev(r.evidence)}.</div>
      {flags.map(f => <div key={f} className="small">{f}.</div>)}
      {answers.length ? <ol className="kans">{answers.map(o => <li key={o.seq}>
        <span className="kd">{day(o.date)}</span>
        <span className="kw">{measureName(o.measure)}{o.mode === 'Class scan' ? ' · class scan' : ''}{o.checkType !== 'Standard' ? ` · ${o.checkType.toLowerCase()} check` : ''}</span>
        <span className={'pill ' + OUT_PILL[o.outcome]}>{OUTCOME[o.outcome]}{o.support ? ` · ${o.support}` : ''}{o.language ? ` · ${o.language}` : ''}</span>
        {o.reason ? <span className="tiny muted">{o.reason}</span> : null}</li>)}</ol>
        : <p className="small muted">No answers recorded yet at this level.</p>}
      <div className="tiny muted">{r.why}. <span className="dcode">{r.standard}</span></div>
    </div> : null}
  </div>;
}
