'use client';
/* Tomorrow: the plan for the next school day, built from what was recorded today.
 * Two layers of explanation: a short "Why" on every line (for the teacher) and "How the data got us here" (recorded →
 * Big 5 / ELOF → rule) for anyone who wants to see it. "Without data / With today's data" shows the same lesson
 * planned with nothing recorded, next to the individualized plan, so the value of recording is visible.
 */
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import Shell, { isObserver, leadOnly } from '@/components/Shell';
import { C, St, students, summary, useRuntime } from '@/lib/runtime';
import { generatePlan, type Plan, type PlanLine } from '@/lib/plan';
import { GRP_ADV, GRP_BEG, GROUP_LABEL, type Group } from '@/lib/big5';
import { childByName } from '@/lib/children';
import { Avatar, Ico, toast } from '@/components/ui';

const KEY = (d: string) => `dreams-plan:v2:${d}`;
interface Saved { plan: Plan; at: string; by: string }
const load = (d: string): Saved | null => { try { const s = JSON.parse(localStorage.getItem(KEY(d)) || 'null'); return s?.plan?.stats ? s : null; } catch { return null; } };

export default function Page() { const rt = useRuntime(); return <Shell tab="tomorrow">{rt.ready ? <Tomorrow /> : null}</Shell>; }

function build(): Plan {
  const list = students(), sm = summary(), c = C(), d = St().get();
  return generatePlan({ students: list, results: sm.students, summary: sm, brainBreaksUsed: d.activity.brainBreaks.map(b => b.id),
    content: { boxes: c.boxes, words: c.words, letters: c.letters, brainBreaks: c.brainBreaks, sequenceCount: c.sequenceCount }, date: d.session.date });
}

/** What each kind of data is, and what it changes tomorrow. */
const SOURCES: [string, string, string][] = [
  ['Attendance', '“Who is here?” on the Lesson iPad', 'Who needs a catch-up before the new lesson'],
  ['Every part, every child', '✓ on their own · ◐ with support · ○ not yet, tapped on the class panel while each part is on the board', 'Who gets a support (a First · Next strip, picture cards, letter cards) in that part tomorrow'],
  ['Initial screen', 'The 9-point screen: Power Words shown, two-step direction, the /h/ sound, the anchor sentence', 'The reader level, which words to pre-teach, which sound game to play, who reads up or down a level'],
  ['Executive function', 'Yes / No for each watched child at every STOP in the game', 'Whether the class repeats stop-and-go, which Brain Break opens the day, who stands next to the leader'],
];

function Line({ l, edit, onEdit }: { l: PlanLine; edit: boolean; onEdit: (t: string) => void }) {
  return (
    <div className="pline"><span className={'kind ' + l.kind}>{l.kind === 'same' ? 'Same' : l.kind === 'chg' ? 'Changed' : 'New'}</span>
      <div>{edit ? <input type="text" value={l.text} onChange={e => onEdit(e.target.value)} /> : l.text}
        {l.why ? <span className="why">Why: {l.why}</span> : null}
        {l.trail ? <details className="trail"><summary>How the data got us here</summary>
          <ol><li><small>Recorded today</small>{l.trail.saw}</li><li><small>What it shows</small>{l.trail.means}</li><li><small>The rule</small>{l.trail.rule}</li></ol></details> : null}</div></div>);
}

