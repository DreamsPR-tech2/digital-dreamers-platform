'use client';
/* Initial screen (assistant): the Dec 1 Pilot Screen, 13-point scoring (Dec 10), reader level from specific items, and targeted recheck
 * (LVBD_Dec1_Pilot_Screen_9pt.html, Nov 30 2026), one page per child, laid out as that tool:
 * info · legend · items 3–7 (one row per response: Correct / Incorrect / NR + Supported; mode and support type per item)
 * · item 8 bonus · scoring summary (total, starting reader level, responses scored; teacher-set level + reason)
 * · targeted recheck (who, this child's ranking, selected, tasks and results with "Report as") · notes.
 * Rows are stored as q3…q7 / q3_sup…; scoring.applyRows() writes the scores and statuses (a1…a5) every other page reads.
 * NR and blank rows are never zero. The level is automatic once every item is marked (from the points earned when an item
 * is not scored); the teacher can change it. */
import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Shell from '@/components/Shell';
import AssessNav from '@/components/AssessNav';
import { given, meName, result, screenList, setField, St, students, summary, teacherFlagText, useRuntime, type RowMark, type ScreenItem, type Student, TOT, profile } from '@/lib/runtime';
import { flagText } from '@/lib/runtime';
import { INDICATOR, QC_B5, STATUS_ICON, todayEvidence, domainOf } from '@/lib/big5';
import { fillQuickCheck, sampleReady } from '@/lib/sample';
import { Avatar, fmtSecs, LevelPill, toast } from '@/components/ui';

const Sc = () => window.WeHelpScoring;
const CORE = () => window.WEHELP_ITEMS.filter(it => !it.optional);
const WORDS = () => Sc().BIG5;
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
const MARK_COLS: [Exclude<RowMark, null>, string][] = [['C', 'Correct (1)'], ['I', 'Incorrect (0)'], ['NR', 'NR']];
/** Column header with its running tally (how many responses are marked in that column). */
const ColHead = ({ label, n, tally }: { label: string; n: number; tally: boolean }) =>
  <th>{label}{tally ? <span className={'tally' + (n ? ' on' : '')} aria-label={`${n} marked`}>{n}</span> : null}</th>;

/* The screen tool's wording for each item (how to give it, the rows, the point range). */
const TOOL: Record<number, { title: string; pts: string; how: string; rows: () => string[]; extra?: { key: string; label: string; options: string[] } }> = {
  3: { title: 'Receptive vocabulary', pts: '0–5', how: 'Lay out all 5 picture-word cards. Ask “Show me…” for each word. 1 point per word correctly shown.',
    rows: () => WORDS().map(w => `Shows “${w}”`) },
  4: { title: 'Expressive vocabulary', pts: '0–5', how: 'Invite the student to name, sign or otherwise communicate the 5 words. 1 point per word communicated, in any mode.',
    rows: () => WORDS().map(w => `Communicates “${w}”`) },
  5: { title: 'Two-step direction', pts: '0–1', how: 'Give one fixed First/Next command. Correct when both steps are completed in order.',
    rows: () => ['Completes both steps in order'], extra: { key: 'a3_steps', label: 'Steps completed', options: ['0', '1', '2'] } },
  6: { title: 'Initial sound /h/', pts: '0–1', how: 'Initial /h/ in spoken “help”; keep print out of view. Correct when the student produces or identifies the /h/ sound.',
    rows: () => ['Produces or identifies the /h/ sound'] },
  7: { title: 'We help.', pts: '0–1', how: 'Invite the anchor sentence “We help.” using the student’s communication system. Correct when both words are communicated, in any mode.',
    rows: () => ['Communicates “We help.” (both words)'], extra: { key: 'a5_anchor', label: 'Words communicated', options: ['0', '1', '2'] } },
};

