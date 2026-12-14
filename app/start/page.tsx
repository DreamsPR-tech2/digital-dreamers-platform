'use client';
/* Rooms (Dec 1 site): set up a class, keep every class's data, come back to review it.
 * A room is one saved session in the team's private database, named by school/site and date (sessions are unique by
 * date + site). Making a new room never touches another; any room can be reopened to review its Results, Assess and
 * Live view, or to export it. Without a room chosen, the site uses the session for the configured date, as before.
 *   Rooms list · New room · then, for the room in use: 1 Class · 2 Roster · 3 Settings · 4 Links (lead teacher,
 *   assistant, observer, classroom board) with QR codes.
 * Each device still signs in once with its team account (its role comes from the team list). Each link carries, after
 * a # that never reaches the server, the room, the team database connection (the public anon key) and the settings
 * (runtime/config.js applies them). The live demo makes its rooms on the demo page instead. */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Shell, { isObserver } from '@/components/Shell';
import QR from '@/components/QR';
import { BASE, classList, isDemo, St, useRuntime } from '@/lib/runtime';
import { parseRoster, rosterText } from '@/lib/roster';
import AssessRoster from '@/components/AssessRoster';
import { setSetting, useSettings } from '@/lib/settings';
import { toast } from '@/components/ui';
import { exportLesson } from '@/components/AssessNav';

export default function Page() { const rt = useRuntime(); return <Shell tab="start">{rt.ready ? <Start /> : null}</Shell>; }

