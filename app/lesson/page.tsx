'use client';
/* Lesson (lesson lead): drives the classroom board. Every control from the pilot portal's Lesson tab, unchanged in
 * behaviour (same board commands, same logs), with the live class panel next to it. */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Shell, { canControlBoard, leadOnly, NOT_LEAD } from '@/components/Shell';
import ClassPulse from '@/components/ClassPulse';
import EfGrid from '@/components/EfGrid';
import { precheck } from '@/lib/exec';
import { callPlan } from '@/lib/callplan';
import { useSettings } from '@/lib/settings';
import CompControls from '@/components/CompControls';
import BrainBreakControls from '@/components/BrainBreakControls';
import GradeToggle from '@/components/GradeToggle';
import { BB_OBS } from '@/lib/brainbreak';
import { BOX_OBS } from '@/lib/big5';
import { deprOf } from '@/lib/standards';
import LessonProgress from '@/components/LessonProgress';
import { boardUrl, C, classList, meName, setField, St, students, summary, useRuntime, type BoardState, type LessonData } from '@/lib/runtime';
import { fillAll, sampleReady } from '@/lib/sample';
import { Avatar, fmtTime, Ico, toast } from '@/components/ui';

// Board commands: lesson lead only (Assess sees the screen and gets a message instead).
const send = (cmd: string, ...a: unknown[]) => { if (leadOnly()) St().board.send(cmd, ...a); };
// Taps on board controls are stopped before they change anything, for everyone but the lesson lead.
// Recording children (marked data-any: sample data) stays open to Assess.
function guardBoard(e: React.MouseEvent) {
  if (canControlBoard()) return;
  const t = (e.target as HTMLElement).closest('button, a.btn, input, select');
  if (!t || t.closest('[data-any]')) return;
  e.preventDefault(); e.stopPropagation(); toast(NOT_LEAD);
}
const bi = (en: string, es: string) => <span className="bi"><b>{en}</b><i>{es}</i></span>;
const placeById = (id: string) => C().places.find((p: { id: string }) => p.id === id);

function GameTimeline({ act }: { act: LessonData['activity'] }) {
  const ev = [...act.draws.map(x => ({ at: x.at, t: '📍 ' + (placeById(x.place)?.landmark || x.place) })), ...act.stops.map(x => ({ at: x.at, t: '✋ Stop ' + x.n }))]
    .sort((a, b) => (a.at < b.at ? -1 : 1));
  return <span className="small">{ev.map((e, i) => <span key={i}>{i ? ' → ' : ''}{e.t} <span className="muted">{fmtTime(e.at)}</span></span>)}</span>;
}

/* "What is the date?": fill the answer in on the board piece by piece (weekday → month → day → year), or all at once. */
// The date controls always show. When the board isn't connected yet, the step is kept here and sent as soon as it connects.
let pendingDateStep: number | null = null;
function datePieces(bs: Partial<BoardState>) {
  if (bs.dateParts) return bs.dateParts;
  const d = new Date(St().get().session.date + 'T12:00:00'); // the session date, until the board reports its own
  return { weekday: d.toLocaleDateString('en-US', { weekday: 'long' }), month: d.toLocaleDateString('en-US', { month: 'long' }), day: d.getDate(), year: d.getFullYear() };
}
function DateSteps({ bs }: { bs: Partial<BoardState> }) {
  const { connected } = useRuntime();
  useEffect(() => { if (connected && pendingDateStep !== null) { send('setDateStep', pendingDateStep); pendingDateStep = null; } }, [connected]);
  const p = datePieces(bs);
  const step = !connected && pendingDateStep !== null ? pendingDateStep : bs.dateStep ?? (bs.dateShown ? 4 : 0);
  const [, rerender] = useState(0);
  const setStep = (n: number) => { if (connected) send('setDateStep', n); else { pendingDateStep = n; rerender(x => x + 1); } };
  const pieces: [string, string][] = [['Weekday', p.weekday], ['Month', p.month], ['Day', String(p.day)], ['Year', String(p.year)]];
  const next = step < 4 ? pieces[step] : null;
  return (
    <div className="stack sm">
      <div className="spread"><h3>What is the date?</h3><span className="pill">{step} of 4 filled in</span></div>
      <p className="small muted">{connected ? 'Ask the class one piece at a time. Each tap writes the next piece on the board.'
        : 'The board isn’t open yet. You can still fill the date in here; it appears on the board as soon as the board opens.'}</p>
      <div className="datesteps">{pieces.map(([k, v], i) => <button key={k} type="button" className={'dstep' + (i < step ? ' on' : i === step ? ' next' : '')} aria-pressed={i < step}
        onClick={() => setStep(i < step && i === step - 1 ? i : i + 1)}><small>{i + 1} · {k}</small><b>{v}</b></button>)}</div>
      <div className="row">
        {next ? <button type="button" className="btn pri big grow" onClick={() => setStep(step + 1)}>Next: {next[0].toLowerCase()} · {next[1]} →</button> : <span className="datebig grow">{`${p.weekday}, ${p.month} ${p.day}, ${p.year}`}</span>}
        {step < 4 ? <button type="button" className="btn" onClick={() => setStep(4)}>Fill in all</button> : null}
        {step > 0 ? <button type="button" className="btn ghost" onClick={() => setStep(0)}>Clear</button> : null}
      </div>
    </div>);
}