/** Change this child's screen (or the recheck, re = true) and rescore it from the rows. */
function edit(id: string, fn: (x: Student) => void, re = false) {
  setField(id, x => {
    // older records (or samples) have no rows yet: start the rows from what was stored
    const q = re ? 'rq' : 'q';
    for (const n of Sc().ITEMS) if (!Array.isArray(x[q + n])) { const r = Sc().rowsOf(St().toRec(x), n, re); x[q + n] = r.marks; x[q + n + '_sup'] = r.sups; }
    fn(x);
    Sc().applyRows(x, !!(re ? x.re_finished_at : x.finished_at), re);
  });
}
/* Field names on this screen or on the recheck (r-prefixed: r1…r5, rq3…rq7, r2_mode…). */
const fk = (k: string, re: boolean) => (re ? k.replace(/^a/, 'r') : k);

export default function Page() { return <Shell tab="assess"><Suspense fallback={null}><Screen /></Suspense></Shell>; }

function Screen() {
  const rt = useRuntime(), q = useSearchParams();
  if (!rt.ready) return null;
  const id = q.get('id');
  return id ? <OneStudent id={id} re={q.get('re') === '1'} /> : <Roster />;
}

function status(s: Student) {
  const r = result(s), core = CORE(), started = core.some(it => given(s[it.key + '_status']) || given(s[it.key])) || Sc().ITEMS.some(n => Array.isArray(s['q' + n]) && (s['q' + n] as RowMark[]).some(Boolean));
  if (r.invalid) return { cls: 'flag', pill: <span className="pill re" title={r.invalid}>Old 0–3 scores · screen again</span> };
  if (!r.complete) return { cls: started ? 'part' : '', pill: <span className="pill wait">{started ? `In progress · ${r.scored} of ${TOT()} scored` : 'Not screened'}</span> };
  return { cls: r.rescreen_needed && !r.rescreen_done ? 'flag' : r.needs_teacher_level ? 'flag' : 'done', pill: <>
    {r.start_total !== null ? <span className="pill">{r.start_total}/{TOT()}</span> : <span className="pill">Incomplete · {r.scored}/{TOT()} scored</span>}
    {r.needs_teacher_level ? <span className="pill re">Teacher sets level</span> : <><span title={r.level_reason || ''}><LevelPill L={r.start_level} /></span>{r.level_override ? <span className="pill">set by teacher</span> : null}</>}
    {r.teacher_flags.includes('zero_total') ? <span className="pill re">Total 0 · review</span> : null}
    {r.rescreen_needed ? (r.rescreen_done ? <span className="pill ok">Recheck {r.re_total ?? r.re_partial_total}/{TOT()}</span> : <span className="pill re">Recheck at the end</span>) : null}</> };
}

function Roster() {
  const router = useRouter(), sm = summary(), list = screenList(), d = St().get();   // Dec 14: only the children who take the screen
  return (
    <div className="stack">
      <AssessNav current="primary" />
      <div className="spread"><p className="muted small">One-to-one, 90 to 120 seconds per child, flexible for access needs. Items 3–7 = 0 to {TOT()} points (item 8 bonus is never added).
        Reader level: understood fewer than {Sc().PLACEMENT.l1UnderstoodBelow} of 5 words → Level 1 · understood all 5, said {Sc().PLACEMENT.l3Said} or more, “We help.” on their own and the two-step direction → Level 3 · everyone else → Level 2. The {Sc().RECHECK_WHO} then take the same screen again at the end (Recheck).</p>
        <div className="row"><span className="pill">{sm.screened} of {list.length} screened</span>{sm.class_level ? <><span className="pill">Class level so far</span><LevelPill L={sm.class_level} /></> : null}
          {d.demo && sampleReady(d) && !sm.screened ? <button type="button" className="btn ghost sm" onClick={() => { St().update(x => fillQuickCheck(x, St().now(), false)); toast('Sample screens for the 8 demo children'); }}>Fill sample screens</button> : null}</div></div>
      <div className="roster">{list.map(s => { const st = status(s); return (
        <button type="button" key={s.id} className={'stu ' + st.cls} onClick={() => router.push(`/assess/primary/?id=${s.id}`)}>
          <span className="top"><Avatar name={s.name} /><span><span className="muted tiny">#{s.no}</span><br /><b>{s.name}</b></span>{s.present === false ? <span className="pill wait" style={{ marginLeft: 'auto' }}>not here</span> : null}</span>
          <span className="row" style={{ gap: 5 }}>{st.pill}</span></button>); })}</div>
    </div>);
}

