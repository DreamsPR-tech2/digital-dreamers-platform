'use client';
/* Assess: everything recorded during the lesson. Overview (progress of each) · Initial · Executive function · Recheck ·
 * Comprehension check, plus By part when it is switched on in Setup. Export is on every Assess page. */
import Link from 'next/link';
import { C, comp, isScreened, St, students, summary } from '@/lib/runtime';
import { useSettings } from '@/lib/settings';
import { DETAIL_HEAD, detailRows, download, toCsv } from '@/lib/export';
import { toast } from '@/components/ui';

export type AssessView = 'overview' | 'parts' | 'primary' | 'stop' | 'second' | 'board8';

/** Download everything recorded in this lesson, by student number (no names). */
export function exportLesson(kind: 'csv' | 'detail' | 'json') {
  const S = window.WeHelpScoring, d = St().get(), list = students(), sm = summary(), date = d.session.date;
  const rows = detailRows(list as never, sm.students as never, { boxes: C().boxes, compItems: S.COMP_ITEMS.map(it => ({ ...it, label: C().comp?.itemLabels?.[it.id] || it.label })) });
  if (kind === 'csv') { const name = S.csvFileName(date); download(name, S.toCSV(list.map(St().toRec), date), 'text/csv'); toast('Saved ' + name); return; }
  if (kind === 'detail') { const name = `DREAMS_${date}_detailed_responses.csv`; download(name, toCsv([DETAIL_HEAD, ...rows]), 'text/csv'); toast('Saved ' + name); return; }
  const name = `DREAMS_${date}_lesson_records.json`;
  download(name, JSON.stringify({
    exported_at: new Date().toISOString(), session: { date, site: d.session.site, class: d.session.className },
    note: 'Student numbers only, no names. Immediate lesson evidence, not lasting growth.',
    summary: { children: list.length, here: list.filter(s => s.present !== false).length, initial_complete: sm.screened, class_level: sm.class_level,
      level_counts: sm.level_counts, recheck: { selected: sm.recheck_count, done: sm.rechecked }, stops_called: d.activity.stops.length,
      stop_yes: sm.stop_yes, stop_no: sm.stop_no, stop_percent: sm.stop_percent },
    records: rows.map(([student_no, phase, task, score, mode, support, notes, recorded_at]) => ({ student_no, phase, task, score, mode, support, notes, recorded_at })),
  }, null, 2), 'application/json');
  toast('Saved ' + name);
}

export default function AssessNav({ current }: { current: AssessView }) {
  const list = students(), sm = summary(), d = St().get(), set = useSettings();
  const here = list.filter(s => s.present !== false);
  const pending = sm.students.filter(r => r.complete && r.rescreen_needed && !r.rescreen_done).length;
  const obs = list.reduce((a, s) => a + Object.keys(s.obs || {}).length, 0), max = Math.max(1, here.length * C().boxes.length);
  const stopMarked = here.filter(s => (s.stop || []).some(Boolean)).length;
  const tabs: [AssessView, string, string, string][] = [
    ['overview', '/assess/', 'Overview', 'progress so far'],
    ...(set.byPart ? [['parts', '/assess/parts/', 'By part', `${Math.round((obs / max) * 100)}% recorded`] as [AssessView, string, string, string]] : []),
    ['primary', '/assess/primary/', 'Initial', `${sm.screened} of ${here.filter(isScreened).length} done`],
    ['stop', '/assess/stop/', 'Executive function', d.activity.stops.length ? `${d.activity.stops.length} STOP${d.activity.stops.length === 1 ? '' : 's'} · ${stopMarked} children` : 'no STOPs yet'],
    ['second', '/assess/second/', 'Recheck', pending ? `${pending} waiting` : sm.rescreen_list.length ? 'all done' : 'none yet'],
    ['board8', '/assess/board8/', 'Comprehension check', `${here.filter(s => comp(s).complete).length} of ${here.length} done`],
  ];
  return (
    <div className="stack sm">
      <div className="spread"><div><h1 style={{ fontSize: '1.6em' }}>Assess</h1>
        <p className="muted small">Everything recorded during the lesson. It saves to the same class data the lead and the results see.</p></div>
        <details className="exportmenu"><summary className="btn">Export lesson data</summary>
          <div className="card pad stack sm">
            <button type="button" className="btn" onClick={() => exportLesson('detail')}>Detailed responses (CSV)</button>
            <button type="button" className="btn" onClick={() => exportLesson('csv')}>One row per child (CSV)</button>
            <button type="button" className="btn" onClick={() => exportLesson('json')}>All records (JSON)</button>
            <p className="tiny muted">Student numbers only, no names. Export before leaving.</p></div></details></div>
      <nav className="subnav" aria-label="Assess">
        {tabs.map(([k, href, label, sub]) => <Link key={k} href={href} className={current === k ? 'on' : ''} aria-current={current === k ? 'page' : undefined}>
          <b>{label}{k === 'second' && pending ? <span className="badge" style={{ marginLeft: 6 }}>{pending}</span> : null}</b><small>{sub}</small></Link>)}
      </nav>
    </div>);
}