/* Executive function in the game: the same grid as Assess → Executive function. While the assistant is still doing
 * initial screens (1:1, parts 1–4), they can't watch the game, so the teacher is prompted to mark it here. */
function EfHere() {
  const list = students(), sm = summary(), pre = precheck({ students: list as never, results: sm.students as never });
  const screening = pre.of > 0 && pre.done < pre.of;
  const who = pre.now ? ` · now: ${pre.now.name}` : '';
  return (
    <details className={'efhere card' + (screening ? ' prompt' : '')} open={screening} data-any>
      <summary><b>Executive function</b> <span className="small muted">· did each child stop on the cue?</span></summary>
      {screening ? <p className="efnote"><b>Your assistant is still doing initial screens</b> ({pre.done} of {pre.of} done{who}). Mark executive function here after each STOP: ✓ stopped within about 3 seconds, in their own way · ✗ kept going. A blank is never a ✗.</p>
        : <p className="small muted">The assistant marks this in Assess → Executive function. You can mark it here too: it is the same grid.</p>}
      <div style={{ overflowX: 'auto' }}><EfGrid /></div>
    </details>);
}

/** Feelings check-in (Dec 7, from the Nov 10 board): one tap per answer on the board's faces. Counts only, never names.
 * set 'start' is Box 1 (Today), 'close' is Box 9 (Closing). */
function FeelTally({ bs, set }: { bs: Partial<BoardState>; set: 'start' | 'close' }) {
  const t = bs.feel?.[set] || {}, total = Object.values(t).reduce((a, n) => a + (n || 0), 0);
  return <div className="stack sm">
    <div className="spread"><h3>{set === 'start' ? 'How do you feel?' : 'How do you feel now?'}</h3><span className="pill">{total} answered</span></div>
    <p className="small muted">Tap a face once for each answer. Every mode counts: speech, pointing, gesture, sign, AAC or Spanish.</p>
    <div className="chips">{(C().feelings as { id: string; en: string }[]).map(f => <span key={f.id} className="row" style={{ gap: 4 }}>
      <button type="button" className="chip" onClick={() => send('feel', set, f.id, 1)}>{f.en} · {t[f.id] || 0}</button>
      <button type="button" className="chip" aria-label={'One less ' + f.en} disabled={!t[f.id]} onClick={() => send('feel', set, f.id, -1)}>−</button></span>)}</div>
  </div>;
}

