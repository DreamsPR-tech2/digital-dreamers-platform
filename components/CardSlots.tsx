'use client';
/* A small copy of a board ordering activity for the teacher's iPad: cards in a pool and First / Next / Last slots.
 * Drag a card onto a slot (or tap a card, then tap a slot); drag a placed card back to the pool, or tap ✕, to take it
 * off. Every move is sent to the board, and the board's state (bs) comes back, so what shows here is what the class
 * sees. Pointer events, so it works with a finger on the iPad, a mouse, or a pen. */
import { useRef, useState } from 'react';

export interface SlotCard<K> { key: K; label: string; sub?: string; tag?: string; img: string }

export default function CardSlots<K extends string | number>({ cards, slots, placed, checked, answer, onSet, onClear }: {
  cards: SlotCard<K>[];                  // in pool order
  slots: { en: string; es: string }[];
  placed: (K | null | undefined)[];      // what sits in each slot now (from the board)
  checked?: boolean;                     // show right / wrong per slot
  answer?: K[];                          // right card per slot
  onSet: (slot: number, key: K) => void; // place (moves or swaps on the board)
  onClear: (slot: number) => void;
}) {
  const [sel, setSel] = useState<K | null>(null);
  const [drag, setDrag] = useState<{ key: K; x: number; y: number; from: number | null } | null>(null);
  const start = useRef<{ key: K; x: number; y: number; from: number | null; moved: boolean; id: number } | null>(null);
  const byKey = (k: K | null | undefined) => cards.find(c => c.key === k);

  const down = (e: React.PointerEvent, key: K, from: number | null) => {
    if (e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    start.current = { key, x: e.clientX, y: e.clientY, from, moved: false, id: e.pointerId };
  };
  const move = (e: React.PointerEvent) => {
    const s = start.current; if (!s || s.id !== e.pointerId) return;
    if (!s.moved && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 8) return;
    s.moved = true; setDrag({ key: s.key, x: e.clientX, y: e.clientY, from: s.from });
  };
  const up = (e: React.PointerEvent) => {
    const s = start.current; start.current = null; setDrag(null);
    if (!s || s.id !== e.pointerId) return;
    if (!s.moved) {                       // a tap: pick the card up, or put the picked card here
      if (s.from !== null && sel !== null && sel !== s.key) { onSet(s.from, sel); setSel(null); return; }
      setSel(sel === s.key ? null : s.key); return;
    }
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]') as HTMLElement | null;
    const where = el?.dataset.drop;
    if (where === 'pool') { if (s.from !== null) onClear(s.from); }
    else if (where !== undefined) onSet(+where, s.key);
    setSel(null);
  };
  const tapSlot = (i: number) => { if (sel !== null) { onSet(i, sel); setSel(null); } };

  const face = (c: SlotCard<K>) => <>
    <img src={c.img} alt="" draggable={false} />
    <span className="cs-t">{c.tag ? <i className="cs-tag">{c.tag}</i> : null}<b>{c.label}</b>{c.sub ? <small>{c.sub}</small> : null}</span></>;

  return (
    <div className={'cs' + (drag ? ' dragging' : '')}>
      <div className="cs-slots" style={{ gridTemplateColumns: `repeat(${slots.length}, minmax(0, 1fr))` }}>
        {slots.map((sl, i) => {
          const c = byKey(placed[i]), ok = checked && c ? answer?.[i] === c.key : null;
          return <div key={i} className="cs-slot">
            <div className="cs-lbl"><b>{sl.en}</b> <i>{sl.es}</i></div>
            <div data-drop={i} className={'cs-well' + (c ? ' full' : '') + (ok === true ? ' ok' : ok === false ? ' no' : '') + (sel !== null ? ' target' : '')} onClick={() => !c && tapSlot(i)}>
              {c ? <div className={'cs-card' + (drag?.key === c.key ? ' ghost' : '')} onPointerDown={e => down(e, c.key, i)} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { start.current = null; setDrag(null); }}>
                {face(c)}<button type="button" className="cs-x" aria-label={`Take ${c.label} off`} onPointerDown={e => e.stopPropagation()} onClick={() => onClear(i)}>✕</button></div>
                : <span className="cs-empty">{sel !== null ? 'Tap to place' : 'Drag a card here'}</span>}
            </div></div>; })}
      </div>
      <div data-drop="pool" className="cs-pool" style={{ gridTemplateColumns: `repeat(${cards.length}, minmax(0, 1fr))` }}>
        {cards.map(c => { const used = placed.includes(c.key);
          return <div key={String(c.key)} className={'cs-card' + (used ? ' used' : '') + (sel === c.key ? ' sel' : '') + (drag?.key === c.key ? ' ghost' : '')}
            onPointerDown={e => !used && down(e, c.key, null)} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { start.current = null; setDrag(null); }}>{face(c)}</div>; })}
      </div>
      {drag ? (() => { const c = byKey(drag.key)!; return <div className="cs-card cs-float" style={{ left: drag.x, top: drag.y }}>{face(c)}</div>; })() : null}
    </div>);
}
