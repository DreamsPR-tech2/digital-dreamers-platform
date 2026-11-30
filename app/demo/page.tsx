'use client';
/* Live demo start page (demo site only). Start a room, or join one with its code, then open each device from here:
 * the classroom board on a TV or laptop, the teacher's Lesson screen on a phone, and the Secretary view on another computer.
 * Every device in a room shares one lesson with the 8 fictional children; rooms never see each other.
 */
import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import qrcode from 'qrcode-generator';
import Shell from '@/components/Shell';
import { BASE, demoRoom, isDemo, St, students, useRuntime, withRoom } from '@/lib/runtime';
import { isBlank, seedMidLesson } from '@/lib/demoSeed';
import { markBoardPending, useMidLessonBoard } from '@/lib/demoBoard';
import { toast } from '@/components/ui';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // no 0/O or 1/I/L
const newCode = () => { const a = new Uint32Array(4); crypto.getRandomValues(a); return [...a].map(n => ALPHABET[n % ALPHABET.length]).join(''); };
const go = (path: string) => { window.location.href = BASE + path; };   // full load: the room is read when the page starts
/** Sign this browser in as the lesson lead (the teacher), so every page and control of the platform is open. */
function asTeacher() {
  const m = St().me(); St().setMe({ name: m?.name && m.role !== 'observer' ? m.name : 'Teacher', role: 'lead' });
  try { sessionStorage.removeItem('dreams-demo:view'); } catch { /* storage blocked */ }
}

export default function Page() { const rt = useRuntime(); return <Shell tab="demo" gate={false}>{rt.ready ? <Demo /> : null}</Shell>; }

/** A QR code drawn as one SVG path (crisp at any size, no images). */
function QR({ text, size = 148 }: { text: string; size?: number }) {
  const { d, n } = useMemo(() => {
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(); let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return { d, n };
  }, [text]);
  return <svg className="qr" width={size} height={size} viewBox={`-2 -2 ${n + 4} ${n + 4}`} role="img" aria-label="QR code for this link"><rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#fff" /><path d={d} fill="#102A5E" /></svg>;
}

