'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { demoRoom, isDemo, isEmbed, St, summary, useRuntime, type Me } from '@/lib/runtime';
import { Ico, Logo, toast, Toaster } from './ui';
import { flagOn } from '@/lib/flags';

/* Two team roles. The lesson lead controls the board. Assess (the assistant) sees everything and records children,
 * but can't control the board. Synced accounts with any other team role (teacher, tech) count as Assess.
 * Observer (a visitor such as the Secretary) is view-only: the Live view, Tomorrow and Big 5, no buttons that record. */
export const ROLES: { id: Me['role']; label: string; home: string; d: string }[] = [
  { id: 'lead', label: 'Lesson lead', home: '/lesson/', d: 'Controls the board: attendance, date, Brain Break, the game, words, letters, reader, sequencing' },
  { id: 'screener', label: 'Assess', home: '/assess/', d: 'Sees everything; records by part, initial screen, executive function check, recheck and the comprehension check. Can’t control the board' },
  { id: 'observer', label: 'Observer', home: '/observer/', d: 'View only: the live view of the lesson, tomorrow’s plan and the Big 5. Records nothing' },
];
export const roleLabel = (role?: string | null) => (role === 'lead' ? 'Lesson lead' : role === 'observer' ? 'Observer' : 'Assess');
export const homeOf = (m: Me | null) => (m?.role === 'lead' ? '/lesson/' : m?.role === 'observer' ? '/observer/' : '/assess/');
/** True for the lesson lead (in synced mode, from the team list). */
export function canControlBoard() {
  const st = St(), m = st.mode === 'synced' ? st.member?.() : st.me();
  return m?.role === 'lead';
}
/** True for a view-only observer account. */
export function isObserver() {
  const st = St(), m = st.mode === 'synced' ? st.member?.() : st.me();
  return m?.role === 'observer';
}
export const NOT_LEAD = 'Only the lesson lead can control the board. You can see everything here, and record children in Assess.';
/** Use before any board command: shows the message and returns false for anyone but the lesson lead. */
export function leadOnly() { if (canControlBoard()) return true; toast(NOT_LEAD); return false; }

type Tab = 'today' | 'lesson' | 'assess' | 'results' | 'tomorrow' | 'observer' | 'class' | 'growth' | 'big5' | 'setup' | 'signin' | 'demo' | 'remote' | 'start';
const NAV: (readonly [Tab, string] | 'sep')[] = [
  ['today', 'Today'], 'sep', ['lesson', 'Lesson'], ['assess', 'Assess'], 'sep',
  // Live view is the visitor's (Secretary's) screen: shown to an observer only, never in the teacher's menu
  ['results', 'Results'], ['tomorrow', 'Tomorrow'], ['observer', 'Live view'], 'sep', ['class', 'Class'], ['growth', 'Growth'],
  // Rooms (Dec 1 site only): make a classroom, its roster and links; save and close it; reopen any saved one
  ['start', 'Rooms'],
];
/** What an observer can open (Dec 12: the observer page only, plus sign-in for the observer account). Everything else sends
 * them back to it. */
const OBSERVER_TABS: Tab[] = ['observer', 'signin'];
/** The observer link locks its browser tab to the observer page (Dec 12): a visitor who opens /observer/ without a team
 * sign-in, or an observer account, can open nothing else in that tab, and can't sign in as anyone else there. The lock lasts
 * for the tab (sessionStorage), so a team member's own tabs are untouched. */
const OBS_LOCK = 'dreams-view';
export const observerLocked = () => { try { return sessionStorage.getItem(OBS_LOCK) === 'observer'; } catch { return false; } };
const lockObserver = () => { try { sessionStorage.setItem(OBS_LOCK, 'observer'); } catch { /* storage blocked */ } };

function SyncPill() {
  const { status } = useRuntime();
  if (!status || status.mode === 'local') return <span className="sync local" title="Not connected to Supabase. Data stays on this device.">This device only</span>;
  let txt = 'Synced', cls = 'ok';
  if (!status.signedIn) { txt = 'Signed out'; cls = 'off'; }
  else if (status.error) { txt = 'Sync problem'; cls = 'err'; }
  else if (!status.online) { txt = 'Offline' + (status.pending ? ` · ${status.pending} waiting` : ''); cls = 'off'; }
  else if (status.pending) { txt = `Saving ${status.pending}…`; cls = 'busy'; }
  const title = (status.error ? status.error + '\n' : '') + (status.lastSync ? 'Last synced ' + new Date(status.lastSync).toLocaleTimeString() : '')
    + (status.pending ? '\nChanges are saved on this iPad and sent when the connection is back.' : '');
  return <span className={'sync ' + cls} title={title}>{txt}</span>;
}