function Tomorrow() {
  const rt = useRuntime(), d = St().get(), c = C(), list = students(), sm = summary(), viewer = isObserver();
  const [saved, setSaved] = useState<Saved | null>(null), [edit, setEdit] = useState(false), [draft, setDraft] = useState<Plan | null>(null);
  const [withData, setWithData] = useState(true);
  useEffect(() => { setSaved(load(d.session.date)); }, [d.session.date]);
  const live = useMemo(() => build(), [rt.v]); // eslint-disable-line react-hooks/exhaustive-deps
  const P = draft || saved?.plan || live;
  const anything = list.some(s => s.present !== undefined || Object.keys(s.obs || {}).length) || sm.screened > 0;
  if (!anything) return (
    <div className="card pad stack" style={{ textAlign: 'center', alignItems: 'center' }}>
      <h2>Tomorrow’s plan</h2><p className="muted">Nothing is recorded for today yet. The plan is built from the lesson: attendance, every part on the class panel, the initial screen and the executive function check.</p>
      {viewer ? null : <Link href="/lesson/" className="btn red big"><Ico n="play" s={16} c="#fff" fill /> Start the lesson</Link>}</div>);

  const setLine = (box: string, i: number, text: string) => setDraft(p => { const q: Plan = JSON.parse(JSON.stringify(p || P)); q.boxes[box][i].text = text; return q; });
  const save = () => { const s: Saved = { plan: draft || P, at: new Date().toISOString(), by: St().me()?.name || '' };
    try { localStorage.setItem(KEY(d.session.date), JSON.stringify(s)); } catch { /* storage full or blocked */ } setSaved(s); setDraft(null); setEdit(false); toast('Plan saved on this iPad'); };
  const rebuild = () => { try { localStorage.removeItem(KEY(d.session.date)); } catch { /* ignore */ } setSaved(null); setDraft(null); toast('Rebuilt from the latest data'); };
  const S = P.stats;
  const B = P.board, bbName = c.brainBreaks.find((b: { id: string }) => b.id === B.bb)?.en;
  const applyBoard = () => {
    if (!leadOnly()) return;
    if (!confirm(`Set up the board for ${P.label}? It goes back to box 1 with today’s game, sequencing and attendance cleared, then applies the presets below.`)) return;
    const s = St().board; s.send('reset'); if (B.level) s.send('setLevel', B.level, 'tomorrow plan'); s.send('setBrainBreak', B.bb || '');
    s.send('setWord', B.word); s.send('setLetter', B.letter); s.send('goto', 1); toast('Board set up for tomorrow');
  };
  const color = (id: string) => `var(--${c.boxes.find((b: { id: string }) => b.id === id)?.color})`;
  const byId = Object.fromEntries(list.map(s => [s.id, s]));
  const presets: [string, string, string][] = withData
    ? [['Reader level', B.level ? `Level ${B.level}` : 'From the initial screen', P.boardWhy.level], ['Brain Break', bbName || 'Teacher picks', P.boardWhy.bb],
      ['Word wall starts on', c.words[B.word]?.en.toUpperCase(), P.boardWhy.word], ['Letters start on', `${c.letters[B.letter]?.L} · ${c.letters[B.letter]?.word}`, P.boardWhy.letter]]
    : [['Reader level', 'Level 2', 'The default, for everyone'], ['Brain Break', 'Any', 'Nothing to choose from'], ['Word wall starts on', 'HELP', 'Always the first word'], ['Letters start on', 'H · help', 'Always the first letter']];

  return (
    <div className="stack">
      <div className="hero">
        <div><div className="hk">Tomorrow · We Help! day 2</div><h1>{P.label}</h1>
          <p>Built from {S.points} things the team recorded today ({P.basis}). Every line says why; open “How the data got us here” on any change to see the recording behind it.</p>
          {saved ? <p className="small" style={{ marginTop: 8 }}>Saved {new Date(saved.at).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}{saved.by ? ' by ' + saved.by : ''}.</p> : null}</div>
        {viewer ? null : <div className="row noprint" style={{ justifyContent: 'flex-end' }}>
          {edit ? <button className="btn white" type="button" onClick={() => { setDraft(null); setEdit(false); }}>Cancel</button> : <button className="btn white" type="button" onClick={() => { setWithData(true); setEdit(true); }}>Edit lines</button>}
          <button className="btn red" type="button" onClick={save}>Save plan</button>
          <button className="btn white" type="button" onClick={() => window.print()}>Print</button>
          {saved && !edit ? <button className="btn white" type="button" onClick={rebuild}>Rebuild from latest data</button> : null}</div>}
        <div className="deco"><span className="shapes lg"><i className="sq" /><i className="ci" /><i className="tr" /></span></div>
      </div>

      <div className="card pad stack sm">
        <div className="spread"><h3>What recording today changes</h3>
          <div className="seg noprint" role="group" aria-label="Compare plans">
            <button type="button" className={'btn' + (!withData ? ' on' : '')} aria-pressed={!withData} onClick={() => { setWithData(false); setEdit(false); }}>Plan without data</button>
            <button type="button" className={'btn' + (withData ? ' on' : '')} aria-pressed={withData} onClick={() => setWithData(true)}>Plan with today’s data</button></div></div>
        <div className="cmp">
          <div className={'cmpcol' + (!withData ? ' on' : '')}><small>Without data</small>
            <b>1 plan</b><span>for all {S.total} children · 0 changes from today · nobody gets anything different</span></div>
          <div className={'cmpcol' + (withData ? ' on' : '')}><small>With today’s data</small>
            <b>{S.decisions} change{S.decisions === 1 ? '' : 's'}</b><span>each with its reason · {S.individual} of {S.total} children get something of their own · 3 groups · the board set to the class level</span></div>
        </div>
        <p className="small muted">{withData ? 'This is the plan the data built. Switch to “Plan without data” to see the same lesson when nobody records anything.'
          : 'This is the same lesson with nothing recorded: one pace, one reader level, the same words in the same order for every child. The highlighted parts below are where today’s data changes it.'}</p>
      </div>

      <details className="card pad explain noprint">
        <summary><h3>How this plan is built</h3><span className="small muted">What the team records, and what each kind of data changes tomorrow</span></summary>
        <div className="steps">
          <div><i>1</i><b>Record</b><span>The lead and Assess iPads record each child during the lesson: no extra testing time.</span></div>
          <div><i>2</i><b>Evidence</b><span>Each tap counts as evidence for one Big 5 indicator, and each indicator matches a Head Start ELOF goal.</span></div>
          <div><i>3</i><b>Rule</b><span>Simple, written rules turn the evidence into a change. Each one is shown on the line it made.</span></div>
          <div><i>4</i><b>Plan</b><span>The teacher reads it, edits any line, saves it and sets the board up for tomorrow with one tap.</span></div>
        </div>
        <table className="srcs"><thead><tr><th>Data</th><th>How it is recorded</th><th>What it changes tomorrow</th></tr></thead>
          <tbody>{SOURCES.map(([a, b, x]) => <tr key={a}><td><b>{a}</b></td><td>{b}</td><td>{x}</td></tr>)}</tbody></table>
        <p className="tiny muted">Instructional screening, not diagnosis: it is observational and strengths-based, so the best evidence for each indicator counts. Any response mode counts (speech, pointing, gesture, sign, AAC, Spanish).</p>
      </details>

      <div className="card pad stack sm">
        <div className="spread"><h3>Tomorrow’s board, ready to go</h3>
          {viewer || !withData ? null : <div className="row noprint"><span className={'conn' + (rt.connected ? ' on' : '')}><i />{rt.connected ? 'Board connected' : 'Board not open'}</span>
            <button className="btn navy" type="button" disabled={!rt.connected} onClick={applyBoard}><Ico n="board" s={17} c="#fff" /> Set up the board for tomorrow</button></div>}</div>
        <div className="presets">{presets.map(([k, v, w]) => <div key={k} className="preset"><small>{k}</small><b>{v}</b><span className="tiny muted" style={{ display: 'block', marginTop: 2 }}>{w}</span></div>)}</div>
        {withData && !viewer ? <p className="tiny muted">Use it before class tomorrow: open the board on the TV, then tap the button. Nothing is sent to the board until you do.</p> : null}
      </div>

      {withData && P.focus ? <div className="note"><b>Big 5 focus for tomorrow:</b> {P.focus.name} (class average {P.focus.score}/100 in today’s evidence, the lowest of the five). The children under 50 in it get a 5-minute small group in the part that teaches it.</div> : null}

      <div className="g2">
        {c.boxes.map((b: { id: string; n: number; title: string }) => {
          const lines = P.boxes[b.id], changed = lines.filter(l => l.kind !== 'same').length;
          return (
            <div key={b.id} className={'card pad planbox' + (!withData && changed ? ' diff' : '')} style={{ ['--bc' as string]: color(b.id) }}>
              <div className="ctlhead" style={{ marginBottom: 6 }}><span className="n" style={{ ['--bc' as string]: color(b.id), width: 28, height: 28, borderRadius: 8, fontSize: '.85em' }}>{b.n}</span><h3>{b.title}</h3>
                {!withData && changed ? <span className="pill dpill">Data changes {changed} line{changed === 1 ? '' : 's'}</span> : null}</div>
              {withData ? lines.map((l, i) => <Line key={i} l={l} edit={edit} onEdit={t => setLine(b.id, i, t)} />)
                : P.generic[b.id].map((t, i) => <div key={i} className="pline"><span className="kind same">Same</span><div>{t}<span className="why">Why: no data, so everyone does the same</span></div></div>)}
            </div>);
        })}
      </div>

      <div className="g2">
        <div className="card pad stack sm"><h3>Groups for tomorrow</h3>
          {withData ? <>
            <p className="tiny muted">Readiness = 70% Big 5 (the September checklist, updated with today’s evidence) + 30% how independent the child was in the last four lessons, today included. Advanced {GRP_ADV}+ · Progressing {GRP_BEG}–{GRP_ADV - 1} · Beginning under {GRP_BEG}.</p>
            {(['adv', 'pro', 'beg'] as Group[]).map(g => <div key={g} className={'row g-' + g} style={{ gap: 8 }}><span className="pill gpill" style={{ minWidth: 104, justifyContent: 'center' }}>{GROUP_LABEL[g]}{g === 'adv' ? ' · they lead' : ''}</span>
              {P.groups[g].length ? P.groups[g].map(id => byId[id] ? <span key={id} className="row" style={{ gap: 5 }}><Avatar name={byId[id].name} />{byId[id].name}</span> : null) : <span className="muted small">—</span>}</div>)}
            <p className="tiny muted">Advanced children model and lead at centers; Beginning children work next to an adult; groups change every day as the data changes.</p>
          </> : <p className="small muted">No groups: without data there is nothing to group by, so the whole class works together.</p>}
        </div>
        <div className="card pad stack sm"><h3>Family note</h3>
          {withData ? <><p>{P.family}</p><p className="tiny muted">Why: {P.familyWhy}. Goes home in English and Spanish.</p></>
            : <><p>At home: talk about helpers.</p><p className="tiny muted">The same note for every family.</p></>}</div>
      </div>

      <div className="card pad stack sm"><h3>Each child tomorrow</h3>
        {withData ? <p className="small muted">{S.individual} of {S.total} children have something of their own tomorrow, each with the recording it came from.</p> : null}
        <div className="kids">{list.map(s => { const lines = P.kid[s.id] || []; const ch = childByName(s.name);
          return <Link key={s.id} href={viewer ? '#' : `/child/?id=${s.id}`} onClick={viewer ? e => e.preventDefault() : undefined} className="card kid" style={{ textDecoration: 'none', color: 'inherit', boxShadow: 'none' }}>
            <span className="row" style={{ gap: 8 }}><Avatar name={s.name} /><b style={{ color: 'var(--navy)' }}>{s.name}</b>{ch ? <span className="tiny muted">{ch.tag}</span> : null}</span>
            {!withData ? <span className="small muted">Same lesson as everyone.</span>
              : lines.length ? <ul className="small kidlines">{lines.map((l, i) => <li key={i}>{l.text}<span className="tiny muted">Why: {l.why}</span></li>)}</ul>
              : <span className="small muted">Same routine as today: nothing recorded asks for a change.</span>}</Link>; })}</div>
      </div>
    </div>);
}
