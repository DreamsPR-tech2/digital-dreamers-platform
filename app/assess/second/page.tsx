'use client';
/* Recheck (Nov 30 team decision; Dec 12: the bottom half, was three): the bottom half of the children of the class with complete results take the exact same
 * screen again at the end of the lesson. Ranked by lowest total, then fewer independently correct responses,
 * then lower receptive vocabulary; the teacher settles a tie at the cut-off and may add or remove a child with a reason
 * (on the child's screen). Rules: scoring.js. The recheck is recorded on its own (r-fields) next to the first screen. */
import Link from 'next/link';
import Shell from '@/components/Shell';
import AssessNav from '@/components/AssessNav';
import { isScreened, students, summary, useRuntime, TOT } from '@/lib/runtime';
import { Avatar, LevelPill } from '@/components/ui';

export default function Page() { const rt = useRuntime(); return <Shell tab="assess">{rt.ready ? <Recheck /> : null}</Shell>; }

function Recheck() {
  const list = students(), sm = summary(), N = window.WeHelpScoring.RECHECK_WHO;
  const rows = list.map((s, i) => ({ s, r: sm.students[i] }));
  const chosen = rows.filter(x => x.r.recheck_selected).sort((a, b) => (a.r.recheck_rank ?? 99) - (b.r.recheck_rank ?? 99));
  const others = rows.filter(x => !x.r.recheck_selected && x.r.recheck_rank !== null).sort((a, b) => a.r.recheck_rank! - b.r.recheck_rank!);
  const incomplete = rows.filter(x => x.r.complete && x.r.start_total === null && !x.r.recheck_selected);
  const notYet = list.filter((s, i) => isScreened(s) && !sm.students[i].complete).length;
  const row = ({ s, r }: (typeof rows)[number], live: boolean) =>
    <div key={s.id} className="card pad row" style={{ flexWrap: 'nowrap', gap: 12, opacity: live ? 1 : .7 }}>
      <span className="pill" title="Rank">{r.recheck_rank ?? '–'}</span><Avatar name={s.name} />
      <div className="grow"><b style={{ color: 'var(--navy)' }}>{s.name}</b>
        <div className="small muted">{r.start_total !== null ? `first screen ${r.start_total}/${TOT()} · independent ${r.independent}/${TOT()} · receptive ${r.receptive}/5` : `incomplete · ${r.scored}/${TOT()} scored`}</div>
        {s.recheck_reason ? <div className="tiny muted">Teacher: {s.recheck_reason}</div> : null}</div>
      <span className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
        {r.recheck_tie ? <span className="pill re">tie</span> : null}
        {s.recheck_pick === true ? <span className="pill">added</span> : s.recheck_pick === false ? <span className="pill">removed</span> : null}
        {live && r.rescreened ? <span className={'pill ' + (r.rescreen_done ? 'ok' : 're')}>recheck {r.re_total ?? r.re_partial_total}/{TOT()}{r.re_change !== null ? ` (${r.re_change >= 0 ? '+' : ''}${r.re_change})` : ''}</span> : null}
        {live && r.re_level ? <LevelPill L={r.re_level as 1 | 2 | 3} /> : null}</span>
      <Link href={live ? `/assess/primary/?id=${s.id}&re=1` : `/assess/primary/?id=${s.id}#recheck`} className={'btn ' + (live && !r.rescreen_done ? 'warn' : 'ghost')}>
        {live ? (r.rescreen_done ? 'Open' : r.rescreened ? 'Continue' : 'Start recheck') : 'Open'}</Link>
    </div>;
  return (
    <div className="stack">
      <AssessNav current="second" />
      <p className="note"><b>Who:</b> the {N} of the children screened today with complete results{sm.recheck_complete ? ` (${sm.recheck_count} of ${sm.recheck_complete})` : ''}, ranked by lowest total, then fewer independently correct responses, then lower receptive vocabulary.
        The teacher settles a tie at the cut-off and can add or remove a child with a reason (open the child). <b>How:</b> at the end of the lesson, each takes <b>the same screen again</b>: items 3–7, same cards, prompts and accommodations.
        The recheck is recorded next to the first screen; the first screen does not change.</p>
      <div className="row"><span className="pill">{sm.recheck_complete} with complete results</span><span className="pill re">Recheck {chosen.length}</span>
        <span className="pill ok">{sm.rechecked} done</span></div>
      {notYet ? <p className="small muted">{notYet} child{notYet === 1 ? ' has' : 'ren have'} no saved initial screen yet, so the {N} can still change. <Link href="/assess/primary/">Go to Initial screen →</Link></p> : null}
      <h3>Recheck at the end ({chosen.length})</h3>
      {chosen.length ? <div className="stack sm">{chosen.map(x => row(x, true))}</div> : <p className="small muted">Nobody yet: the {N} appear here once screens are saved.</p>}
      {others.length ? <><h3>Rest of the class, by rank</h3><div className="stack sm">{others.map(x => row(x, false))}</div></> : null}
      {incomplete.length ? <><h3>Incomplete records: review separately ({incomplete.length})</h3>
        <p className="small muted">Never ranked as zero. {window.WeHelpScoring.TEACHER_FLAGS.set_level}</p><div className="stack sm">{incomplete.map(x => row(x, false))}</div></> : null}
    </div>);
}