/** Who to call (Dec 9): how today's data is used right now, for the part on the board (lib/callplan.ts). */
function WhoToCall({ bs, part }: { bs: Partial<BoardState>; part: string | null }) {
  const list = students(), sm = summary();
  const plan = callPlan(part, list as never, sm.students, { word: bs.word, letter: bs.letter, pepPart: bs.pepPart, sentLevel: bs.sent?.level, sentPick: bs.sent?.pick, letters: C().letters, compAsks: C().comp?.asks });
  if (!plan) return null;
  const groups = plan.groups.filter(g => g.kids.length);
  return (
    <section className="card pad stack sm usedata" aria-label="Who to call, from today's data">
      <div className="spread"><h3>📊 Using the data now · who to call</h3><span className="pill blue">from the screen and today’s marks</span></div>
      <p className="small">{plan.rule}</p>
      {groups.length ? groups.map(g => <div key={g.title} className="stack sm">
        <b className="small">{g.title}{g.how ? <span className="muted" style={{ fontWeight: 500 }}> · {g.how}</span> : null}</b>
        <div className="chips">{g.kids.map(k => <span key={k.id} className="chip" title={k.why}>{k.name} <span className="muted small">· {k.why}</span></span>)}</div>
      </div>) : <p className="small muted">No child matches yet: nothing recorded for this yet. Call on anyone, and record them in the class panel.</p>}
    </section>);
}

