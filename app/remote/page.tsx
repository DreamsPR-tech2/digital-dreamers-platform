'use client';
/* Phone remote: the teacher's controls sized for a phone. Moves the classroom board part by part, runs each part's
 * main controls (attendance, Brain Break, the game, words, letters, reader, sequencing), and records every child with
 * ✓ ◐ ○ for the part on the board. Same commands and same data as the iPad Lesson screen. Made for the live demo,
 * where any phone in a room can drive it; on the team site it follows the usual lesson-lead rule.
 */
import Link from 'next/link';
import { useState } from 'react';
import CompControls from '@/components/CompControls';
import Shell, { canControlBoard, NOT_LEAD } from '@/components/Shell';
import { C, demoRoom, isDemo, meName, setField, St, students, useRuntime, withRoom, type BoardState, type Obs, type Student } from '@/lib/runtime';
import { BOX_OBS, domainOf } from '@/lib/big5';
import { elofOf } from '@/lib/elof';
import { fillBox, sampleReady } from '@/lib/sample';
import { useMidLessonBoard } from '@/lib/demoBoard';
import { Avatar, toast } from '@/components/ui';

export default function Page() { const rt = useRuntime(); return <Shell tab="remote" bare>{rt.ready ? <Remote /> : null}</Shell>; }