function OneStudent({ id, re }: { id: string; re: boolean }) {
  const router = useRouter();
  const s0 = St().student(id);
  useEffect(() => { // start the clock the first time this child is opened (same as the pilot)
    if (!s0) return;
    if (!s0.started_at) setField(id, x => { x.started_at = St().now(); if (!x.screened_by) x.screened_by = meName(); });
    if (re && !s0.re_started_at) setField(id, x => { x.re_started_at = St().now(); });
  }, [id, re, s0]);
  if (!s0) return <div className="empty">This child isn’t on the roster. <button className="btn" onClick={() => router.push('/assess/primary/')}>Back to the roster</button></div>;
  const s = s0, r = result(s), saved = !!s.finished_at;
  if (re) return <RecheckScreen s={s} />;
  const save = () => {
    edit(id, x => { x.finished_at = x.finished_at || St().now(); if (!x.screened_by) x.screened_by = meName(); });
    toast(`${s.name}: screen saved`);
  };
  return (
    <div className="stack p9">
      <div className="scr-top"><button className="btn ghost" type="button" onClick={() => router.push('/assess/primary/')}>← Roster</button><Avatar name={s.name} /><span className="who">{s.name}</span>
        {saved ? <span className="pill ok">Saved</span> : <span className="pill wait">Not saved yet</span>}<Clock s={s} /></div>
      <div className="p9-head card pad">
        <h1>Little Voices, Big DREAMS</h1>
        <div className="sub">Unit 3: Community Helpers · Dec 1 Pilot Screen</div>
        <div className="sub2">{TOT()}-point scoring key · reader level from specific items · targeted recheck</div>
        <div className="p9-info">
          <label><span>Student</span><input type="text" value={s.name} readOnly /></label>
          <label><span>Screener</span><input type="text" defaultValue={s.screened_by || meName()} onChange={e => { const v = e.target.value; setField(id, x => { x.screened_by = v; }); }} /></label>
          <label><span>Date</span><input type="date" defaultValue={(s.screen_date as string) || St().get().session.date} onChange={e => { const v = e.target.value; setField(id, x => { x.screen_date = v; }); }} /></label>
          <label><span>Collected</span><select value={s.collected || ''} onChange={e => { const v = e.target.value || null; setField(id, x => { x.collected = v; }); }}>
            <option value="">Select</option>{Sc().COLLECTED.map(c => <option key={c}>{c}</option>)}</select></label>
        </div>
        <div className="p9-legend">
          <strong>Correct = 1 point &nbsp;|&nbsp; Incorrect = 0 points &nbsp;|&nbsp; NR = no response (not scored)</strong>
          <span>Tap one result per row. Tap it again to clear it. A blank row means the item was not administered.</span>
          <span>Tick Supported when the student needed a prompt or a model. Leave it blank for an independent response.</span>
          <span>Any response mode counts: speech, point, eye gaze, gesture, sign, AAC. Mode and support are recorded and do not change the points.</span>
          <span>Total = Items 3 to 7 = 0 to 9. Item 8 is a bonus and is never added. Target time: 90 to 120 seconds per student, kept flexible for access needs.</span>
        </div>
      </div>
      {CORE().map(it => <ItemCard key={it.n} s={s} it={it} />)}
      <BonusCard s={s} />
      <ScoringSummary s={s} />
      <Recheck s={s} />
      <div className="card pad stack sm"><label className="p9-lbl" htmlFor="p9notes">Notes</label>
        <textarea id="p9notes" className="p9-notes" defaultValue={s.screen_notes || ''} onChange={e => { const v = e.target.value; setField(id, x => { x.screen_notes = v; }); }} /></div>
      <Evidence s={s} />
      <div className="navrow noprint">
        <button type="button" className="btn" onClick={() => window.print()}>Print</button>
        <button type="button" className="btn ghost" onClick={() => { if (!confirm(`Clear all of ${s.name}’s screen scores and information?`)) return; clearScreen(id); }}>Clear all</button>
        <span className="grow" />
        <button type="button" className="btn pri big" onClick={() => { save(); router.push('/assess/primary/'); }}>Save</button>
      </div>
      {r.unscored.length && saved ? <p className="small muted">Item {r.unscored.join(', ')} not scored (no response or not administered): the level comes from the {r.partial_total} points earned.</p> : null}
    </div>);
}

