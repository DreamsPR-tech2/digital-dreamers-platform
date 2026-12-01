'use client';
/* My class (Nov 30: the Class and Big 5 pages, combined). One place for the class's Big 5 picture:
 *  1 Class Big 5, Sep → Dec, and the readiness groups;
 *  2 Each child: group, level in each Big 5 domain (Sept. checkpoint + evidence since), today's screen; mode and home
 *    language shown apart from performance. Tap a child to open their checklist (not for observers);
 *  3 The Big 5 indicators by domain (observed / emerging / not yet), and how the lesson feeds them.
 * Instructional screening, not diagnostic: observational, strengths-based, oral-first. Observers can view it. */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Shell, { isObserver } from '@/components/Shell';
import B5Chart from '@/components/B5Chart';
import { C, result, students, useRuntime } from '@/lib/runtime';
import { childByName } from '@/lib/children';
import { BIG5, BOX_OBS, currentStatus, domainScore, groupOf, INDICATOR, levelOf, LEVELS, QC_B5, readiness, series, STATUS_ICON, todayEvidence,
  type B5Status, type DomainId, type Group, GROUP_LABEL } from '@/lib/big5';
import { Avatar, GroupPill, LevelPill } from '@/components/ui';

export default function Page() { const rt = useRuntime(); return <Shell tab="class">{rt.ready ? <Class /> : null}</Shell>; }

const QC_LABEL: Record<string, string> = { a1: 'Initial screen item 3 · point to the 5 words', a2: 'Initial screen item 4 · name 3 of the 5 words', a3: 'Initial screen item 5 · 2-step direction',
  a4: 'Initial screen item 6 · target sound', a5: 'Initial screen item 7 · “We help.”', bonus: 'Initial screen item 8 (bonus) · “I see a ___”' };
const HOME: Record<string, string> = { es: 'Spanish at home', en: 'English at home', bi: 'Bilingual home' };