const CLASS_KEY = 'dreams-platform:class:v1', INDEX_KEY = 'dreams-platform:classes:v1';
interface Room { site: string; date: string; className: string; children?: number; current?: boolean; savedAt?: string }
const b64url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fmtDate = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const today = () => { const d = new Date(), p = (n: number) => (n < 10 ? '0' : '') + n; return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const readIndex = (): Room[] => { try { const x = JSON.parse(localStorage.getItem(INDEX_KEY) || '[]'); return Array.isArray(x) ? x : []; } catch { return []; } };
const remember = (r: Room, savedAt?: string) => { try { const all = readIndex(), was = all.find(x => x.site === r.site && x.date === r.date), list = all.filter(x => x !== was);
  list.unshift({ site: r.site, date: r.date, className: r.className, ...(savedAt || was?.savedAt ? { savedAt: savedAt || was?.savedAt } : {}) }); localStorage.setItem(INDEX_KEY, JSON.stringify(list.slice(0, 50))); } catch { /* storage blocked */ } };
const fmtSaved = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
/** Work in a room on this device: remembered here, then a full reload so every part of the app uses its session. */
function openRoom(r: Room | null, to = '/start/') {
  try { if (r) { localStorage.setItem(CLASS_KEY, JSON.stringify({ site: r.site, date: r.date, className: r.className })); remember(r); } else localStorage.removeItem(CLASS_KEY); } catch { /* storage blocked */ }
  window.location.href = BASE + to;
}

/** Every room: from the team database when synced (all sessions the team can read), plus the ones made on this device. */
function useRooms() {
  const [rooms, setRooms] = useState<Room[] | null>(null);
  useEffect(() => {
    const st = St(), cur = window.WEHELP_CONFIG.classRoom, local = readIndex();
    const mark = (list: Room[]) => list.map(r => ({ ...r, current: !!cur && r.site === cur.site && r.date === cur.date }))
      .sort((a, b) => b.date.localeCompare(a.date) || a.site.localeCompare(b.site));
    if (st.mode !== 'synced' || !st.client) { setRooms(mark(local)); return; }
    Promise.all([st.client.from('sessions').select('id, date, site, class_name, demo'), st.client.from('students').select('session_id')]).then(([s, k]) => {
      const counts: Record<string, number> = {};
      ((k.data || []) as { session_id: string }[]).forEach(x => (counts[x.session_id] = (counts[x.session_id] || 0) + 1));
      const db = ((s.data || []) as { id: string; date: string; site: string; class_name: string; demo: boolean }[]).filter(x => !x.demo)
        .map(x => ({ site: x.site, date: x.date, className: x.class_name, children: counts[x.id] || 0, savedAt: local.find(l => l.site === x.site && l.date === x.date)?.savedAt }));
      const extra = local.filter(l => !db.some(x => x.site === l.site && x.date === l.date));
      setRooms(mark([...db, ...extra]));
    }, () => setRooms(mark(local)));
  }, []);
  return rooms;
}

function Start() {
  const d = St().get(), set = useSettings(), synced = St().mode === 'synced', cfg = window.WEHELP_CONFIG, cur = cfg.classRoom || null;
  const rooms = useRooms();
  const [roster, setRoster] = useState(() => rosterText(classList()));
  const [nw, setNw] = useState({ site: '', className: '', date: today() });
  if (isDemo()) return <div className="card pad stack sm"><h2>Rooms</h2><p>On the live demo, make a room on the demo page instead.</p><Link className="btn pri" href="/demo/">Go to the demo page</Link></div>;
  if (isObserver()) return <div className="card pad"><h2>Rooms</h2><p className="muted">The lesson lead sets up the class.</p></div>;

  const create = () => {
    const site = nw.site.trim(), className = nw.className.trim() || '8th grade English';
    if (!site) { toast('Name the school or site'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nw.date)) { toast('Pick the date'); return; }
    if (rooms?.some(r => r.site === site && r.date === nw.date) && !confirm(`A room for ${site} on ${fmtDate(nw.date)} already exists. Open it?`)) return;
    openRoom({ site, date: nw.date, className });
  };
  const saveRoster = () => {
    const { rows, bad } = parseRoster(roster);   // a * after a name = assessed (Dec 12); no * anywhere = everyone
    if (bad.length) { toast(`Check line ${bad.join(', ')} (number, name; numbers can’t repeat)`); return; }
    if (!rows.length) { toast('Add at least one child'); return; }
    St().replaceRoster(rows.map(r => [r.no, r.name, r.assess])); setRoster(rosterText(classList()));
    toast(`Roster saved: ${rows.length} children, ${rows.filter(r => r.assess).length} take the initial screen`);
  };
  // Done with the class: everything is already saved as it is recorded (in the team database, or on this device). This
  // also downloads a copy of the lesson records (student numbers only, no names), marks the room saved in Your rooms,
  // and closes it on this device so the next class starts clean. Open it again from Your rooms at any time.
  const saveAndClose = () => {
    if (!cur) return;
    if (!confirm(`Save and close ${cur.site} · ${fmtDate(cur.date)}?\n\nA copy of the lesson records (student numbers, no names) downloads to this computer. The classroom stays in Your rooms, where you can open it again.`)) return;
    try { exportLesson('detail'); } catch { /* the copy is extra: the records are saved either way */ }
    remember({ site: cur.site, date: cur.date, className: cur.className }, new Date().toISOString());
    setTimeout(() => openRoom(null), 600);
  };
  const setup = b64url(JSON.stringify({ ...(synced && cfg.supabaseUrl ? { sb: { url: cfg.supabaseUrl, key: cfg.supabaseAnonKey } } : {}), bp: set.byPart ? 1 : 0,
    ...(cur ? { cls: { site: cur.site, date: cur.date, className: cur.className } } : {}) }));
  const link = (p: string) => `${location.origin}${BASE}${p}#setup=${setup}`;
  const copy = (u: string) => { navigator.clipboard?.writeText(u).then(() => toast('Link copied'), () => toast(u)); };
  const people: [string, string, string, string][] = [
    ['Lead teacher', 'Runs the lesson and the classroom board from an iPad (or phone).', '/lesson/', 'Signs in with the lesson lead account.'],
    ['Assistant teacher', 'Records the assessments: initial screen, executive function, recheck, comprehension check.', '/assess/', 'Signs in with an Assess account.'],
    ['Observer', 'The live view for a visitor, on its own computer. View only.', '/observer/', 'Signs in with the observer account.'],
    ['Classroom board', 'The TV or projector. Press F on the board for full screen.', '/board/board.html', 'Signs in with the board account.'],
  ];
  const kids = classList();
  return (
    <div className="stack" style={{ maxWidth: 1040 }}>
      <div><h1 style={{ fontSize: '1.6em' }}>Rooms</h1>
        <p className="muted small">Each room is one class on one day, saved on its own in {synced ? 'the team’s private database' : 'this device'}. A new room never changes another; open any room again to review or export its data.</p></div>
      {!synced ? <p className="note"><b>This device isn’t connected to the team database.</b> Rooms and links would only work in this browser. Connect it in <Link href="/setup/">Setup → Sync</Link> and sign in first.</p> : null}

      <div className={'card pad roomnow' + (cur ? ' on' : '')}>
        <div><span className="tiny muted">Room in use on this device</span>
          <b>{cur ? `${cur.site} · ${fmtDate(cur.date)}` : `Default lesson · ${fmtDate(d.session.date)}`}</b>
          <span className="small muted">{d.session.className} · {kids.length} children</span></div>
        <div className="row">
          <Link className="btn ghost" href="/results/">Results</Link><Link className="btn ghost" href="/assess/">Assess</Link><Link className="btn ghost" href="/observer/">Live view</Link>
          {cur ? <button type="button" className="btn pri" onClick={saveAndClose}>Save and close classroom</button> : null}</div>
      </div>

      <div className="g2 rooms2">
        <section className="card pad stack sm"><h2 className="stepttl">Your rooms</h2>
          {rooms === null ? <p className="small muted">Loading…</p> : rooms.length ? <div className="roomlist">{rooms.map(r =>
            <div key={r.site + r.date} className={'roomrow' + (r.current ? ' on' : '')}>
              <span className="grow"><b>{r.site}</b><span className="small muted">{fmtDate(r.date)} · {r.className}{r.children !== undefined ? ` · ${r.children} children` : ''}{r.savedAt ? ` · saved ${fmtSaved(r.savedAt)}` : ''}</span></span>
              {r.current ? <span className="pill ok">In use</span> : <button type="button" className="btn sm" onClick={() => openRoom(r)}>Open</button>}</div>)}</div>
            : <p className="small muted">No rooms yet. Make the first one.</p>}
        </section>
        <section className="card pad stack sm"><h2 className="stepttl">New room</h2>
          <label className="f">School or site<input type="text" value={nw.site} onChange={e => setNw({ ...nw, site: e.target.value })} placeholder="e.g. Escuela La Esperanza" /></label>
          <label className="f">Class<input type="text" value={nw.className} onChange={e => setNw({ ...nw, className: e.target.value })} placeholder="8th grade English" /></label>
          <label className="f">Date<input type="date" value={nw.date} onChange={e => setNw({ ...nw, date: e.target.value })} /></label>
          <button type="button" className="btn pri" onClick={create}>Make the room and open it</button>
          <p className="tiny muted">The room opens with the 8 demo children until you save its roster below. Then check its settings and send the links.</p>
        </section>
      </div>

      <section className="card pad stack sm"><h2 className="stepttl"><i>1</i>Class</h2><div className="g2">
        <label className="f">Classroom teacher<input type="text" defaultValue={d.session.teacher} placeholder="Name shown on the board" onBlur={e => { const v = e.target.value.trim(); St().update(x => { x.session.teacher = v; }); }} /></label>
        <div className="f"><span>Room</span><b style={{ color: 'var(--navy)' }}>{d.session.site} · {d.session.className} · {fmtDate(d.session.date)}</b></div>
      </div></section>

      <section className="card pad stack sm"><h2 className="stepttl"><i>2</i>Roster <span className="muted small">{kids.length} saved</span></h2>
        <p className="small muted">One child per line: number, then first name. Put a * after the name of each child who takes the initial screen (no * anywhere = everyone does), or use the switches below. Scores stay with a child as long as the number and name don’t change.</p>
        <textarea rows={9} value={roster} onChange={e => setRoster(e.target.value)} placeholder={'1, Name\n2, Name'} />
        <div className="row"><button type="button" className="btn pri" onClick={saveRoster}>Save roster</button>
          {kids.length ? <span className="small muted">Saved: {kids.map(s => s.name).join(', ')}</span> : null}</div>
        <AssessRoster onChange={() => setTimeout(() => setRoster(rosterText(classList())), 0)} /></section>

      <section className="card pad stack sm"><h2 className="stepttl"><i>3</i>Settings</h2>
        <label className="switchrow"><input type="checkbox" checked={set.byPart} onChange={e => setSetting('byPart', e.target.checked)} />
          <span><b>By part</b><br /><span className="small muted">Record every child for every part of the lesson (✓ ◐ ○): the class panel on the Lesson page, the By part tab in Assess, and the part counts on the observer view. On by default.</span></span></label>
        <p className="tiny muted">The settings travel with the links: each device that opens one uses them.</p></section>

      <section className="card pad stack sm"><h2 className="stepttl"><i>4</i>Links</h2>
        <p className="small muted">Send each person their link, or have them scan the code. The link opens this room; each device signs in once with its team account, and its role comes from the team list.</p>
        <div className="devices four">{people.map(([who, what, path, acct], i) => { const u = link(path);
          return <div key={who} className="card pad dev2">
            <div className="dv-h"><i>{i + 1}</i><h3>{who}</h3></div>
            <p className="small">{what}</p><QR text={u} size={132} />
            <div className="row"><a className="btn pri" href={u} target={'dreams-class-' + i}>Open here</a><button type="button" className="btn" onClick={() => copy(u)}>Copy link</button></div>
            <span className="tiny muted">{acct}</span></div>; })}</div>
      </section>
    </div>);
}