/** The recheck: items 3–7 at the end of the lesson, asking only the responses not correct on their own the first time (Dec 12);
 * each response counts as the better of both tries (scoring.js recheckRows), written to the r-fields. */
function RecheckScreen({ s }: { s: Student }) {
  const router = useRouter(), r = result(s), saved = !!s.re_finished_at;
  const save = () => { edit(s.id, x => { x.re_finished_at = x.re_finished_at || St().now(); x.re_by = x.re_by || meName(); }, true); toast(`${s.name}: recheck saved`); };
  return (
    <div className="stack p9">
      <div className="scr-top"><button className="btn ghost" type="button" onClick={() => router.push('/assess/second/')}>← Recheck list</button><Avatar name={s.name} /><span className="who">{s.name}</span>
        <span className="pill re">Recheck</span>{saved ? <span className="pill ok">Saved</span> : <span className="pill wait">Not saved yet</span>}</div>
      <div className="note"><b>Recheck: only what they missed.</b> The child keeps every point from the first screen. Responses correct on their own are kept and not asked again;
        give only the rest, exactly as in the first screen (same cards, prompts and accommodations). Each response counts as the better of the two tries, so the recheck can only stay the same or go up. First screen: <b>{r.start_total ?? r.partial_total}/{TOT()}</b>{r.start_level ? <> · Level {r.start_level}</> : null}.</div>
      {CORE().map(it => <ItemCard key={it.n} s={s} it={it} re />)}
      <section className="card pad stack sm p9-sec">
        <h2>Recheck result</h2>
        <div className="p9-tiles">
          <div className="tile"><div className="n">{r.start_total ?? '–'}</div><div className="t">first screen, of {TOT()}</div></div>
          <div className="tile"><div className="n">{r.re_total ?? r.re_partial_total}</div><div className="t">recheck, of {TOT()}{r.re_total === null ? ' (so far)' : ''}</div></div>
          <div className="tile"><div className="n">{r.re_change === null ? '–' : (r.re_change >= 0 ? '+' : '') + r.re_change}</div><div className="t">change{r.re_level ? ` · recheck Level ${r.re_level}` : ''}</div></div>
        </div>
        <p className="p9-note">The better of the two tries counts for each response, so nothing from the first screen is lost. A response asked again and left blank keeps the first screen’s answer once the recheck is saved.</p>
      </section>
      <div className="navrow noprint"><span className="grow" />
        <button type="button" className="btn pri big" onClick={() => { save(); router.push('/assess/second/'); }}>Save</button></div>
    </div>);
}

