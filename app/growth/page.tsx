'use client';
/* Growth (Dec 8, 2026): checkpoints and the six headline metrics DREAMS proposes for a department of education
 * (design plan, "Long-term review and growth"). Built by lib/engine/growth.ts from the same observation log as the
 * Tomorrow page: no new scoring, only the engine's stages as of each checkpoint date, counted. Checkpoints are kept on
 * this device until the checkpoint tables (supabase/migrations/20261208100000_growth_checkpoints.sql) are applied. */
import { useMemo, useState } from 'react';
import Shell, { isObserver } from '@/components/Shell';
import { useRuntime } from '@/lib/runtime';
import { useEngine } from '@/lib/engine/useEngine';
import { checkpointCsv, growthReport, type CheckpointDef, type Movement } from '@/lib/engine/growth';
import { STAGES, type Stage } from '@/lib/engine/engine';
import { DEPR, stdName } from '@/lib/standards';
import { toast } from '@/components/ui';
import { flagOn } from '@/lib/flags';

// Behind the 'growth' flag (Dec 8): hidden from the menu, and this page says so, unless the flag is on (lib/flags.ts)
export default function Page() { const rt = useRuntime(); return <Shell tab="growth">{rt.ready ? (flagOn('growth') ? <Growth /> : <p className="empty">Growth isn’t turned on for this site yet.</p>) : null}</Shell>; }

const pct = (x: number | null) => (x === null ? '–' : Math.round(x * 100) + '%');
const num = (x: number | null, d = 0) => (x === null ? '–' : x.toFixed(d));
const fmt = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const SHORT: Record<Stage, string> = { 'Not enough evidence': 'NEE', 'Not yet': 'Not yet', Acquiring: 'Acq.', Independent: 'Ind.', Generalized: 'Gen.', Maintained: 'Maint.' };
const read = <T,>(k: string, f: T): T => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? f; } catch { return f; } };

