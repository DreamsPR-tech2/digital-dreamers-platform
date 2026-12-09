'use client';
/* The lesson progress bar: all the parts on one track in their board colours, with the part before, the part now
 * (bold) and the part after. Shared by the teacher's Lesson page and the Live view, so both show the lesson the same way.
 * `cur` is the board part (1–9; 10 = lesson done). One bar with the parts' colours blending into each other, filled up
 * to the part on the board.
 * `onPick` (Dec 8, the Lesson page): a labeled stop for every part sits on the bar; tapping one sends the board there
 * (it closes the open box, walks back or forward to that square and opens it). Without `onPick` the bar is read-only. */
import { C } from '@/lib/runtime';

type Box = { n: number; title: string; es: string; color: string };

/** `all`: name every part under its own stretch of the bar (the Live view), instead of only previous · now · next. */
export default function LessonProgress({ cur, all = false, onPick }: { cur: number; all?: boolean; onPick?: (n: number) => void }) {
  const c = C(), boxes = c.boxes as Box[], N = boxes.length;
  const at = Math.min(Math.max(cur, 1), N + 1), done = at > N;
  const grad = `linear-gradient(90deg, ${boxes.map((b, i) => `var(--${b.color}) ${Math.round(((i + .5) / N) * 100)}%`).join(', ')})`;
  const fill = done ? 100 : Math.round(((at - .5) / N) * 100);
  const prev = boxes[at - 2], now = boxes[at - 1], next = boxes[at];
  const state = (b: Box) => b.n < at ? 'lp-done' : b.n === at ? 'lp-on' : 'lp-up';
  const cols = { gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))` };
  return (
    <div className={'lprog' + (onPick ? ' lprog-tap' : '')} role={onPick ? 'group' : 'progressbar'} aria-valuemin={onPick ? undefined : 1} aria-valuemax={onPick ? undefined : N}
      aria-valuenow={onPick ? undefined : Math.min(at, N)} aria-label={`Lesson part ${Math.min(at, N)} of ${N}`}>
      <div className="lprog-bar"><div className="lprog-track" style={{ backgroundImage: grad }} /><div className="lprog-rest" style={{ left: fill + '%' }} />
        <span className="lprog-dot" style={{ left: fill + '%', ['--bc' as string]: now ? `var(--${now.color})` : 'var(--teal)' }} /></div>
      {onPick ? <ol className="lprog-stops" style={cols}>
        {boxes.map(b => <li key={b.n} className={state(b)} style={{ ['--bc' as string]: `var(--${b.color})` }}>
          <button type="button" onClick={() => onPick(b.n)} aria-current={b.n === at ? 'step' : undefined} title={`${b.title} · ${b.es}`}
            aria-label={`Go to part ${b.n}, ${b.title}`}><span className="lps-dot" /><span className="lps-l"><em>{b.n}</em>{b.title}</span></button></li>)}</ol>
      : all ? <ol className="lprog-all" style={cols}>
        {boxes.map(b => <li key={b.n} className={state(b)} aria-current={b.n === at ? 'step' : undefined}
          style={{ ['--bc' as string]: `var(--${b.color})` }}><em>{b.n}</em>{b.title}</li>)}</ol>
      : <div className="lprog-labels">
        <span className="lp-prev">{prev ? <>← {prev.n} · {prev.title}</> : null}</span>
        <span className="lp-now">{done ? 'Lesson done' : <>{now.n} of {N} · {now.title} <i>{now.es}</i></>}</span>
        <span className="lp-next">{next ? <>{next.n} · {next.title} →</> : null}</span>
      </div>}
    </div>);
}
