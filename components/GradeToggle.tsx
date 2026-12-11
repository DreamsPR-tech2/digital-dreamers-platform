'use client';
/* Grade toggle (Dec 11): Kindergarten (the Dec 14 "We Help!" readers, their comprehension and pictures) or 8th grade
 * (the earlier "The Lost Phone" reader, packet and photos). The content sets live in board/js/content-k.js. Switching
 * tells the board to switch too, then this page reloads with the other set. If the board shows the other grade, the
 * toggle says so and the same tap brings them back together. */
import { C, St, type BoardState } from '@/lib/runtime';
import { toast } from './ui';

const GRADES: [string, string][] = [['k', 'Kindergarten'], ['8', '8th grade']];

export default function GradeToggle({ bs, compact = false }: { bs?: Partial<BoardState> | null; compact?: boolean }) {
  const cur: string = C().grade || 'k', board = bs?.grade as string | undefined;
  const pick = (g: string) => {
    if (g === cur && (!board || board === g)) return;
    try { if (St().board.connected()) St().board.send('setGrade', g); } catch { /* board not open: it switches when it next gets the command */ }
    toast(`Switching to ${GRADES.find(x => x[0] === g)?.[1]}…`);
    if (g !== cur) setTimeout(() => C().setGrade(g), 700); };   // give the board command time to go out, then reload with the new set
  return (
    <div className={'gradetoggle' + (compact ? ' compact' : '')}>
      <div className="seg" role="group" aria-label="Lesson content">{GRADES.map(([g, label]) =>
        <button key={g} type="button" className={'btn' + (cur === g ? ' on' : '')} aria-pressed={cur === g} onClick={() => pick(g)}>{label}</button>)}</div>
      {board && board !== cur ? <span className="small" style={{ color: 'var(--red, #c0392b)' }}>The board shows {GRADES.find(x => x[0] === board)?.[1]}. Tap {GRADES.find(x => x[0] === cur)?.[1]} to switch it.</span> : null}
    </div>);
}
