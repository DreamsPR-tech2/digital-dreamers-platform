'use client';
/* The lesson progress bar: all eight parts on one track in their board colours, with the part before, the part now
 * (bold) and the part after. Shared by the teacher's Lesson page and the Live view, so both show the lesson the same way.
 * `cur` is the board part (1–8; 9 = lesson done). Read-only: one bar with the parts' colours blending into each other,
 * filled up to the part on the board. */
import { C } from '@/lib/runtime';

/** `all`: name every part under its own stretch of the bar (the Live view), instead of only previous · now · next. */
export default function LessonProgress({ cur, all = false }: { cur: number; all?: boolean }) {
  const c = C(), boxes = c.boxes as { n: number; title: string; es: string; color: string }[], N = boxes.length;
  const at = Math.min(Math.max(cur, 1), N + 1), done = at > N;
  const grad = `linear-gradient(90deg, ${boxes.map((b, i) => `var(--${b.color}) ${Math.round(((i + .5) / N) * 100)}%`).join(', ')})`;
  const fill = done ? 100 : Math.round(((at - .5) / N) * 100);
  const prev = boxes[at - 2], now = boxes[at - 1], next = boxes[at];
  return (
    <div className="lprog" role="progressbar" aria-valuemin={1} aria-valuemax={N} aria-valuenow={Math.min(at, N)} aria-label={`Lesson part ${Math.min(at, N)} of ${N}`}>
      <div className="lprog-bar"><div className="lprog-track" style={{ backgroundImage: grad }} /><div className="lprog-rest" style={{ left: fill + '%' }} />
        <span className="lprog-dot" style={{ left: fill + '%', ['--bc' as string]: now ? `var(--${now.color})` : 'var(--teal)' }} /></div>
      {all ? <ol className="lprog-all" style={{ gridTemplateColumns: `repeat(${N}, minmax(0, 1fr))` }}>
        {boxes.map(b => <li key={b.n} className={b.n < at ? 'lp-done' : b.n === at ? 'lp-on' : 'lp-up'} aria-current={b.n === at ? 'step' : undefined}
          style={{ ['--bc' as string]: `var(--${b.color})` }}><em>{b.n}</em>{b.title}</li>)}</ol>
      : <div className="lprog-labels">
        <span className="lp-prev">{prev ? <>← {prev.n} · {prev.title}</> : null}</span>
        <span className="lp-now">{done ? 'Lesson done' : <>{now.n} of {N} · {now.title} <i>{now.es}</i></>}</span>
        <span className="lp-next">{next ? <>{next.n} · {next.title} →</> : null}</span>
      </div>}
    </div>);
}