/** Page frame. `gate`: the page needs a signed-in person (all lesson pages do). */
export default function Shell({ tab, children, gate = true, bare = false }: { tab: Tab; children: ReactNode; gate?: boolean; bare?: boolean }) {
  const rt = useRuntime(), router = useRouter(), path = usePathname();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const ok = mounted && rt.ready;
  const st = ok ? St() : null, status = rt.status;
  const synced = st?.mode === 'synced';
  const member = synced ? st?.member?.() ?? null : null;
  const me = synced ? member : st?.me() ?? null;
  const needSignIn = ok && gate && (synced ? (!status?.signedIn || !member || member.role === 'board') : !me);
  const embed = mounted && isEmbed();   // shown inside the Live view: no header, read only
  let demoViewer = false; if (mounted && isDemo()) { try { demoViewer = sessionStorage.getItem('dreams-demo:view') === 'observer'; } catch { /* ignore */ } }
  // the observer link: arriving at /observer/ signed out (or as the observer account) locks this tab to the observer page
  if (ok && tab === 'observer' && (needSignIn || me?.role === 'observer')) lockObserver();
  const viewer = (!!me && me.role === 'observer') || demoViewer || (mounted && observerLocked()), blocked = ok && !needSignIn && viewer && !OBSERVER_TABS.includes(tab) && !(embed && tab === 'lesson');
  useEffect(() => { if (needSignIn && !path.startsWith('/signin')) router.replace(isDemo() ? '/demo/' : '/signin/'); }, [needSignIn, path, router]);
  useEffect(() => { if (blocked) router.replace('/observer/'); }, [blocked, router]);

  let body: ReactNode = children;
  if (!ok) body = <p className="empty">Loading…</p>;
  else if (synced && !status?.ready) body = <p className="empty">Signing in…</p>;
  else if (needSignIn) body = <p className="empty">Opening sign-in…</p>;
  else if (blocked) body = <p className="empty">Opening the live view…</p>;
  else if (gate && synced && !st!.get().session.id) body = <p className="empty">Loading the lesson…</p>;

  const re = ok && !needSignIn ? summary().students.filter(r => r.complete && r.rescreen_needed && !r.rescreen_done).length : 0; // rechecks still waiting
  const demo = ok && st!.get().demo;
  if (embed) return <main className="main embed">{body}</main>;
  if (bare) return <><main className="main bare">{body}</main><Toaster /></>;   // phone remote: its own compact header
  // an observer (e.g. the Secretary) sees only the live view itself: no app bar, no banner
  if (viewer && tab === 'observer' && ok && !needSignIn) return <><main className="main wide obsbare">{body}</main><Toaster /></>;
  return (
    <>
      <header className="hdr noprint">
        <div className="in">
          <Link href="/today/" className="brand" aria-label="DREAMS home"><Logo h={48} /></Link>
          <nav className="nav" aria-label="Sections">
            {NAV.filter(n => n === 'sep' || n[0] !== 'growth' || (mounted && flagOn('growth'))).filter(n => (viewer ? n !== 'sep' && OBSERVER_TABS.includes(n[0]) : n === 'sep' || (n[0] !== 'observer' && !(n[0] === 'start' && isDemo())))).map((n, i) => n === 'sep' ? <span key={i} className="sep" /> :
              <Link key={n[0]} href={`/${n[0]}/`} className={tab === n[0] ? 'on' : ''}>
                {n[0] === 'lesson' && rt.connected ? <span className="live" title="Board connected" /> : null}
                {n[1]}{n[0] === 'assess' && re ? <span className="badge" title="Recheck waiting">{re}</span> : null}
              </Link>)}
          </nav>
          <div className="hright">
            {ok && isDemo() ? <Link href="/demo/" className="roomchip" title="Demo room: invite other devices">{demoRoom() ? <>Room <b>{demoRoom()}</b></> : 'Start a demo'}</Link> : null}
            {ok && !isDemo() && !viewer && window.WEHELP_CONFIG.classRoom ? <Link href="/start/" className="roomchip" title="The room this device works in: open Rooms to switch">Room <b>{window.WEHELP_CONFIG.classRoom.site}</b></Link> : null}
            {ok ? <SyncPill /> : null}
            <Link href="/signin/" className="me">{me ? <>{me.name} <small>· {roleLabel(me.role)}</small></> : 'Sign in'}</Link>
            {viewer ? null : <Link href="/setup/" className={'icnbtn' + (tab === 'setup' ? ' on' : '')} aria-label="Setup"><Ico n="gear" s={20} /></Link>}
          </div>
        </div>
        {/* Dec 1: no "fictional" banner on the live demo (classes may run there with their own roster) */}
        {demo && !isDemo() ? <div className="demobar">Demo roster · all 8 children and their data are fictional. Enter the class roster in Rooms before class.</div> : null}
      </header>
      <main className={'main' + (tab === 'observer' ? ' wide' : '')}>{body}</main>
      <footer className="foot noprint">DREAMS Inclusive Early Learning Framework™ · All Access Academics, LLC · The board never shows scores; only first names at “Who is here?”.</footer>
      <Toaster />
    </>
  );
}