function clearScreen(id: string) {
  setField(id, x => {
    for (const n of Sc().ITEMS) { delete x['q' + n]; delete x['q' + n + '_sup']; const k = Sc().KEY[n]; x[k] = null; x[k + '_status'] = null; x[k.replace(/^a/, 'r')] = null; x[k.replace(/^a/, 'r') + '_status'] = null; }
    for (const k of ['a1_words', 'a2_count', 'a2_mode', 'a2_support', 'a3_steps', 'a3_in_order', 'a3_mode', 'a3_support', 'a4_mode', 'a4_support', 'a5_anchor', 'a5_mode', 'a5_support',
      'a1_mode', 'a1_support', 'bonus', 'bonus_mode', 'bonus_support', 'level_override', 'level_override_reason', 'level_override_by', 'rc', 'recheck_pick', 'recheck_reason',
      'collected', 'screen_notes', 'finished_at', 'started_at', 'screen_date']) delete x[k];
    x.zero_notes = {};
  });
}

function Clock({ s }: { s: Student }) {
  const from = s.started_at, to = s.finished_at;
  const [, tick] = useState(0);
  useEffect(() => { if (!from || to) return; const t = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(t); }, [from, to]);
  if (!from) return <span className="clock" />;
  const ms = (to ? Date.parse(to) : Date.now()) - Date.parse(from);
  return <span className={'clock' + (ms > 120000 ? ' slow' : '')}>⏱ {fmtSecs(ms)}</span>;
}

function Wait5() {
  const [st, setSt] = useState<'' | 'run' | 'end'>(''), t = useRef<ReturnType<typeof setTimeout>>(undefined);
  return <button type="button" className={'btn wait5 sm ' + st} onClick={() => { setSt(''); requestAnimationFrame(() => setSt('run')); clearTimeout(t.current); t.current = setTimeout(() => setSt('end'), 5000); }}><i />⏱ Wait 5 s</button>;
}

function Sel({ label, value, options, first = 'Select', onChange }: { label: string; value: string; options: [string, string][]; first?: string; onChange: (v: string | null) => void }) {
  // a value stored before the 9-point tool (e.g. mode "Spanish" or "pointing") still shows instead of falling back to "Select"
  if (value && !options.some(([v]) => v === value)) options = [...options, [value, value]];
  return <label className="p9-sel"><span>{label}</span><select value={value} onChange={e => onChange(e.target.value || null)}>
    <option value="">{first}</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>;
}
const MODES = (): [string, string][] => Sc().RESPONSE_MODES.map(m => [m, m]);
const SUPPORT_TYPES: [string, string][] = [['prompt', 'Prompt'], ['model', 'Model']];

