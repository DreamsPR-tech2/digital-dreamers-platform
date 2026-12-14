'use client';
/* Tomorrow (Dec 8: instructions, not data): 1 set up the board, 2 the focus children and when to check them, 3 the
 *  lesson part by part (components/EnginePlan.tsx, from the assessment engine in lib/engine/). What we collected, the
 *  class by skill and what is waiting are folded under "The data behind this plan"; each child's stages are on Results.
 *  Tomorrow's board settings still come from lib/tomorrow.ts (reader level, Brain Break, where Learn with Pep starts). */
import Link from 'next/link';
import Shell, { isObserver, leadOnly } from '@/components/Shell';
import { C, comp, isScreened, St, students, summary, useRuntime } from '@/lib/runtime';
import { useTomorrow } from '@/lib/useTomorrow';
import { Ico, toast } from '@/components/ui';
import EnginePlan from '@/components/EnginePlan';
import { useEngine } from '@/lib/engine/useEngine';

export default function Page() { const rt = useRuntime(); return <Shell tab="tomorrow">{rt.ready ? <Tomorrow /> : null}</Shell>; }

function Tomorrow() {
  const c = C(), list = students(), sm = summary(), viewer = isObserver(), live = useTomorrow(), E = useEngine();
  const P = live!;
  const here = list.filter(s => s.present !== false);
  const anything = list.some(s => s.present !== undefined) || sm.screened > 0;
  if (!anything) return (
    <div className="card pad stack" style={{ textAlign: 'center', alignItems: 'center' }}>
      <h2>Tomorrow’s plan</h2><p className="muted">Nothing is recorded for today yet. The plan is built from the initial screen, the comprehension check and the executive function check.</p>
      {viewer ? null : <Link href="/lesson/" className="btn red big"><Ico n="play" s={16} c="#fff" fill /> Start the lesson</Link>}</div>);

  const B = P.board, bbName = c.brainBreaks.find((b: { id: string }) => b.id === B.bb)?.en;
  const applyBoard = () => {
    if (!leadOnly()) return;
    if (!confirm(`Set up the board for ${P.label}? It goes back to part 1 with today’s game and attendance cleared, then applies the four settings below.`)) return;
    const s = St().board; s.send('reset'); if (B.level) s.send('setLevel', B.level, 'tomorrow plan'); s.send('setBrainBreak', B.bb || '');
    s.send('setWord', B.word); s.send('setLetter', B.letter); s.send('goto', 1); toast('Board set up for tomorrow');
  };
  const collected: [string, string][] = [
    ['Children here', `${here.length} of ${list.length}`], ['Initial screens', `${sm.screened} of ${here.filter(isScreened).length}`],
    ['Comprehension checks', `${here.filter(s => comp(s).complete).length} of ${here.length}`],
    ['STOPs marked', `${here.reduce((a, s) => a + (s.stop || []).filter(Boolean).length, 0)}`], ['Rechecks', `${sm.rechecked} of ${sm.recheck_count}`],
  ];

  // what the board shows differently in each part tomorrow, for the part-by-part plan
  const boardNote: Record<string, string> = {
    ready: bbName ? `Brain Break: ${bbName}` : '', read: B.level ? `Reader set to Level ${B.level}` : '',
    pep: `Start the Power Words on ${c.words[B.word]?.en.toUpperCase()} and the letters on ${c.letters[B.letter]?.L} · ${c.letters[B.letter]?.word}`,
  };
  const collectedEl = <div className="stack sm"><h3>What we collected today</h3>
    <div className="tstats">{collected.map(([k, v]) => <div key={k}><b>{v}</b><span>{k}</span></div>)}</div>
    <p className="tiny muted">Not scored (NS) and not administered never count. {E ? `${E.today.length} observations came from today’s records.` : ''}</p></div>;

  return (
    <div className="stack printpaged">
      <div className="hero">
        <div><div className="hk">Tomorrow · We Help! day 2</div><h1>{P.label}</h1>
          <p>What to do differently tomorrow: set up the board, know your focus children and when to check them, then follow the lesson part by part. Accept, change or skip each child’s lesson change; your decision is saved and the engine reads it tomorrow.</p></div>
        <div className="row noprint" style={{ justifyContent: 'flex-end' }}><button className="btn white" type="button" onClick={() => window.print()}>Print</button></div>
      </div>

      <section className="card pad stack sm"><div className="spread"><div><h2 className="stepttl"><i>1</i>Before class: set up the board</h2><p className="tiny muted">From today’s records only. The research plan moves reader level to the median of 3 readings and the start word to the spaced-review schedule; until then, treat these as suggestions.</p></div>
        {viewer ? null : <button className="btn navy noprint" type="button" onClick={applyBoard}><Ico n="board" s={16} c="#fff" /> Set up tomorrow’s board</button>}</div>
        <div className="tstats four">{([['Reader', B.level ? `Level ${B.level}` : '–', P.boardWhy.level], ['Brain Break', bbName || 'Teacher picks', P.boardWhy.bb],
          ['Learn with Pep: words start on', c.words[B.word]?.en.toUpperCase(), P.boardWhy.word], ['Learn with Pep: letters start on', `${c.letters[B.letter]?.L} · ${c.letters[B.letter]?.word}`, P.boardWhy.letter]] as [string, string, string][])
          .map(([k, v, why]) => <div key={k}><b>{v}</b><span>{k}</span><small>{why}</small></div>)}</div></section>

      {E ? <EnginePlan E={E} viewer={viewer} boardNote={boardNote} collected={collectedEl} /> : null}


    </div>);
}
