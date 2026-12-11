'use client';
/* Brain Break controls (Dec 11), shared by the Lesson page and the phone remote. The board runs the loop:
 * grid of three moods → (pick animation) → the chosen card, frozen until Start → activity → "How do you feel now?" → grid again or Finish → ready to learn.
 * The first pick comes from Today's check-in (lib/brainbreak.ts firstPick, the same rule as the board). Each round is
 * kept in the activity log with its mood, whether the data picked it, and the class's feelings after it. */
import { C, meName, St, type BoardState } from '@/lib/runtime';
import { BB_OBS, firstPick, type BbMood } from '@/lib/brainbreak';

type Send = (cmd: string, ...a: unknown[]) => void;
const CHECK = [['happy', 'Happy'], ['sad', 'Sad'], ['mad', 'Mad'], ['calm', 'Calm']] as const;

export default function BrainBreakControls({ bs, send, compact = false }: { bs: Partial<BoardState>; send: Send; compact?: boolean }) {
  const c = C(), f = bs.bbf || { phase: 'grid', mood: null, rounds: 0, auto: false, feel: { happy: 0, sad: 0, mad: 0, calm: 0 } };
  const moods = c.bbMoods as { id: BbMood; en: string; bb: string }[], act = (id: string | null | undefined) => (c.brainBreaks as { id: string; en: string; how?: string }[]).find(b => b.id === id);
  const first = firstPick(bs.feel?.start), firstAct = act(first.activity), now = act(bs.bb);
  const log = (mood: BbMood, auto: boolean) => St().update(x => { x.activity.brainBreaks.push({ id: moods.find(m => m.id === mood)!.bb, at: St().now(), by: meName(), mood, auto }); });
  const keepFeel = () => St().update(x => { const l = x.activity.brainBreaks[x.activity.brainBreaks.length - 1]; if (l) l.feel = { ...f.feel }; });
  const H = compact ? 'h2' : 'h3';

  if (f.phase === 'pick') return <><H>Brain Break</H><p className="small">The board is picking… it lands on <b>{firstAct?.en}</b>.</p></>;
  if (f.phase === 'chosen' && now) return <>
    <H>Ready: {now.en}{f.auto ? <span className="pill" style={{ marginLeft: 8 }}>picked by the check-in</span> : null}</H>
    <p className="small muted">The board shows the card highlighted. Tap Start when the class is ready.</p>
    <button type="button" className="btn pri big" onClick={() => send('bbGo')}>Start {now.en} →</button>
    <p className="small muted">Or choose a different one:</p>
    <div className="chips">{moods.filter(m => m.bb !== now.id).map(m => <button key={m.id} type="button" className="chip" onClick={() => { log(m.id, false); send('bbChoose', m.id); }}>{m.en} → {act(m.bb)?.en}</button>)}</div>
  </>;
  if (f.phase === 'act' && now) {
    const o = BB_OBS[now.id];
    return <>
      <H>Now: {now.en}{f.auto ? <span className="pill" style={{ marginLeft: 8 }}>picked by the check-in</span> : null}</H>
      {now.how ? <p className="small">{now.how}</p> : null}
      {o ? <p className="small muted"><b>Watch for:</b> {o.question} Tap ✓ ◐ ○ – for each child in the class panel ({o.code}).</p> : null}
      <button type="button" className="btn pri big" onClick={() => send('bbDone')}>Finish activity →</button>
    </>;
  }
  if (f.phase === 'check') {
    const tot = Object.values(f.feel).reduce((a, n) => a + (n || 0), 0);
    return <>
      <H>How do you feel now?</H>
      <p className="small muted">Tap a face once for each answer ({tot} so far). Every mode counts.</p>
      <div className="chips">{CHECK.map(([id, en]) => <span key={id} className="row" style={{ gap: 4 }}>
        <button type="button" className="chip" onClick={() => send('bbFeel', id, 1)}>{en} · {f.feel[id] || 0}</button>
        <button type="button" className="chip" aria-label={'One less ' + en} disabled={!f.feel[id]} onClick={() => send('bbFeel', id, -1)}>−</button></span>)}</div>
      <div className="row">
        <button type="button" className="btn pri" onClick={() => { keepFeel(); send('bbAgain'); }}>Pick another activity</button>
        <button type="button" className="btn warn" onClick={() => { keepFeel(); send('bbFinish'); }}>Finish Brain Break</button></div>
    </>;
  }
  if (f.phase === 'ready') return <>
    <H>Ready to learn!</H>
    <p className="small muted">The board shows “Congratulations! You are ready to learn!” Move on when the class is ready.</p>
    <div className="row"><button type="button" className="btn pri" onClick={() => send('close')}>Back to the whole board</button>
      <button type="button" className="btn ghost" onClick={() => send('bbReset')}>Start the Brain Break again</button></div>
  </>;
  // grid
  return <>
    {f.rounds === 0 ? <>
      <H>Brain Break: the check-in picks the first one</H>
      <p className="small">Today’s check-in: {first.why} → <b>{moods.find(m => m.id === first.mood)?.en}</b> → <b>{firstAct?.en}</b>.</p>
      <button type="button" className="btn pri big" onClick={() => { log(first.mood, true); send('bbAuto'); }}>Pick the first Brain Break</button>
      <p className="small muted">The board looks like it picks at random and lands on {firstAct?.en}. Or choose one yourself:</p>
    </> : <H>Pick the next activity</H>}
    <div className="chips">{moods.map(m => <button key={m.id} type="button" className="chip" onClick={() => { log(m.id, false); send('bbChoose', m.id); }}>{m.en} → {act(m.bb)?.en}</button>)}</div>
    {f.rounds > 0 ? <div className="row"><button type="button" className="btn warn" onClick={() => send('bbFinish')}>Finish Brain Break</button></div> : null}
  </>;
}