function ItemCard({ s, it, re = false }: { s: Student; it: ScreenItem; re?: boolean }) {
  const n = it.n, k = fk(it.key, re), q = re ? 'rq' : 'q', tool = TOOL[n], rec = St().toRec(s);
  const rows = Sc().rowsOf(rec, n, re), saved = !!(re ? s.re_finished_at : s.finished_at);
  // Dec 12: on the recheck, rows correct on their own the first time are kept (locked); the score is the better of both
  const first = re ? Sc().rowsOf(rec, n, false) : null, kept = (ri: number) => !!first && first.marks[ri] === 'C' && !first.sups[ri];
  const sc = Sc().scoreRows(n, re ? Sc().recheckRows(rec, n, saved) : rows, saved);
  const allKept = re && tool.rows().every((_, ri) => kept(ri));
  const FIRST: Record<string, string> = { C: 'correct with support', I: 'incorrect', NR: 'no response' };
  const b5 = QC_B5[it.key];
  const setMark = (ri: number, m: Exclude<RowMark, null>) => edit(s.id, x => { const a = (x[q + n] as RowMark[]).slice(); a[ri] = a[ri] === m ? null : m; x[q + n] = a; }, re);
  const setSup = (ri: number) => edit(s.id, x => { const a = (x[q + n + '_sup'] as boolean[]).slice(); a[ri] = !a[ri]; x[q + n + '_sup'] = a; }, re);
  return (
    <section className="p9-item card">
      <h2><span>Item {n}. {tool.title}</span><span className="pts">{tool.pts} points</span></h2>
      <div className="body">
        <div className="how">{tool.how}</div>
        {it.rule ? <div className="p9-rule"><b>Scoring:</b> {it.rule}</div> : null}
        <div className="row" style={{ gap: 8 }}><span className="small"><b>Say:</b> {it.say}</span><Wait5 />
          {b5 ? <span className="tiny muted" style={{ marginLeft: 'auto' }}><span className="sw" style={{ background: domainOf(b5).color }} /> Big 5: {INDICATOR[b5].text}</span> : null}</div>
        {allKept ? <div className="p9-kept"><b>Kept from the first screen: {sc.score ?? 0}/{Sc().MAX[n]}.</b> Every response was correct on their own, so nothing is asked again.</div> :
        <table className="p9-tab"><thead><tr><th className="w">Response</th>{MARK_COLS.map(([m, l]) => <ColHead key={l} label={l} n={rows.marks.filter(x => x === m).length} tally={m !== 'NR'} />)}<th className="supc">Supported</th></tr></thead>
          <tbody>{tool.rows().map((label, ri) => kept(ri)
            ? <tr key={ri} className="kept"><td>{label}</td><td colSpan={MARK_COLS.length + 1} className="keptc">✓ Kept: correct on their own on the first screen</td></tr>
            : <tr key={ri}><td>{label}{re && first ? <small className="p9-first">First screen: {first.marks[ri] ? FIRST[first.marks[ri]!] : 'not given'}</small> : null}</td>
            {MARK_COLS.map(([m, l]) => { const on = rows.marks[ri] === m;
              return <td key={m} className="box"><button type="button" className={'tick m' + m + (on ? ' on' : '')} aria-pressed={on} aria-label={`${label}: ${l}`} onClick={() => setMark(ri, m)}>{on ? '✓' : ''}</button></td>; })}
            <td className="box supc"><button type="button" className={'tick sup' + (rows.sups[ri] ? ' on' : '')} aria-pressed={rows.sups[ri]} aria-label={`${label}: supported`} onClick={() => setSup(ri)}>{rows.sups[ri] ? '✓' : ''}</button></td>
          </tr>)}</tbody></table>}
        <div className="p9-row2">
          <Sel label="Response mode" value={String(s[k + '_mode'] || '')} options={MODES()} onChange={v => setField(s.id, x => { x[k + '_mode'] = v; })} />
          <Sel label="Support type, if any" first="None" value={String(s[k + '_support'] === 'independent' ? '' : s[k + '_support'] || '')} options={SUPPORT_TYPES} onChange={v => setField(s.id, x => { x[k + '_support'] = v; })} />
          {tool.extra ? (() => { const ek = fk(tool.extra.key, re); return <Sel label={tool.extra.label} value={given(s[ek]) ? String(s[ek]) : ''} options={tool.extra.options.map(o => [o, o])}
            onChange={v => setField(s.id, x => { x[ek] = v === null ? null : +v; if (n === 5) x[fk('a3_in_order', re)] = v === '2' ? (x[q + '5'] as RowMark[])?.[0] === 'C' : null; })} />; })() : null}
        </div>
        <div className="p9-status">{sc.text}{sc.status === 'not_administered' ? 'Not administered' : ''}</div>
      </div>
    </section>);
}

function BonusCard({ s }: { s: Student }) {
  return (
    <section className="p9-item card">
      <h2><span>Item 8. Bonus: sentence building</span><span className="pts">Not scored</span></h2>
      <div className="body">
        <div className="how">Offer a contextual sentence frame to students ready for a greater challenge (“I see a ___.”). Never added to the total and never rechecked.</div>
        <div className="p9-row2">
          <Sel label="Bonus result" first="Not offered" value={s.bonus && s.bonus !== 'Not offered' ? s.bonus : ''} options={(['Completed', 'Attempted'] as const).map(b => [b, Sc().BONUS_LABEL[b]])}
            onChange={v => setField(s.id, x => { x.bonus = v; })} />
          <Sel label="Response mode" value={String(s.bonus_mode || '')} options={MODES()} onChange={v => setField(s.id, x => { x.bonus_mode = v; })} />
          <Sel label="Support type, if any" first="None" value={String(s.bonus_support || '')} options={SUPPORT_TYPES} onChange={v => setField(s.id, x => { x.bonus_support = v; })} />
        </div>
      </div>
    </section>);
}