function Controls({ bs }: { bs: Partial<BoardState> }) {
  const c = C(), d = St().get(), list = students(), sm = summary();
  const cur = bs.cur || 1, box = c.boxes[cur - 1];
  if (!box) return null;

  if (box.id === 'intro') {
    const all = classList();   // attendance: the whole class, assessed or not (Dec 12)
    const here = all.filter(s => s.present === true).length, marked = all.filter(s => s.present === true || s.present === false).length, part = St().board.connected() ? bs.introPart || 'all' : 'all'; // no board yet: show both, so the date can still be filled in
    const setPresent = (id: string, v: boolean) => St().update(x => { const s = x.students.find(y => y.id === id); if (!s) return;
      if (s.present === v) { delete s.present; delete s.present_at; } else { s.present = v; s.present_at = St().now(); } });
    const show = (p: string) => part === 'all' || part === p;
    return <>
      <div className="stack sm"><h3>On the board</h3>
        <div className="seg" role="group" aria-label="What the open box shows">{[['attend', '1 · Who is here?'], ['feel', '2 · Feelings'], ['date', '3 · Calendar'], ['all', 'All']].map(([k, l]) =>
          <button key={k} type="button" className={'btn' + (part === k ? ' on' : '')} aria-pressed={part === k} onClick={() => send('setIntroPart', k)}>{l}</button>)}</div>
        {bs.open ? null : <p className="small muted">Tap “Open box full size” so the chosen part fills the board.</p>}</div>
      {show('attend') ? <div className="stack sm">
        <div className="spread"><h3>Who is here?</h3><span className="pill">{here} here · {marked} of {all.length} marked</span></div>
        <p className="small muted">Ask “Who is here?” and tap each child. Their first name is written onto the board’s list as you tap.</p>
        <div className="row"><button type="button" className="btn ghost sm" onClick={() => St().update(x => x.students.forEach(s => { if (s.present !== true) { s.present = true; s.present_at = St().now(); } }))}>Mark everyone here</button></div>
        <div className="attgrid">{all.map(s => <div key={s.id} className={'frow' + (s.present === true ? ' done' : s.present === false ? ' away' : '')}>
          <span className="nm">{s.name}</span><div className="row" style={{ gap: 6 }}>
            <button type="button" className={'fbtn' + (s.present === true ? ' on' : '')} aria-pressed={s.present === true} onClick={() => setPresent(s.id, true)}>Here</button>
            <button type="button" className={'fbtn' + (s.present === false ? ' on off' : '')} aria-pressed={s.present === false} onClick={() => setPresent(s.id, false)}>Not here</button></div></div>)}</div>
      </div> : null}
      {show('feel') ? <FeelTally bs={bs} set="start" /> : null}
      {show('date') ? <DateSteps bs={bs} /> : null}
    </>;
  }
  if (box.id === 'ready') return <BrainBreakControls bs={bs} send={send} />;   // Dec 11: the check-in picks the first one
  if (box.id === 'move') {
    const act = d.activity, phase = bs.phase || 'intro', spinning = !!bs.spinning, pl = bs.place != null ? c.places[bs.place] : null;
    const spin = () => {
      if (bs.spinning) return; const round = bs.round || [], left: number[] = [];
      for (let i = 0; i < c.places.length; i++) if (!round.includes(i) && i !== bs.place) left.push(i);
      if (!left.length) for (let i = 0; i < c.places.length; i++) if (i !== bs.place) left.push(i);
      const p = left[Math.floor(Math.random() * left.length)];
      St().update(x => { x.activity.draws.push({ place: c.places[p].id, at: St().now(), by: meName(), how: 'spin' }); });
      send('spin', p);
    };
    const showPlace = (i: number) => { St().update(x => { x.activity.draws.push({ place: c.places[i].id, at: St().now(), by: meName(), how: 'card' }); }); send('setPlace', i); };
    const signal = (sig: string) => {
      if (sig === 'stop' && bs.place != null && bs.signal !== 'stop') St().update(x => { const n = x.activity.stops.length + 1;
        x.activity.stops.push({ n, place: c.places[bs.place!].id, at: St().now(), by: meName() }); x.stop.turns = Math.max(x.stop.turns, n, 5); x.stop.turn = n; });
      send('signal', sig);
    };
    const say = pl ? (act.draws.length > 1 ? pl.goEn.replace(/^Go/, 'Next, go') : pl.goEn.replace(/^Go/, 'First, go')) : '';
    return <>
      <h3>{c.game.title} · Go and Stop</h3>
      <div className="seg" role="group" aria-label="Game part">{[['intro', '1 · Show the places'], ['play', '2 · Play']].map(([k, l]) =>
        <button key={k} type="button" className={'btn' + (phase === k ? ' on' : '')} onClick={() => send('gamePhase', k)}>{l}</button>)}</div>
      <button type="button" className="btn pri big" disabled={spinning} onClick={spin}>{spinning ? 'Spinning…' : 'Spin the wheel'}</button>
      <div className="nowcard">{spinning ? <span className="muted">The wheel is spinning…</span> : pl ? <><b>{pl.landmark}</b> · {pl.en}<br />
        <span className="small">Say: “{say}” · While going: {pl.move} {pl.how} · Helper: {pl.helper}</span></> : <span className="muted">Spin to pick the first place.</span>}</div>
      <div className="row">
        <button type="button" className="btn cue go" disabled={!pl} onClick={() => signal('go')}>GO</button>
        <button type="button" className="btn cue st" disabled={!pl} onClick={() => signal('stop')}>STOP</button></div>
      <p className="small muted">GO: everyone moves. STOP: everyone freezes. GO again to keep playing. Each STOP opens its column in the executive function grid.</p>
      <EfHere />
      <details><summary className="small">Show a place without spinning (a student drew a paper card)</summary>
        <div className="chips" style={{ marginTop: 8 }}>{c.places.map((p: { landmark: string }, i: number) => <button key={i} type="button" className={'chip' + (bs.place === i ? ' on' : '')} onClick={() => showPlace(i)}>{p.landmark}</button>)}</div></details>
      {act.draws.length || act.stops.length ? <div className="gamelog"><b>Today so far</b> · {act.draws.length} place{act.draws.length === 1 ? '' : 's'}, {act.stops.length} stop{act.stops.length === 1 ? '' : 's'}<br /><GameTimeline act={act} /></div> : null}
    </>;
  }
  if (box.id === 'pep') {   // Learn with Pep (Dec 7): part 1 the Power Words, part 2 the letters
    const isW = bs.pepPart !== 'letters', items = isW ? c.words : c.letters, at = Math.max(0, Math.min(items.length - 1, (isW ? bs.word : bs.letter) || 0));
    const cmd = isW ? 'setWord' : 'setLetter';
    const label = (x: { en: string; L: string; word: string }) => (isW ? x.en : x.L + x.L.toLowerCase() + ' · ' + x.word);
    return <>
      <div className="seg" role="group" aria-label="Which part of Learn with Pep">{[['words', '1 · Power Words'], ['letters', '2 · Letters']].map(([k, l]) =>
        <button key={k} type="button" className={'btn' + ((isW ? 'words' : 'letters') === k ? ' on' : '')} aria-pressed={(isW ? 'words' : 'letters') === k} onClick={() => send('setPepPart', k)}>{l}</button>)}</div>
      <h3>{isW ? 'Power Word' : 'Letter'} {at + 1} of {items.length}: {label(items[at])}</h3>
      <div className="chips">{items.map((x: { en: string; L: string; word: string }, i: number) => <button key={i} type="button" className={'chip' + (i === at ? ' on' : '')} onClick={() => send(cmd, i)}>{i + 1} · {label(x)}</button>)}</div>
      <div className="row"><button type="button" className="btn" disabled={at === 0} onClick={() => send(cmd, Math.max(0, at - 1))}>← Previous</button>
        <button type="button" className="btn pri big grow" onClick={() => send('sayCurrent')}>Say it on the board</button>
        <button type="button" className="btn" disabled={at === items.length - 1} onClick={() => send(cmd, Math.min(items.length - 1, at + 1))}>Next →</button></div>
      <p className="small muted">The board computer says the English {isW ? 'word' : 'letter and word'} aloud. Its speakers need to be on, and the board needs one click or key press after it opens.</p>
    </>;
  }
  if (box.id === 'sent') {   // Make Sentences (Dec 7, from the Nov 10 board)
    const st = bs.sent || { level: 1, pick: null }, S = c.sentences, bank = S[(S.levels[st.level] || S.levels[1]).bank || 'bank'];   // Dec 11: Level 1 Power Words, Levels 2–3 helpers
    return <>
      <h3>Sentence frame</h3>
      <div className="seg" role="group" aria-label="Level">{[1, 2, 3].map(L => <button key={L} type="button" className={'btn' + (st.level === L ? ' on' : '')} aria-pressed={st.level === L} onClick={() => send('setSentLevel', L)}>Level {L}</button>)}</div>
      <p className="small">{(S.levels[st.level] || S.levels[1]).en.join(' ___ ').replace(' ___ .', ' ___.')}</p>
      <h3>Word bank</h3>
      <div className="chips">{(bank as { id: string; en: string }[]).map(w => <button key={w.id} type="button" className={'chip' + (st.pick === w.id ? ' on' : '')} onClick={() => send('setSentPick', w.id)}>{w.en}</button>)}</div>
      <p className="small muted">The class fills the blank together, then each focus child makes their own sentence (say it, point, build it with cards, write, dictate or AAC). Record each focus child in the class panel.</p>
    </>;
  }
  if (box.id === 'close') return <>   {/* Closing (Dec 11): a review of the day's Power Words and letter sounds */}
    <h3>What we learned today</h3>
    <p className="small muted">The board shows today’s Power Words ({(c.words as { en: string }[]).map(w => w.en).join(', ')}) on the left and the letter sounds ({(c.letters as { L: string }[]).map(l => '/' + l.L.toLowerCase() + '/').join(', ')}) on the right. Point to each one and say it together. Record any child you call on in the class panel. Celebrate participation.</p>
  </>;
  if (box.id === 'read') {
    const rec = sm.class_level, curL = bs.level || null;
    const choose = (L: number, src: string) => {
      let reason = '';
      if (src === 'override' && rec && L !== rec) { const r = prompt(`Teacher override: Level ${L} instead of the recommended Level ${rec}. Reason (saved in the log):`, ''); if (r === null) return; reason = r; }
      St().update(x => { x.levelLog.push({ at: St().now(), by: meName(), level: L, recommended: rec, source: L === rec ? 'quick check' : 'override', reason }); });
      send('setLevel', L, L === rec ? 'quick check' : 'override'); toast('Board set to Level ' + L);
    };
    return <>
      <h3>Reader level</h3>
      <p className="small">{rec ? <>The initial screen recommends <b>Level {rec}</b> ({sm.screened} screened · {[1, 2, 3].map(L => `L${L}: ${sm.level_counts[L as 1]}`).join(', ')}).</> : 'No screens saved yet.'} Board shows: <b>{curL ? 'Level ' + curL : 'no level'}</b>.</p>
      <div className="levelpick">{rec ? <button type="button" className="btn pri" onClick={() => choose(rec, 'quick check')}>Use Level {rec} from the initial screen</button> : null}
        {[1, 2, 3].map(L => <button key={L} type="button" className={'btn' + (curL === L ? ' on' : '') + (rec === L ? ' rec' : '')} onClick={() => choose(L, 'override')}>Level {L}</button>)}</div>
      <div className="row"><button type="button" className="btn" onClick={() => send('turn', -1)}>← Page</button><button type="button" className="btn" onClick={() => send('turn', 1)}>Page →</button></div>
      <div className="row">{bs.readDone ? <button type="button" className="btn" onClick={() => send('readFinish', false)}>Open the book again</button>
        : <button type="button" className="btn warn" onClick={() => send('readFinish', true)}>Finish: close the book</button>}
        <span className="small muted">{bs.readDone ? 'The book is closed. Close the box when you’re ready, then go on to Comprehension.' : 'At the end of the story, close the book on the board.'}</span></div>
    </>;
  }
  if (box.id === 'comp') {
    const order = window.WeHelpScoring.pickerOrder(list.map(St().toRec));
    return <><CompControls bs={bs} send={send} />
      <h3>Who to call (recheck students first)</h3>
      <div className="chips">{order.map(i => <span key={i} className={'chip' + (sm.students[i].rescreen_needed ? ' on' : '')}>{list[i].name}</span>)}</div>
      <p className="small"><Link href="/assess/board8/">Record each child’s first attempt on the Comprehension check →</Link></p>
    </>;
  }
  return <p className="small muted">The board shows the day’s plan. Point to each picture and say it together.</p>;
}