const OBS: [Obs, string][] = [['ok', 'On their own'], ['sup', 'With support'], ['no', 'Missed'], ['nr', 'No response']];
const Mark = ({ k }: { k: Obs }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    {k === 'ok' ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : k === 'sup' ? <><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none" /></> : k === 'nr' ? <path d="M6 12h12" /> : <circle cx="12" cy="12" r="8" />}</svg>);

function send(cmd: string, ...args: unknown[]) {
  if (!isDemo() && !canControlBoard()) { toast(NOT_LEAD); return; }
  St().board.send(cmd, ...args);
}

function Remote() {
  const rt = useRuntime(), c = C(), d = St().get(), list = students();
  useMidLessonBoard();
  const bs: Partial<BoardState> = rt.board || {}, cur = bs.cur || 1, box = c.boxes[cur - 1];
  const [name, setName] = useState(() => St().me()?.name || ''), [askName, setAskName] = useState(!St().me()?.name);
  const color = (id: string) => `var(--${c.boxes.find((b: { id: string }) => b.id === id)?.color})`;
  const here = list.filter(s => s.present !== false), item = box ? BOX_OBS[box.id] : null;
  const recorded = box ? here.filter(s => s.obs?.[box.id]).length : 0;

  const saveName = () => { const n = name.trim() || 'Guest'; const m = St().me(); St().setMe({ name: n, role: m?.role === 'observer' || !m ? 'lead' : m.role }); setAskName(false); };
  if (askName) return (
    <div className="remote">
      <div className="rm-name card pad stack">
        <h1>You’re the teacher</h1>
        <p className="small">This phone runs the lesson in {demoRoom() ? <>room <b>{demoRoom()}</b></> : 'this class'}. Your first name shows next to what you record.</p>
        <label className="f">Your first name<input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Maria" autoComplete="given-name" /></label>
        <button type="button" className="btn pri big" onClick={saveName}>Start</button>
      </div>
    </div>);

  const mark = (s: Student, v: Obs) => setField(s.id, x => { const o = { ...(x.obs || {}) }; if (o[box.id] === v) delete o[box.id]; else o[box.id] = v; x.obs = o; });
  return (
    <div className="remote" style={{ ['--bc' as string]: color(box?.id) }}>
      <header className="rm-top">
        <span className={'dotlive' + (rt.connected ? ' on' : '')}>{rt.connected ? 'Board live' : 'Board not open'}</span>
        {demoRoom() ? <Link href={withRoom('/demo/')} className="rm-room">Room <b>{demoRoom()}</b></Link> : null}
        <button type="button" className="rm-me" onClick={() => setAskName(true)}>{meName() || 'Guest'}</button>
      </header>
      {rt.connected ? null : <p className="rm-hint">Open the classroom board from the demo page, on a TV, laptop or another tab. This phone controls it as soon as it’s open.</p>}

      <section className="rm-now">
        <div className="rm-part"><i>{box.n}</i><div><small>On the board · part {box.n} of {c.boxes.length}</small><b>{box.title}</b></div></div>
        {/* same rule as the Lesson page (Nov 30): with a part open, only close it; on the whole board, move or open */}
        <div className="rm-nav">{bs.open
          ? <button type="button" className="btn big pri" style={{ gridColumn: '1 / -1' }} onClick={() => send('close')}>Close box</button>
          : <><button type="button" className="btn big" onClick={() => send('back')} disabled={cur <= 1} aria-label="Previous part">← Back</button>
            <button type="button" className="btn big pri" onClick={() => send('open')}>Open box</button>
            <button type="button" className="btn big warn" onClick={() => send('next')} aria-label="Next part">Done, next →</button></>}
        </div>
        <div className="rm-dots" aria-label={`Part ${box.n} of ${c.boxes.length}`}>{c.boxes.map((b: { id: string; n: number; title: string }) =>
          <span key={b.id} className={b.n === cur ? 'on' : b.n < cur ? 'done' : ''} style={{ ['--bc' as string]: color(b.id) }}>{b.n}</span>)}</div>
      </section>

      <section className="rm-ctl"><PartControls box={box.id} bs={bs} /></section>

      {item ? <section className="rm-rec">
        <div className="rm-rh"><h2>Record this part</h2><span className="pill blue">{recorded} of {here.length}</span></div>
        <p className="small"><b>{item.question}</b>{item.b5 ? <span className="muted"> · {domainOf(item.b5).name}{elofOf(item.b5).length ? ` · ELOF ${elofOf(item.b5).join(', ')}` : ''}</span> : <span className="muted"> · self-regulation</span>}</p>
        <div className="rm-kids">{list.map(s => { const v = s.obs?.[box.id];
          return <div key={s.id} className={'rm-kid' + (s.present === false ? ' away' : '')}>
            <span className="rm-kn"><Avatar name={s.name} /><b>{s.name}</b>{s.present === false ? <small>not here</small> : null}</span>
            {s.present === false ? null : <div className="rm-obs" role="group" aria-label={`${s.name}: ${item.question}`}>{OBS.map(([k, l]) =>
              <button key={k} type="button" className={'ob ' + k + (v === k ? ' on' : '')} aria-pressed={v === k} aria-label={l} title={l} onClick={() => mark(s, k)}><Mark k={k} /></button>)}</div>}
          </div>; })}</div>
        <div className="rm-legend"><span><Mark k="ok" /> On their own</span><span><Mark k="sup" /> With support</span><span><Mark k="no" /> Missed</span><span><Mark k="nr" /> No response (not a miss)</span></div>
        {d.demo && sampleReady(d) ? <button type="button" className="btn ghost" onClick={() => { St().update(x => fillBox(x, box.id, St().now())); toast('Sample answers for this part'); }}>Fill sample answers for this part</button> : null}
      </section> : null}

      <footer className="rm-foot">
        <Link href={withRoom('/observer/')}>Secretary view</Link><Link href={withRoom('/tomorrow/')}>Tomorrow’s plan</Link>{demoRoom() ? <Link href={withRoom('/demo/')}>Invite devices</Link> : null}
      </footer>
    </div>);
}

/** The main controls for the part on the board, cut down to what a phone needs. */
function PartControls({ box, bs }: { box: string; bs: Partial<BoardState> }) {
  const c = C(), d = St().get(), list = students();
  if (box === 'intro') {
    const here = list.filter(s => s.present === true);
    const sync = () => { const l = students(), h = l.filter(s => s.present === true).sort((a, b) => (a.present_at || '').localeCompare(b.present_at || '') || a.no - b.no);
      send('setAttendance', h.length, l.length, h.map(s => s.name)); };
    const setHere = (s: Student, v: boolean) => { setField(s.id, x => { x.present = v; x.present_at = v ? St().now() : undefined; }); setTimeout(sync, 50); };
    return <>
      <h2>Who is here?</h2>
      <div className="rm-att">{list.map(s => <button key={s.id} type="button" className={'att' + (s.present === true ? ' on' : s.present === false ? ' off' : '')}
        onClick={() => setHere(s, s.present !== true)} aria-pressed={s.present === true}><Avatar name={s.name} />{s.name}</button>)}</div>
      <p className="small muted">{here.length} of {list.length} here · tap a name as each child answers. Their name appears on the board.</p>
      <button type="button" className="btn" onClick={() => send('setDateStep', 4)}>Fill in today’s date on the board</button>
    </>;
  }
  if (box === 'ready') {
    const pick = (id: string) => { if (bs.bb !== id) St().update(x => { x.activity.brainBreaks.push({ id, at: St().now(), by: meName() }); }); send('setBrainBreak', id); };
    return <>
      <h2>Pick a Brain Break</h2>
      <div className="rm-chips">{c.brainBreaks.map((b: { id: string; en: string }) => <button key={b.id} type="button" className={'btn' + (bs.bb === b.id ? ' on' : '')} onClick={() => pick(b.id)}>{b.en}</button>)}</div>
    </>;
  }
  if (box === 'move') {
    const spinning = !!bs.spinning, pl = bs.place != null ? c.places[bs.place] : null;
    const spin = () => { if (spinning) return; const round = bs.round || [], left: number[] = [];
      for (let i = 0; i < c.places.length; i++) if (!round.includes(i) && i !== bs.place) left.push(i);
      if (!left.length) for (let i = 0; i < c.places.length; i++) if (i !== bs.place) left.push(i);
      const p = left[Math.floor(Math.random() * left.length)];
      St().update(x => { x.activity.draws.push({ place: c.places[p].id, at: St().now(), by: meName(), how: 'spin' }); }); send('spin', p); };
    const signal = (sig: string) => {
      if (sig === 'stop' && bs.place != null && bs.signal !== 'stop') St().update(x => { const n = x.activity.stops.length + 1;
        x.activity.stops.push({ n, place: c.places[bs.place!].id, at: St().now(), by: meName() }); x.stop.turns = Math.max(x.stop.turns, n, 5); x.stop.turn = n; });
      send('signal', sig); };
    return <>
      <h2>{c.game.title}</h2>
      <p className="small">{pl ? <>At <b>{pl.en}</b>. {bs.signal === 'stop' ? 'Everyone is frozen.' : 'Everyone moves.'}</> : 'Spin to pick the first place.'}</p>
      <div className="rm-game">
        <button type="button" className="btn big" onClick={() => { send('gamePhase', 'play'); spin(); }} disabled={spinning}>{spinning ? 'Spinning…' : 'Spin'}</button>
        <button type="button" className={'btn big go' + (bs.signal === 'go' ? ' on' : '')} onClick={() => signal('go')} disabled={bs.place == null}>GO</button>
        <button type="button" className={'btn big stop' + (bs.signal === 'stop' ? ' on' : '')} onClick={() => signal('stop')} disabled={bs.place == null}>STOP</button>
      </div>
      <p className="tiny muted">STOPs called so far: {d.activity.stops.length}</p>
    </>;
  }
  if (box === 'pep') {   // Learn with Pep (Dec 7): the Power Words, then the letters
    const words = bs.pepPart !== 'letters', items: { label: string }[] = words ? c.words.map((w: { en: string }) => ({ label: w.en.toUpperCase() })) : c.letters.map((l: { L: string; word: string }) => ({ label: `${l.L} · ${l.word}` }));
    const at = (words ? bs.word : bs.letter) ?? 0;
    return <>
      <h2>Learn with Pep · {words ? 'Power Words' : 'Letters'}</h2>
      <div className="rm-nav two"><button type="button" className={'btn' + (words ? ' on' : '')} onClick={() => send('setPepPart', 'words')}>1 · Power Words</button><button type="button" className={'btn' + (!words ? ' on' : '')} onClick={() => send('setPepPart', 'letters')}>2 · Letters</button></div>
      <div className="rm-chips">{items.map((x, i) => <button key={i} type="button" className={'btn' + (at === i ? ' on' : '')} onClick={() => send(words ? 'setWord' : 'setLetter', i)}>{x.label}</button>)}</div>
      <button type="button" className="btn pri" onClick={() => send('sayCurrent')}>Say it on the board</button>
    </>;
  }
  if (box === 'sent') { const st = bs.sent || { level: 1, pick: null }; return <>
    <h2>Make Sentences</h2>
    <div className="rm-chips">{[1, 2, 3].map(L => <button key={L} type="button" className={'btn' + (st.level === L ? ' on' : '')} onClick={() => send('setSentLevel', L)}>Level {L}</button>)}</div>
    <div className="rm-chips">{(c.sentences.bank as { id: string; en: string }[]).map(w => <button key={w.id} type="button" className={'btn' + (st.pick === w.id ? ' on' : '')} onClick={() => send('setSentPick', w.id)}>{w.en}</button>)}</div>
  </>; }
  if (box === 'close') { const t = bs.feel?.close || {}; return <>
    <h2>Closing</h2>
    <p className="small muted">Exit ticket first, then how do you feel now? Tap a face for each answer.</p>
    <div className="rm-chips">{(c.feelings as { id: string; en: string }[]).map(f => <button key={f.id} type="button" className="btn" onClick={() => send('feel', 'close', f.id, 1)}>{f.en} · {t[f.id] || 0}</button>)}</div>
  </>; }
  if (box === 'read') return <>
    <h2>Read together</h2>
    <div className="rm-chips">{[1, 2, 3].map(L => <button key={L} type="button" className={'btn' + (bs.level === L ? ' on' : '')} onClick={() => send('setLevel', L, 'override')}>Level {L}</button>)}</div>
    <div className="rm-nav two"><button type="button" className="btn big" onClick={() => send('turn', -1)}>← Page</button><button type="button" className="btn big" onClick={() => send('turn', 1)}>Page →</button></div>
  </>;
  if (box === 'comp') return <>
    <h2>Comprehension</h2>
    <CompControls bs={bs} send={send} />
  </>;
  return <><h2>Plan</h2><p className="small">Point to each picture on the board as you name the part of the lesson.</p></>;
}