function ScoringSummary({ s }: { s: Student }) {
  const r = result(s), saved = !!s.finished_at, rec = St().toRec(s), rs = Sc().rowSummary(rec);
  const anyMark = Sc().ITEMS.some(n => Sc().rowsOf(rec, n).marks.some(Boolean));
  const total = r.start_total ?? r.partial_total ?? 0;
  const complete = r.start_total !== null;
  const flag = !anyMark ? '' : complete && r.start_total === 0 ? teacherFlagText('zero_total')
    : r.complete && !complete ? teacherFlagText('set_level') : '';
  const notes = r.complete ? r.flags.map(flagText) : [];
  return (
    <section className="card pad stack sm p9-sec">
      <h2>Scoring Summary</h2>
      <div className="p9-tiles">
        <div className="tile"><div className="n">{total}</div><div className="t">points of {TOT()}</div></div>
        <div className="tile"><div className="n">{r.auto_level ? 'Level ' + r.auto_level : '–'}</div><div className="t">Starting reader level</div></div>
        <div className="tile"><div className="n">{rs.scored} / {TOT()}</div><div className="t">Responses scored</div></div>
      </div>
      {anyMark ? <p className="small"><b>{profile(r.items)}</b>{r.level_reason ? <><br /><span className="muted">Level {r.auto_level}: {r.level_reason}</span></> : null}</p> : null}
      {flag ? <div className="p9-flag">{flag}</div> : null}
      <table className="p9-tab ctr"><thead><tr><th>Item</th><th>Points</th><th>Max</th><th>Status</th></tr></thead><tbody>
        {Sc().ITEMS.map(n => { const it = rs.items[n], rowsN = Sc().rowsOf(rec, n), marked = rowsN.marks.some(Boolean);
          return <tr key={n}><td>{n}. {TOOL[n].title}</td><td>{it.done || it.score ? it.score : '–'}</td><td>{Sc().MAX[n]}</td>
            <td>{it.done ? 'Scored' : marked ? 'Incomplete or not scored' : 'Not administered'}</td></tr>; })}</tbody></table>
      <p className="p9-note">Reader level (Dec 10): understood fewer than {Sc().PLACEMENT.l1UnderstoodBelow} of the 5 words (item 3) → Level 1. Understood all {Sc().PLACEMENT.l3Understood}, said {Sc().PLACEMENT.l3Said} or more (item 4), “We help.” without the Supported tick (item 7) and the two-step direction (item 5) → Level 3. Everyone else → Level 2. The total does not set the level. The level is set automatically once every item is marked; an item that is not scored never counts as 0. A total of 0 is flagged for the teacher. The teacher can change the level below.</p>
      {notes.length ? <div className="reco">{notes.map(t => <div key={t}>{t}</div>)}</div> : null}
      <div className="p9-two">
        <Sel label="Teacher-set level" first="No change" value={r.level_override ? String(r.level_override) : ''} options={[['1', 'Level 1'], ['2', 'Level 2'], ['3', 'Level 3']]}
          onChange={v => setField(s.id, x => { x.level_override = v ? +v : null; x.level_override_by = meName(); x.level_override_at = St().now(); })} />
        <label className="p9-sel"><span>Reason for teacher-set level</span><input type="text" defaultValue={s.level_override_reason || ''} onChange={e => { const v = e.target.value; setField(s.id, x => { x.level_override_reason = v; }); }} /></label>
      </div>
      {r.complete ? <div className="row small"><span className="muted">Starting level used today:</span>{r.start_level ? <LevelPill L={r.start_level} /> : <span className="pill re">teacher to set</span>}
        {r.level_override ? <span className="muted">set by {s.level_override_by || 'teacher'}</span> : null}</div>
        : !saved ? <p className="small muted">Save the screen when you are done; blank rows are then recorded as not administered.</p> : null}
    </section>);
}