function Growth() {
  const E = useEngine(), viewer = isObserver();
  const KEY = `dreams-checkpoints:v1:${E?.scope || ''}`;
  const [ver, setVer] = useState(0), [name, setName] = useState(''), [date, setDate] = useState('');
  const days = useMemo(() => [...new Set((E?.input.obs || []).map(o => o.date))].sort(), [E]);
  const saved = useMemo(() => read<CheckpointDef[]>(KEY, []), [KEY, ver]); // eslint-disable-line react-hooks/exhaustive-deps
  const defs: CheckpointDef[] = saved.length ? saved : days.length ? [{ name: 'First record', date: days[0] }, ...(days.at(-1) !== days[0] ? [{ name: 'Latest', date: days.at(-1)! }] : [])] : [];
  const R = useMemo(() => (E && defs.length ? growthReport(E.input, defs, { groupsOf: c => ({ 'Response mode': String(E.input.roster.find(k => k.child === c)?.responseMode || 'Not recorded') }), minGroup: 10 }) : null),
    [E, JSON.stringify(defs)]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!E) return null;
  const save = (list: CheckpointDef[]) => { localStorage.setItem(KEY, JSON.stringify(list)); setVer(v => v + 1); };
  const add = () => { if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { toast('Pick a date'); return; } save([...defs, { name: name.trim() || fmt(date), date }].sort((a, b) => (a.date < b.date ? -1 : 1))); setName(''); setDate(''); };
  const csv = () => { if (!R) return; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([checkpointCsv(R)], { type: 'text/csv' }));
    a.download = `dreams-checkpoints-${defs.at(-1)?.date}.csv`; document.body.appendChild(a); a.click(); a.remove(); };
  const nameOf = (c: string) => (DEPR[c]?.text ? `${c} · ${DEPR[c].text}` : c);

  if (!R || !days.length) return (
    <div className="card pad stack"><h2>Growth</h2><p className="muted">Nothing recorded yet. Growth is built from the lesson records saved day by day; it needs at least one day of records.</p></div>);
  const last = R.checkpoints.at(-1)!, mv = R.movement.at(-1);
  const headline: [string, string, string][] = [
    ['Moved up', mv ? pct(mv.compared - mv.firstEvidence - mv.matrix['Not enough evidence']['Not enough evidence'] ? mv.up / (mv.compared - mv.firstEvidence - mv.matrix['Not enough evidence']['Not enough evidence']) : null) : '–', mv ? `${mv.up} of the child × standard pairs with a stage at ${mv.from} moved up by ${mv.to}` : 'Needs two checkpoints'],
    ['Pace to Independent', num(median(R.pace.map(p => p.medianDays).filter((x): x is number => x !== null))), 'median school days from first evidence, across standards'],
    ['Lasting mastery', pct(R.lasting.share), `${R.lasting.generalizedOrMaintained} of ${R.lasting.withStage} at Generalized or Maintained`],
    ['On track', pct(R.onTrack.share), `${R.onTrack.atOrAboveIndependent} of ${R.onTrack.rows} at Independent or above`],
    ['Right in the other language', pct(R.byLanguage.find(b => b.language === 'English')?.otherLanguageShare ?? null), 'of English misses: knows it, building English'],
    ['Change within 3 days', pct(R.responsiveness.shareChangedWithin3), `${R.responsiveness.changedWithin3} of ${R.responsiveness.notYetEpisodes} Not yet episodes`],
  ];

  return (
    <div className="stack">
      <div className="hero">
        <div><div className="hk">Growth · checkpoints and six metrics</div><h1>{defs.length > 1 ? `${defs[0].name} → ${last.name}` : last.name}</h1>
          <p>Proposed by DREAMS as the reporting standard: growth first (where children who started at each stage got to), then status. Every number is the engine&rsquo;s own stages as of each checkpoint, counted, with the evidence behind it.</p></div>
        <div className="row noprint" style={{ justifyContent: 'flex-end', gap: 8 }}>
          <button className="btn white" type="button" onClick={csv}>⬇ Export checkpoints (CSV, no names)</button>
          <button className="btn white" type="button" onClick={() => window.print()}>Print</button></div>
      </div>

      <section className="card pad stack sm">
        <div className="tiny muted">Config {R.configVersion} (default, not yet reviewed by the experts) · {E.input.obs.length} observations from {fmt(days[0])} to {fmt(days.at(-1)!)} on this device.
          {R.notes.length ? ' ' + R.notes.join(' ') : ''}</div>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>{R.checkpoints.map(c => <span key={c.name + c.date} className="pill blue">{c.name} · {fmt(c.date)}
          {!viewer && saved.length ? <button type="button" className="linkbtn noprint" aria-label={`Remove ${c.name}`} onClick={() => save(saved.filter(x => !(x.name === c.name && x.date === c.date)))}> ×</button> : null}</span>)}</div>
        {viewer ? null : <div className="row noprint" style={{ gap: 8, flexWrap: 'wrap' }}>
          <input aria-label="Checkpoint name" placeholder="Name (e.g. Fall)" style={{ width: 200 }} value={name} onChange={e => setName(e.target.value)} />
          <input aria-label="Checkpoint date" type="date" style={{ width: 180 }} value={date} onChange={e => setDate(e.target.value)} />
          <button className="btn small" type="button" onClick={add}>Add checkpoint</button>
          {!saved.length ? <span className="tiny muted">Showing the first and latest recorded days until you add checkpoints (proposed: fall, winter, spring).</span> : null}</div>}
      </section>

      <section className="card pad stack sm"><h2 className="stepttl"><i>1</i>Headline metrics <span className="muted small">at {last.name}</span></h2>
        <div className="tstats">{headline.slice(0, 5).map(([k, v, s]) => <div key={k}><b>{v}</b><span>{k}</span><small>{s}</small></div>)}</div>
        <div className="tstats four">{headline.slice(5).map(([k, v, s]) => <div key={k}><b>{v}</b><span>{k}</span><small>{s}</small></div>)}
          <div><b>{pct(R.responsiveness.shareWorking)}</b><span>Changes working</span><small>{R.responsiveness.changesWorking} of {R.responsiveness.changesJudged} judged</small></div>
          <div><b>{pct(R.lasting.retentionRate)}</b><span>Retention checks passed</span><small>{R.lasting.retentionPassed} of {R.lasting.retentionChecks}</small></div>
          <div><b>{num(R.responsiveness.medianDaysOut)}</b><span>Days to leave Not yet</span><small>median school days</small></div></div>
      </section>

      {R.movement.map(m => <MovementTable key={m.from + m.to} m={m} />)}

      <section className="card pad stack sm"><h2 className="stepttl"><i>3</i>By standard <span className="muted small">at {last.name}</span></h2>
        <div className="tablewrap"><table className="res"><thead><tr><th>Skill</th><th>Language</th><th>Children</th><th>On track</th><th>Lasting</th><th>Started</th><th>Reached Independent</th><th>Median days</th></tr></thead>
          <tbody>{[...new Set(last.rows.map(r => r.standard))].map(std => {
            const rows = last.rows.filter(r => r.standard === std), p = R.pace.find(x => x.standard === std);
            const on = rows.filter(r => ['Independent', 'Generalized', 'Maintained'].includes(r.stage) || ['Independent', 'Generalized', 'Maintained'].includes(r.priorBest || '')).length;
            const lasts = rows.filter(r => ['Generalized', 'Maintained'].includes(r.stage) || ['Generalized', 'Maintained'].includes(r.priorBest || '')).length;
            return <tr key={std}><td><span className="std" title={`${std} · ${DEPR[std]?.text ?? ''}`}><b>{stdName(std)}</b> <small className="dcode">{std}</small></span></td><td className="small">{rows[0]?.target || '–'}</td><td className="n">{rows.length}</td>
              <td className="n">{on}</td><td className="n">{lasts}</td><td className="n">{p?.started ?? 0}</td><td className="n">{p?.reached ?? 0}</td><td className="n">{num(p?.medianDays ?? null)}</td></tr>; })}</tbody></table></div>
      </section>

      {R.byLanguage.length ? <section className="card pad stack sm"><h2 className="stepttl"><i>4</i>By language <span className="muted small">English and Spanish are never merged</span></h2>
        <div className="tablewrap"><table className="res"><thead><tr><th>Target language</th><th>On track</th><th>Lasting mastery</th><th>Reached Independent</th><th>Right in the other language</th></tr></thead>
          <tbody>{R.byLanguage.map(b => <tr key={b.language}><td>{b.language}</td><td className="n">{pct(b.onTrack.share)} <span className="tiny muted">({b.onTrack.atOrAboveIndependent}/{b.onTrack.rows})</span></td>
            <td className="n">{pct(b.lasting.share)}</td><td className="n">{b.pace.reached} of {b.pace.started}</td><td className="n">{pct(b.otherLanguageShare)}</td></tr>)}</tbody></table></div>
        <p className="tiny muted">No Español standards have records yet, so Spanish growth will appear once Spanish instruction is captured.</p></section> : null}

      <section className="card pad stack sm"><h2 className="stepttl"><i>5</i>Evidence quality and reach</h2>
        <div className="tablewrap"><table className="res"><thead><tr><th>Checkpoint</th><th>Child × standard</th><th>With enough evidence</th><th>Answers each</th><th>No-response rate</th></tr></thead>
          <tbody>{R.evidence.map(e => <tr key={e.checkpoint}><td>{e.checkpoint}</td><td className="n">{e.rows}</td><td className="n">{pct(e.shareEnough)} <span className="tiny muted">({e.withEnoughEvidence})</span></td>
            <td className="n">{num(e.answersPerRow, 1)}</td><td className="n">{pct(e.noResponseRate)}</td></tr>)}</tbody></table></div>
        {R.focusByGroup.length ? <p className="small">Focus slots by {R.focusByGroup[0].dimension.toLowerCase()}: {R.focusByGroup.map(g => g.suppressed ? `${g.group}: fewer than 10 children, not shown` : `${g.group}: ${num(g.ratioToMean, 2)}× the class mean${g.flagged ? ' (below 0.75: check)' : ''}`).join(' · ')}</p> : null}
        <p className="tiny muted">Groups smaller than 10 children are never reported. A metric built on thin evidence is labeled, not hidden.</p>
      </section>

      <section className="card pad stack sm"><h2 className="stepttl"><i>6</i>SEL and executive function <span className="muted small">observations, never growth scores</span></h2>
        {R.observationProfile.length ? R.observationProfile.map(p => <div key={p.code} className="small">• <b>{nameOf(p.code)}</b>: {Object.entries(p.byOutcome).map(([k, v]) => `${k} ${v}`).join(' · ')}</div>)
          : <p className="small muted">No SEL or executive-function observations are recorded yet; the Go/Stop grid will feed K.CR1.1.E once it is saved as an observation.</p>}
      </section>
    </div>);
}