function Class() {
  const router = useRouter(), list = students(), c = C(), viewer = isObserver();
  const rows = list.map(s => { const ch = childByName(s.name), ev = todayEvidence(s), sc = readiness(ch, s);
    return { s, ch, ev, sc, g: groupOf(sc), cur: currentStatus(ch, ev), r: result(s) }; });
  const classSeries = Object.fromEntries(BIG5.map(d => [d.id, [0, 1, 2, 3].map(i => {
    const xs = rows.map(r => series(r.ch, r.ev, d.id)[i]).filter((v): v is number => v !== null); return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null; })])) as Record<DomainId, (number | null)[]>;
  const G: Record<Group, typeof rows> = { adv: [], pro: [], beg: [] }; rows.forEach(r => r.g && G[r.g].push(r));
  const noProfile = rows.filter(r => !r.ch).length;
  const feeds: { what: string; ind: string }[] = [
    ...c.boxes.filter((b: { id: string }) => BOX_OBS[b.id]?.b5).map((b: { id: string; n: number; title: string }) => ({ what: `Part ${b.n} · ${b.title}: ${BOX_OBS[b.id].label}`, ind: BOX_OBS[b.id].b5! })),
    ...Object.entries(QC_B5).map(([k, ind]) => ({ what: QC_LABEL[k], ind })),
  ];
  const open = (id: string) => { if (!viewer) router.push(`/child/?id=${id}`); };
  return (
    <div className="stack">
      <div><h1 style={{ fontSize: '1.6em' }}>My class · Big 5</h1>
        <p className="muted small" style={{ maxWidth: 900 }}>The Big 5 checklist, aligned to Head Start’s Big 5 for All and the ELOF. Instructional screening, not diagnostic: observational, strengths-based, oral-first.
          Each child’s language, communication mode and supports are kept apart from performance.</p></div>
      {noProfile ? <p className="note">{noProfile} child{noProfile === 1 ? ' has' : 'ren have'} no history in the platform yet. Their Big 5 picture starts from today’s lesson evidence.</p> : null}

      <div className="g2" style={{ gridTemplateColumns: 'minmax(0,1.2fr) minmax(0,1fr)' }}>
        <div className="card pad stack sm"><h3>Class Big 5 · Sep → Dec</h3><B5Chart data={classSeries} /><p className="tiny muted">December = today’s lesson evidence (hollow point), blended with November.</p></div>
        <div className="card pad stack sm"><h3>Groups</h3><p className="tiny muted">Readiness = 70% Big 5 composite + 30% last four lessons · Advanced ≥ 68 · Progressing 45–67 · Beginning &lt; 45</p>
          {(['adv', 'pro', 'beg'] as Group[]).map(g => <div key={g} className={'stack sm g-' + g} style={{ gap: 6 }}><span className="pill gpill" style={{ alignSelf: 'flex-start' }}>{GROUP_LABEL[g]} · {G[g].length}</span>
            <div className="row" style={{ gap: 10 }}>{G[g].map(r => <span key={r.s.id} className="row" style={{ gap: 5, color: 'var(--navy)', fontWeight: 600 }}><Avatar name={r.s.name} />{r.s.name}</span>)}</div></div>)}
          {!rows.some(r => r.g) ? <p className="small muted">Groups appear as evidence is recorded.</p> : null}
        </div>
      </div>

      <div className="card pad stack sm">
        <div className="spread"><h3>Each child</h3><span className="tiny muted">Level by domain: Sept. checkpoint + evidence from every lesson since{viewer ? '' : ' · tap a child to open their checklist'}</span></div>
        <div style={{ overflowX: 'auto' }}><table className="b5grid classgrid"><thead><tr><th>Child</th><th>Group</th>{BIG5.map(d => <th key={d.id}><span className="sw" style={{ background: d.color }} /> {d.name}</th>)}<th>Today’s screen</th></tr></thead>
          <tbody>{rows.map(({ s, ch, ev, sc, g, r }) => <tr key={s.id} style={{ cursor: viewer ? 'default' : 'pointer' }} onClick={() => open(s.id)}>
            <td className="nm"><span className="row" style={{ gap: 8, flexWrap: 'nowrap' }}><Avatar name={s.name} /><span><b style={{ color: 'var(--navy)' }}>{s.name}</b>
              <span className="tiny muted" style={{ display: 'block' }}>{ch ? `${ch.mode} · ${HOME[ch.home] || ''}` : 'No profile yet'}{s.present === false ? ' · not here' : ''}</span></span></span></td>
            <td><GroupPill g={g} /><div className="tiny muted">{sc ?? '–'} readiness</div></td>
            {BIG5.map(d => { const v = domainScore(ch, ev, d.id), lv = levelOf(v), today = d.ind.some(i => ev[i.id]);
              return <td key={d.id} className={lv === null ? 'lvcn' : 'lvc' + lv} title={today ? 'Includes evidence from today' : ''}>{lv === null ? '—' : LEVELS[lv]}{today ? ' •' : ''}<div className="tiny" style={{ fontWeight: 600, opacity: .75 }}>{v ?? ''}</div></td>; })}
            <td>{r.complete ? <span className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>{r.start_total !== null ? <span className="pill">{r.start_total}/9</span> : null}<LevelPill L={r.start_level} /></span> : <span className="pill wait">Not screened</span>}
              {r.flags.length ? <span className="pill re" style={{ marginLeft: 4 }}>{r.flags.length} flag{r.flags.length > 1 ? 's' : ''}</span> : null}</td>
          </tr>)}</tbody></table></div>
        <p className="tiny muted">• = includes evidence from today’s lesson. Beginning &lt; 35 · Developing 35–59 · Proficient 60–84 · Advanced ≥ 85.</p>
      </div>

      <div className="g2">
        {BIG5.map(d => <div key={d.id} className="card pad stack sm" style={{ borderTop: `4px solid ${d.color}` }}>
          <div className="spread"><h3>{d.name}</h3><span className="tiny muted">{d.elof}</span></div>
          {d.ind.map(i => { const n: Record<B5Status, number> = { obs: 0, emg: 0, not: 0, nop: 0 }; let t = 0; rows.forEach(r => { n[r.cur[i.id]]++; if (r.ev[i.id]) t++; });
            return <div key={i.id} className="ind"><span className="small">{i.text}{t ? <><br /><span className="evtag">{t} with evidence today</span></> : null}</span>
              <span className="row small" style={{ gap: 8, flexWrap: 'nowrap', fontWeight: 700 }}>{(['obs', 'emg', 'not'] as B5Status[]).map(x => <span key={x} title={x} style={{ color: x === 'obs' ? 'var(--teal-d)' : x === 'emg' ? 'var(--gold)' : 'var(--ink-3)' }}>{STATUS_ICON[x]} {n[x]}</span>)}</span></div>; })}
        </div>)}
        <div className="card pad stack sm">
          <h3>How We Help! feeds the Big 5</h3>
          <p className="tiny muted">Recorded live during the lesson; no separate assessment needed. The best evidence per indicator counts. Executive function and Brain Break are regulation, kept outside the Big 5.</p>
          <div className="tablewrap"><table className="res"><tbody>{feeds.map(f => <tr key={f.what}><td className="small">{f.what}</td>
            <td className="small"><span className="sw" style={{ background: BIG5.find(b => b.id === f.ind.slice(0, 2))!.color }} /> {INDICATOR[f.ind].text}</td></tr>)}</tbody></table></div>
          {viewer ? null : <Link href="/lesson/" className="small">Go to the live lesson →</Link>}
        </div>
      </div>
    </div>);
}