function Demo() {
  const rt = useRuntime(), room = demoRoom(), [code, setCode] = useState(''), [mid, setMid] = useState(true);
  const status = rt.status, loaded = !!status?.loaded, list = students();
  useMidLessonBoard();

  // a room opened with &start=mid is filled with the lesson-in-progress once its children are in
  useEffect(() => {
    if (!room || !loaded || list.length < 8) return;
    const q = new URLSearchParams(location.search); if (q.get('start') !== 'mid') return;
    if (isBlank(St().get())) { St().update(d => seedMidLesson(d, St().now())); markBoardPending(); toast('Room ready: a lesson already under way'); }
    if (q.get('then') === 'teacher') { asTeacher(); window.location.replace(withRoom(`${BASE}/today/`)); return; }
    history.replaceState(null, '', withRoom(`${BASE}/demo/`));
  }, [room, loaded, list.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isDemo()) return <div className="card pad"><h2>This isn’t the demo site</h2><p className="muted">Room codes only work on the live demo.</p></div>;

  if (!room) {
    const join = (e: FormEvent) => { e.preventDefault(); const c = code.trim().toUpperCase(); if (!/^[A-Z0-9]{3,8}$/.test(c)) { toast('Room codes are 4 letters and numbers'); return; } go(`/demo/?room=${c}`); };
    return (
      <div className="demohome">
        <div className="dh-l">
          <h1>See a DREAMS lesson, live</h1>
          <p>Run a We Help! lesson from your phone, watch the classroom board change on another screen, and see what a visitor
            sees: every child’s progress and the Head Start goal each moment meets. All eight children are fictional.</p>
          <ol className="dh-steps">
            <li><b>Start a room.</b> You get a short code that links your devices.</li>
            <li><b>Open the board</b> on a TV, projector or laptop.</li>
            <li><b>Scan the phone code.</b> Your phone opens the teacher’s Lesson screen.</li>
            <li><b>Open the Secretary view</b> on another computer or tab.</li>
          </ol>
        </div>
        <div className="dh-r card pad stack">
          <h2>Start a demo room</h2>
          <label className="check"><input type="checkbox" checked={mid} onChange={e => setMid(e.target.checked)} />
            <span><b>Start mid-lesson</b><small>25 minutes in, with real-looking data already recorded. Untick to start from the first part.</small></span></label>
          <button type="button" className="btn pri big" onClick={() => go(`/demo/?room=${newCode()}${mid ? '&start=mid' : ''}`)}>Start a new room</button>
          <div className="teachopt">
            <b>Just want to look around?</b>
            <span className="small">Open the whole platform as the teacher, in a lesson already under way: today’s overview, the lesson, assessments, results, tomorrow’s plan and the Big 5.</span>
            <button type="button" className="btn navy" onClick={() => { asTeacher(); go(`/demo/?room=${newCode()}&start=mid&then=teacher`); }}>Explore the platform as the teacher</button>
          </div>
          <form className="joinrow" onSubmit={join}>
            <label className="f grow">Or join a room<input type="text" value={code} onChange={e => setCode(e.target.value)} placeholder="Room code, e.g. K7Q2" autoCapitalize="characters" autoComplete="off" maxLength={8} /></label>
            <button type="submit" className="btn">Join</button>
          </form>
        </div>
      </div>);
  }

  const abs = (p: string) => `${location.origin}${withRoom(BASE + p)}`;
  const devices: [string, string, string, string][] = [
    ['1', 'The classroom board', 'Open on a TV, projector or laptop. Press F on the board for full screen.', abs('/board/board.html')],
    ['2', 'The teacher’s phone', 'Scan with a phone: the teacher’s Lesson screen, sized for the phone. Move the board and record each child.', abs('/lesson/?as=teacher')],
    ['3', 'The Secretary view', 'Open on a separate computer or tab: everything live, with the Head Start goals.', abs('/observer/')],
  ];
  const copy = (u: string) => { navigator.clipboard?.writeText(u).then(() => toast('Link copied'), () => toast(u)); };
  const ready = loaded && list.length > 0;
  return (
    <div className="stack">
      <div className="roomhead">
        <div><span className="tiny">Your demo room</span><b className="roomcode">{room}</b>
          <span className="small">{ready ? `${list.filter(s => s.present).length ? 'Lesson under way' : 'Lesson ready to start'} · ${list.length} fictional children` : status?.error ? 'Can’t reach the demo server: ' + status.error : 'Connecting…'}</span></div>
        <div className="row">
          <button type="button" className="btn white" onClick={() => copy(abs('/demo/'))}>Copy room link</button>
          <button type="button" className="btn white" onClick={() => go('/demo/?room=' + newCode() + '&start=mid')}>New room</button></div>
      </div>
      <div className="devices">
        {devices.map(([n, t, d, u]) => <div key={n} className="card pad dev2">
          <div className="dv-h"><i>{n}</i><h3>{t}</h3></div>
          <p className="small">{d}</p>
          <QR text={u} />
          <div className="row"><a className="btn pri" href={u} target={'dreams-demo-' + n}>Open here</a><button type="button" className="btn" onClick={() => copy(u)}>Copy link</button></div>
          <span className="tiny muted url">{u.replace(/^https?:\/\//, '')}</span>
        </div>)}
      </div>
      <div className="card pad teachbar">
        <div><h3>The full platform, as the teacher</h3>
          <p className="small">Everything the teacher sees in this room: today’s overview, the iPad lesson, assessments, results, tomorrow’s plan, each child and the Big 5.</p></div>
        <button type="button" className="btn navy big" onClick={() => { asTeacher(); window.open(withRoom(`${BASE}/today/`), 'dreams-demo-teacher'); }}>Open as the teacher</button>
      </div>
      <div className="card pad stack sm">
        <h3>Also in this room</h3>
        <div className="row">
          <Link className="btn ghost" href={withRoom('/tomorrow/')}>Tomorrow’s plan</Link>
          <Link className="btn ghost" href={withRoom('/lesson/')}>The full iPad Lesson screen</Link>
          <Link className="btn ghost" href={withRoom('/assess/')}>The Assess screens</Link>
          <button type="button" className="btn ghost" onClick={() => { if (!confirm('Clear everything recorded in this room and start the lesson again from the first part?')) return;
            St().reset(true); St().board.send('close'); setTimeout(() => St().board.send('reset'), 1500); toast('Room cleared'); }}>Clear this room</button>
          <button type="button" className="btn ghost" onClick={() => { if (!isBlank(St().get()) && !confirm('Replace what is recorded in this room with the lesson already under way?')) return;
            St().reset(true); setTimeout(() => { St().update(d => seedMidLesson(d, St().now())); markBoardPending(); toast('Lesson under way'); }, 400); }}>Jump to mid-lesson</button>
        </div>
        <p className="tiny muted">The room keeps its lesson for everyone who joins. Each room is separate, so several people can run the demo at once.</p>
      </div>
    </div>);
}