export default function Lesson() {
  const rt = useRuntime();
  return <Shell tab="lesson">{rt.ready ? <LessonBody /> : null}</Shell>;
}
function LessonBody() {
  const byPart = useSettings().byPart;   // By part off (Setup): no class panel here either
  const rt = useRuntime(), c = C(), bs: Partial<BoardState> = rt.board || {}, conn = rt.connected, cur = bs.cur || 1, box = c.boxes[cur - 1];
  const list = students(), all = classList(), here = all.filter(s => s.present === true).length, d = St().get();
  // the board writes on the first names of the children marked here (the whole class), in the order they were marked, plus the count
  const names = all.filter(s => s.present === true).sort((a, b) => (a.present_at || '').localeCompare(b.present_at || '') || a.no - b.no).map(s => s.name);
  const lead = canControlBoard();
  useEffect(() => {
    const shown = bs.names || [];
    if (lead && conn && box?.id === 'intro' && (bs.here !== here || bs.total !== all.length || shown.join('|') !== names.join('|'))) send('setAttendance', here, all.length, names);
  });
  // the helper note; {date} is today's date as the board shows it (Dec 12: was a fixed "Tuesday, December 1, 2026")
  const noteDate = new Date(d.session.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const note: [string, string] | undefined = box && c.notes[box.id] && [c.notes[box.id][0], String(c.notes[box.id][1]).replace('{date}', bs.date || noteDate)];
  const going = bs.going ? c.boxes[bs.going - 1] : null;   // the board is moving to a part tapped on the bar (Dec 8)
  const color = (b: { color: string }) => `var(--${b.color})`;
  return (
    <div className="stack">
      <div className="spread">
        <div><div className="tiny muted" style={{ fontWeight: 700, letterSpacing: '.08em' }}>{c.unit.eyebrow.toUpperCase()} · {d.session.date}</div>
          <h1 style={{ fontSize: '1.6em' }}>{c.unit.title} <span className="muted" style={{ fontSize: '.6em', fontWeight: 600 }}>· {c.unit.titleEs}</span></h1>
          <GradeToggle bs={bs} compact /></div>
        <div className="row"><span className={'conn' + (conn ? ' on' : '')}><i />{conn ? 'Board connected' : 'Board not open'}</span>
          <a className="btn navy" href={boardUrl()} target="dreams-platform-board"><Ico n="board" s={17} c="#fff" /> Open board</a></div>
      </div>
      {lead ? null : <p className="note viewonly"><b>You’re signed in as Assess.</b> You can see everything the lesson lead does here, but only the lesson lead controls the board. Record children in <Link href="/assess/">Assess</Link>.</p>}
      {conn ? null : <p className="note boardhint">Open the board on the classroom TV computer. {St().mode === 'synced' ? 'Sign it in with the board account; it then follows this iPad from any device.' : 'In this-device mode it must be another tab of this same browser.'}</p>}
      <div className="stack" style={{ gap: 14 }} onClickCapture={guardBoard}>
      <LessonProgress cur={cur} onPick={n => send('goPart', n)} />
      {going ? null : <>
      {/* One set of controls at a time (Nov 30): on the whole board, move between parts or open one; with a part open full size, only close it. */}
      <div className="row lctl">
        {bs.open ? <button type="button" className="btn pri big lc-move" onClick={() => send('close')}>Close box</button> : <>
          <button type="button" className="btn lc-move" onClick={() => send('back')}>← Back</button>
          <button type="button" className="btn pri" onClick={() => send('open')}>Open box full size</button>
          <button type="button" className="btn warn lc-move" onClick={() => send('next')}>Done, next →</button>
          <button type="button" className="btn ghost" onClick={() => send('setFlow', bs.flow === false ? 1 : 0)}>Lesson flow on board: {bs.flow === false ? 'Off' : 'On'}</button></>}
        {d.demo && sampleReady(d) ? <button type="button" data-any className="btn ghost sm" style={{ marginLeft: 'auto' }} onClick={() => { St().update(x => fillAll(x, St().now())); toast('Sample lesson filled for the 8 demo children'); }}>Fill the whole sample lesson</button> : null}
      </div></>}
      </div>
      {going ? <div className="lgoing" role="status">Transitioning to {going.title}</div> : <>
      <div className={'lessonlay' + (byPart ? '' : ' solo')}>
        <div className="stack">
          <div className="card pad stack ctlcard" style={{ ['--bc' as string]: box ? color(box) : 'var(--blue)' }} onClickCapture={guardBoard}>
            <div className="ctlhead"><span className="n">{cur}</span><div className="grow"><h2>{box?.title}</h2><span className="muted small">{box?.es}{bs.open ? ' · open full size' : ''}</span></div></div>
            <Controls bs={bs} />
          </div>
          <WhoToCall bs={bs} part={box?.id || null} />
          {note ? <div className="card pad"><h3>{note[0]}</h3><p className="small" style={{ marginTop: 6 }}>{note[1]}</p></div> : null}
        </div>
        {byPart ? <ClassPulse box={box?.id || null} sub={box?.id === 'ready' && bs.bb && BB_OBS[bs.bb] ? { key: BB_OBS[bs.bb].key, label: BB_OBS[bs.bb].label, code: BB_OBS[bs.bb].code }
          : box?.id === 'pep' && bs.pepPart === 'letters' ? { key: 'pep-letters', label: BOX_OBS['pep-letters'].label, code: deprOf('obs:pep-letters').join(', '), own: true }
          : box?.id === 'intro' && bs.introPart === 'feel' ? { key: 'feel', label: BOX_OBS.feel.label, code: deprOf('obs:feel').join(', '), own: true } : null} /> : null}
      </div>
      {/* phone: moving the board stays under the thumb (the same commands as the row above, which hides them on a phone) */}
      <nav className="phonebar" aria-label="Move the board" onClickCapture={guardBoard}>
        {bs.open ? <button type="button" className="btn pri" onClick={() => send('close')}>Close box</button> : <>
          <button type="button" className="btn" onClick={() => send('back')}>← Back</button>
          {byPart ? <a className="btn ghost pb-class" href="#class">Class{box ? ` ${list.filter(s => s.present !== false && s.obs?.[box.id]).length}/${list.filter(s => s.present !== false).length}` : ''}</a> : null}
          <button type="button" className="btn warn" onClick={() => send('next')}>Done, next →</button></>}
      </nav></>}
    </div>
  );
}