function Recheck({ s }: { s: Student }) {
  const router = useRouter(), sm = summary(), list = students(), ix = list.findIndex(x => x.id === s.id), r = sm.students[ix];
  const N = Sc().RECHECK_WHO;
  const anyMark = Sc().ITEMS.some(n => Sc().rowsOf(St().toRec(s), n).marks.some(Boolean));
  const rank = !anyMark ? 'not scored yet'
    : (r.start_total === null ? 'incomplete record · ' : '') + `total ${r.start_total ?? r.partial_total} of ${TOT()} · independently correct ${r.independent} of ${TOT()} · receptive vocabulary ${r.receptive} of 5`;
  return (
    <section className="card pad stack sm p9-sec" id="recheck">
      <h2>Recheck</h2>
      <p className="p9-note"><b>Who:</b> the {N} of the children screened today with complete results{sm.recheck_complete ? ` (${sm.recheck_count} of ${sm.recheck_complete} screened)` : ''}. Ranked by lowest total, then fewer independently correct responses, then lower receptive vocabulary.
        The teacher settles a tie at the cut-off and may add or remove a child with a reason. Incomplete records are never ranked as zero.</p>
      <p className="p9-note"><b>How:</b> at the end of the lesson, the child takes <b>this same screen again</b> (items 3–7, same cards, prompts and accommodations). It is recorded on its own and compared with the first screen.</p>
      <p className="p9-note"><b>This child, for ranking:</b> {rank}{r.recheck_rank ? ` · ranks ${r.recheck_rank} of ${sm.recheck_complete}` : ''}</p>
      {r.recheck_tie ? <span className="pill re">Tie at the cut-off: teacher decides</span> : null}
      <label className="p9-pick"><input type="checkbox" checked={r.recheck_selected} onChange={e => { const on = e.target.checked;
        setField(s.id, x => { x.recheck_pick = on === r.recheck_auto ? null : on; }); }} /> Recheck this child{r.recheck_auto ? ` (in the ${N})` : ''}
        {s.recheck_pick === true || s.recheck_pick === false ? <span className="pill">{s.recheck_pick ? 'added' : 'removed'} by the teacher</span> : null}</label>
      <label className="p9-sel"><span>Reason, if added or removed by the teacher</span><input type="text" defaultValue={s.recheck_reason || ''} onChange={e => { const v = e.target.value; setField(s.id, x => { x.recheck_reason = v; }); }} /></label>
      {r.recheck_selected ? <div className="row">
        {r.rescreened ? <span className="pill">{r.start_total ?? '–'} → {r.re_total ?? r.re_partial_total}/{TOT()}{r.re_change !== null ? ` (${r.re_change >= 0 ? '+' : ''}${r.re_change})` : ''}</span> : null}
        <button type="button" className="btn warn" onClick={() => router.push(`/assess/primary/?id=${s.id}&re=1`)}>{r.rescreen_done ? 'Open the recheck' : r.rescreened ? 'Continue the recheck' : 'Start the recheck'}</button></div> : null}
    </section>);
}

function Evidence({ s }: { s: Student }) {
  const ev = Object.values(todayEvidence(s)).filter(e => e.source.startsWith('Primary'));
  if (!ev.length) return null;
  return <div className="stack sm noprint"><h3>Big 5 evidence from this screen</h3><div className="b5ev">{ev.map(e =>
    <span key={e.ind} className="chip" title={e.source}><span className="sw" style={{ background: domainOf(e.ind).color }} />{STATUS_ICON[e.status]} {INDICATOR[e.ind].text}</span>)}</div></div>;
}
