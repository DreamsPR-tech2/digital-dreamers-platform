'use client';
import { boardImg, C, type BoardState } from '@/lib/runtime';
import CardSlots, { type SlotCard } from './CardSlots';

type Card = { id: string; en: string; es: string; img: string };

/** Box 8 (class packet): story order for every level, then the follow-up for the level the group read. */
export default function CompControls({ bs, send }: { bs: Partial<BoardState>; send: (cmd: string, ...a: unknown[]) => void }) {
  const c = C(), cp = bs.comp || { part: 'order', who: null, where: null, ext: false, places: [], checked: false }, L = bs.level || 1, lv = c.comp.levels[L];
  const follow = cp.part === 'follow';
  // which optional extension the board shows (same rule as board.js extKind): L2 place order; L3 place order or helpers
  const ext: 'order' | 'helpers' | null = !cp.ext || L === 1 ? null : L === 2 ? 'order' : cp.ext === 'order' ? 'order' : 'helpers';
  // story cards: index k in story order (the board's seq.placed holds k); laid out A, B, C as on the board
  const story: SlotCard<number>[] = (c.comp.pool as string[]).map(id => { const k = (c.comp.cards as Card[]).findIndex(x => x.id === id), x = c.comp.cards[k] as Card;
    return { key: k, tag: x.id, label: x.en, sub: x.es, img: boardImg(x.img) }; });
  const places: SlotCard<string>[] = (c.comp.places as Card[]).map(p => ({ key: p.id, label: p.en, sub: p.es, img: boardImg(p.img) }));
  const seq = bs.seq || { placed: [], checked: false };
  // Answers from the content of the grade in use (Dec 11: kindergarten "We Help!" or 8th grade "The Lost Phone")
  type Named = { id: string; en: string };
  const name = (list: Named[], id: string) => list.find(x => x.id === id)?.en || id;
  const orderAns = (c.comp.cards as Card[]).map((x, i) => `${c.comp.slots[i]?.en || ''} ${x.id}`).join(' · ');
  const foundAns = name(c.comp.helpers, c.comp.found), whereAns = name(c.comp.places, c.comp.where);
  const placeAns = (c.comp.placeOrder as string[]).map(id => name(c.comp.places, id)).join(' → ');
  const helpersAns = (c.comp.helpers as Named[]).map(h => h.en).join(' and ');
  return <>
    <div className="seg" role="tablist">
      <button type="button" className={'btn' + (!follow ? ' on' : '')} onClick={() => send('compPart', 'order')}>1 · Story order</button>
      <button type="button" className={'btn' + (follow ? ' on' : '')} onClick={() => send('compPart', 'follow')}>2 · {lv.tag} follow-up</button></div>
    {!follow ? <>
      <p className="small">Ask “What happened first, next and last?” Move the cards here as the class answers (point, eye gaze, sign, speak, AAC): drag a card to a slot, or tap a card and then a slot. The board follows. Answer: <b>{orderAns}</b>.</p>
      <CardSlots cards={story} slots={c.comp.slots} placed={seq.placed || []} checked={seq.checked} answer={[0, 1, 2]}
        onSet={(slot, k) => send('seqSet', slot, k)} onClear={slot => send('seqSet', null, (seq.placed || [])[slot])} />
      <div className="row"><button type="button" className="btn pri" onClick={() => send('seqCheck')}>Check order</button>
        <button type="button" className="btn ghost" onClick={() => send('seqNew')}>Clear all</button></div>
    </> : <>
      <p className="small"><b>{lv.title}</b> {L === 1 ? 'Tap what the class chooses.' : 'Fill the frame with what the class says.'} Answer: <b>{foundAns}</b>{L > 1 ? <>, at <b>{whereAns}</b></> : null}.{bs.level ? '' : ' (The board has no reader level yet: showing Level 1.)'}</p>
      <div className="chips">{c.comp.helpers.map((h: { id: string; en: string }) => <button key={h.id} type="button" className={'chip' + (cp.who === h.id ? ' on' : '')} onClick={() => send('compPick', 'who', h.id)}>{h.en}</button>)}
        {L > 1 ? c.comp.places.map((p: { id: string; en: string }) => <button key={p.id} type="button" className={'chip' + (cp.where === p.id ? ' on' : '')} onClick={() => send('compPick', 'where', p.id)}>by the {p.en}</button>) : null}</div>
      {L === 2 ? <label className="row small" style={{ gap: 8 }}><input type="checkbox" checked={!!cp.ext} onChange={e => send('compExt', e.target.checked)} /> Optional extension: {lv.ext}</label> : null}
      {L === 3 ? <div className="stack sm"><b className="small">Optional extension</b>
        <div className="seg">{([[null, 'Off'], ['order', 'Place order'], ['helpers', 'How helpers helped']] as const).map(([k, label]) =>
          <button key={label} type="button" className={'btn' + (ext === k ? ' on' : '')} onClick={() => send('compExt', k === null ? false : k)}>{label}</button>)}</div>
        <span className="small muted">{ext === 'order' ? c.comp.levels[2].ext : ext === 'helpers' ? `${lv.ext} Then: ${lv.detail}` : `Place order: ${c.comp.levels[2].ext} How helpers helped: the ${helpersAns}, and a detail.`}</span></div> : null}
      {ext === 'order' ? <>
        <p className="small muted" style={{ margin: 0 }}>{c.comp.levels[2].ext} (answer: {placeAns}). Drag or tap the places into the slots.</p>
        <CardSlots cards={places} slots={c.comp.placeSlots} placed={cp.places || []} checked={cp.checked} answer={c.comp.placeOrder}
          onSet={(slot, id) => send('compPlaceAt', slot, id)} onClear={slot => send('compUnplace', slot)} /></> : null}
      <div className="row"><button type="button" className="btn pri" onClick={() => send('seqCheck')}>{ext === 'helpers' ? 'Show how they helped' : 'Check'}</button><button type="button" className="btn ghost" onClick={() => send('compClear')}>Clear</button></div>
      {L === 1 ? <p className="small muted">Close by thanking a helper: “Thank you, ___.”</p> : null}
    </>}
  </>;
}