function MovementTable({ m }: { m: Movement }) {
  const from = STAGES.filter(s => STAGES.some(t => m.matrix[s][t] > 0));
  return <section className="card pad stack sm"><h2 className="stepttl"><i>2</i>Movement from each starting stage <span className="muted small">{m.from} → {m.to}</span></h2>
    <p className="small muted">Each row is where children who started at that stage got to: the fair comparison across classes with different starting points. {m.levelUps ? `${m.levelUps} moved up a level (not in the table).` : ''}</p>
    <div className="tablewrap"><table className="res"><thead><tr><th>Started at ({m.from})</th>{STAGES.map(s => <th key={s}>{SHORT[s]}</th>)}<th>Moved up</th></tr></thead>
      <tbody>{from.map(s => { const total = STAGES.reduce((t, z) => t + m.matrix[s][z], 0), up = STAGES.filter(z => STAGES.indexOf(z) > STAGES.indexOf(s)).reduce((t, z) => t + m.matrix[s][z], 0);
        return <tr key={s}><td>{s} <span className="tiny muted">({total})</span></td>{STAGES.map(z => <td key={z} className="n">{m.matrix[s][z] || ''}</td>)}<td className="n">{s === 'Not enough evidence' ? `${m.firstEvidence} first stage` : pct(total ? up / total : null)}</td></tr>; })}</tbody></table></div>
    <p className="tiny muted">{m.up} moved up, {m.same} stayed, {m.down} moved down, {m.firstEvidence} got a first stage; {m.compared} child × standard pairs compared.</p></section>;
}
const median = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
