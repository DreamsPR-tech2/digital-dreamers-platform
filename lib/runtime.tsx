'use client';
/* Bridge between React and the We Help! runtime that the pilot already runs in class.
 *
 * public/runtime/*.js are the pilot's own files (store.js: local / Supabase sync with offline queue + board link;
 * scoring.js: the initial screen rules; screen-items.js: item wording). They load as plain scripts before React
 * starts (see app/layout.tsx), so the platform reads and writes exactly the same data the pilot portal does.
 * This file only adds types and a provider that re-renders the app when the data or the board changes.
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { BASE } from './base';
export { BASE };
/** Live demo build (config demo: true): rooms instead of team sign-in. The room code rides along on links to other devices. */
export const isDemo = () => typeof window !== 'undefined' && !!window.WEHELP_CONFIG?.demo;
export const demoRoom = (): string | null => (typeof window !== 'undefined' ? window.WEHELP_CONFIG?.demoRoom ?? null : null);
/** `path` with this demo room added (no change outside the demo). */
export const withRoom = (path: string, room = demoRoom()) => (isDemo() && room ? path + (path.includes('?') ? '&' : '?') + 'room=' + room : path);
export const boardUrl = () => withRoom(`${BASE}/board/board.html`);
export const boardImg = (p?: string | null) => (p ? `${BASE}/board/${p}` : '');

export type Mark = 'Y' | 'N' | null;
export type Obs = 'ok' | 'sup' | 'no' | 'nr';   // nr = no response (never a miss)
export interface Student {
  id: string; no: number; name: string;
  /* Dec 12: false = on the roster and attendance, but not assessed (Setup → Assessed today); absent = assessed */
  assess?: boolean;
  a1?: number | null; a2?: number | null; a3?: number | null; a4?: number | null; a5?: number | null;
  r1?: number | null; r2?: number | null; r3?: number | null; r4?: number | null; r5?: number | null;
  /* 13-point screen (9-point until Dec 10): a1–a5 = items 3–7. Each has a status (a1_status…) and what the screener recorded (a1_words,
   * a2_count/_mode/_support, a3_steps/_in_order/_support, a4_sound, a5_anchor/_mode/_support); r-prefixed for the recheck (the same screen again: rq3…rq7 → r1…r5). */
  a1_words?: string[]; a1_missed?: string[]; bonus?: string | null; zero_notes?: Record<string, string>;
  /* Screen tool (Nov 30): one mark per response row (q3…q7: 'C' | 'I' | 'NR' | null) and a Supported tick per row
   * (q3_sup…). scoring.applyRows() writes a1…a5 and their statuses from them. Recheck: the same rows again as rq3…rq7
   * (→ r1…r5), re_finished_at; recheck_pick (teacher adds true / removes false), recheck_reason. Comprehension check: b8. */
  rc?: Record<string, RecheckFinal>; recheck_pick?: boolean | null; recheck_reason?: string; collected?: string | null; screen_notes?: string;
  b8?: Board8;
  level_override?: number | null; level_override_reason?: string; level_override_by?: string;
  response_mode?: string | null; engaged?: boolean | null; engagement_note?: string;
  started_at?: string; finished_at?: string; re_started_at?: string; recorded_by?: string; screened_by?: string;
  present?: boolean; present_at?: string;
  stop?: Mark[]; help_asked?: string; help_offered?: string; support?: string; game_engaged?: boolean; game_note?: string;
  /* platform: per-box observation (✓ independent · ◐ with support · ○ not yet). Stored in students.meta when synced. */
  obs?: Record<string, Obs>;
  /* platform: teacher's own Big 5 checklist marks for this child (also in students.meta). */
  b5?: Record<string, 'obs' | 'emg' | 'not' | 'nop'>;
  [k: string]: unknown;
}
export interface LessonData {
  v: 1; demo: boolean;
  session: { id: string | null; date: string; site: string; className: string; teacher: string };
  students: Student[];
  stop: { watched: string[]; turn: number; turns: number };
  levelLog: { at: string; by: string; level: number; recommended: number | null; source: string; reason: string }[];
  activity: {
    brainBreaks: { id: string; at: string; by: string; mood?: string; auto?: boolean; feel?: Record<string, number> }[];   // Dec 11: mood, picked by the check-in, feelings after
    draws: { place: string; at: string; by: string; how: string }[];
    stops: { n: number; place: string; at: string; by: string }[];
  };
}
export interface BoardState {
  cur: number; flow: boolean; word: number; letter: number; open: boolean; date: string;
  /* Dec 8: the part the board is moving to after a tap on the Lesson page's progress bar; null once it is open */
  going?: number | null;
  dateShown: boolean; introPart: string;
  /* platform board: how much of the date is filled in (0–4: weekday, month, day, year) and the pieces */
  dateStep?: number; dateParts?: { weekday: string; month: string; day: number; year: number };
  here: number; total: number; names?: string[]; bb: string | null;
  /* Dec 11: the content set the board is showing: 'k' kindergarten or '8' 8th grade (board/js/content-k.js) */
  grade?: string;
  /* Dec 11: Read together finished: the board shows the closed book */
  readDone?: boolean;
  /* Dec 11: the Brain Break loop on the board (grid → pick → act → check → ready) */
  bbf?: { phase: 'grid' | 'pick' | 'chosen' | 'act' | 'check' | 'ready'; mood: string | null; rounds: number; auto: boolean; feel: Record<string, number> }; phase: string; place: number | null; signal: string | null; spinning: boolean;
  round: number[]; level: number | null; page: number; seq: { placed: number[]; checked: boolean };
  /* Box 8 follow-up (class packet): part shown, the class's picks, optional extension, Level 2 place order */
  comp?: { part: 'order' | 'follow'; who: string | null; where: string | null; ext: boolean | 'order' | 'helpers'; places: (string | null)[]; checked: boolean };
  /* Dec 7 unified lesson: Box 5 Learn with Pep shows the Power Words or the letters; Box 6 Make Sentences; the feelings
   * check-in counts (start = Box 1, close = Box 9) */
  pepPart?: 'words' | 'letters'; sent?: { level: number; pick: string | null }; feel?: { start: Record<string, number>; close: Record<string, number> };
}
export interface Me { name: string; role: 'lead' | 'screener' | 'teacher' | 'tech' | 'board' | 'observer' }
export interface SyncStatus {
  mode: 'local' | 'synced'; ready?: boolean; online?: boolean; pending?: number; error?: string | null; lastSync?: string | null;
  signedIn?: boolean; member?: Me | null; loaded?: boolean;
}
export type ItemStatus = 'correct' | 'attempted' | 'no_response' | 'not_administered';
export type RowMark = 'C' | 'I' | 'NR' | null;
export type RecheckFinal = 'CI' | 'CS' | 'I' | 'NR';
export type RowState = 'Independent' | 'Supported' | 'Incorrect' | 'No response' | 'Missing';
export interface RecheckTask { id: string; item: number; word?: string; label: string; initial: RowState }
/** One comprehension check item (Dec 1 Assessment Center): 1 correct · 0 incorrect · NS not scored; mode and support recorded, not scored. */
export interface CompMark { score?: '1' | '0' | 'NS' | ''; mode?: string; support?: string; note?: string }
export interface Board8 {
  level?: number | null; sequence?: string | null; items?: Record<string, CompMark>; observer?: string; at?: string;
}
export interface Comprehension {
  recorded: boolean; level: number | null; sequence: string | null; items: Record<string, CompMark>;
  marked: number; complete: boolean; scored: number; correct: number; independent: number; not_scored: number; obs: Obs | null;
}
export interface RowScore { score: number | null; status: ItemStatus | null; done: boolean; scored: number; independent: number; state: RowState | null; text: string }
export interface StudentResult {
  complete: boolean; invalid?: string; missing: number[]; not_administered: number[];
  items: { n: number; score: number | null; status: ItemStatus | null; done: boolean }[];
  start_total: number | null; partial_total: number | null; target_met: boolean | null;
  auto_level: 1 | 2 | 3 | null; level_reason: string | null; level_override: 1 | 2 | 3 | null; start_level: 1 | 2 | 3 | null; needs_teacher_level: boolean;
  flags: string[]; teacher_flags: string[]; unscored: number[]; scored: number; independent: number; receptive: number;
  /* recheck: the bottom half of those screened take the same screen again (classSummary fills selection; r-fields hold the recheck) */
  recheck_selected: boolean; recheck_auto: boolean; recheck_rank: number | null; recheck_tie: boolean;
  re_items: { n: number; score: number | null; status: ItemStatus | null; done: boolean }[]; re_complete: boolean;
  re_total: number | null; re_partial_total: number | null; re_level: number | null; re_level_reason: string | null; re_change: number | null; re_scored: number; re_independent: number;
  flagged_items: number[]; rescreen_needed: boolean; rescreen_done: boolean; rescreened: boolean;
}
export interface ClassSummary {
  students: StudentResult[]; screened: number; not_screened: number; target_met: number; with_total: number; needs_teacher_level: number;
  teacher_flag_counts: Record<string, number>;
  level_counts: Record<1 | 2 | 3, number>; class_level: 1 | 2 | 3 | null; flag_counts: Record<string, number>;
  rescreen_list: number[]; recheck_count: number; recheck_complete: number; rechecked: number;
  stop_yes: number; stop_no: number; stop_percent: number | null;
  recommendations: { flag: string; text: string; students: number | null }[];
}
export interface StoreApi {
  mode: 'local' | 'synced';
  get(): LessonData; update(fn: (d: LessonData) => void): void; subscribe(fn: (d: LessonData, src: string) => void): void;
  me(): Me | null; setMe(m: Me | null): void; student(id: string): Student | undefined; toRec(s: Student): Record<string, unknown>;
  now(): string; reset(keepRoster: boolean): void; replaceRoster(rows: [number, string, boolean?][]): void; status(): SyncStatus;
  ready: Promise<unknown>; needsSignIn?(): boolean; signIn?(e: string, p: string): Promise<unknown>; signOut(): Promise<boolean | void>;
  member?(): Me | null; client?: { from(t: string): { select(c: string): PromiseLike<{ data: unknown[] | null; error: unknown }> } };
  board: { send(cmd: string, ...args: unknown[]): void; state(): BoardState | null; connected(): boolean; subscribe(fn: (s: BoardState) => void): void; ping(): void };
}
export interface ScoringApi {
  ITEMS: number[]; KEY: Record<number, string>; MAX: Record<number, number>; TARGET: number; MAX_TOTAL: number; PLACEMENT: { l1UnderstoodBelow: number; l3Understood: number; l3Said: number }; BIG5: string[]; RESPONSE_MODES: string[];
  FLAGS: Record<string, string>; TEACHER_FLAGS: Record<string, string>; STATUS: Record<ItemStatus, string>; SUPPORT: Record<string, string>; BONUS: string[];
  ITEM_INFO: Record<number, { area: string; max: number }>;
  scoreItem(n: number, x: Record<string, unknown>): { score: number | null; status: ItemStatus } | null;
  student(rec: Record<string, unknown>): StudentResult; classSummary(recs: Record<string, unknown>[]): ClassSummary;
  missingItems(rec: Record<string, unknown>): number[]; pickerOrder(recs: Record<string, unknown>[]): number[];
  toCSV(recs: Record<string, unknown>[], date: string): string; csvFileName(date: string): string; level(t: number | null): number | null; stopPercent(yes: number, no: number): number | null;
  BONUS_LABEL: Record<string, string>; MARKS: Record<string, string>; COLLECTED: string[]; ROWS: Record<number, number>;
  RECHECK_SHARE: number; RECHECK_WHO: string;
  COMP_ITEMS: { id: string; label: string }[]; COMP_MODES: string[]; COMP_SUPPORTS: string[]; COMP_SEQUENCE: string[]; COMP_LEVELS: Record<number, string>;
  compMark(x: CompMark | undefined): Obs | null;
  comprehension(rec: Record<string, unknown>): Comprehension;
  rowsOf(rec: Record<string, unknown>, n: number, re?: boolean): { marks: RowMark[]; sups: boolean[]; stored: boolean };
  rowState(m: RowMark, sup: boolean): RowState; scoreRows(n: number, rows: { marks: RowMark[]; sups: boolean[] }, saved: boolean): RowScore;
  applyRows<T extends Record<string, unknown>>(rec: T, saved?: boolean, re?: boolean): T;
  rowSummary(rec: Record<string, unknown>, re?: boolean): { scored: number; independent: number; receptive: number; items: Record<number, RowScore> };
  /* Dec 12: the recheck keeps the first screen's points: each row is the better of both; rows correct on their own are kept */
  recheckRows(rec: Record<string, unknown>, n: number, saved?: boolean): { marks: RowMark[]; sups: boolean[]; stored: boolean };
  keptRow(rec: Record<string, unknown>, n: number, i: number): boolean; askRows(rec: Record<string, unknown>, n: number): number[];
  recheckCount(n: number): number;
}
export interface ScreenItem { n: number; key: string; area: string; draft: boolean; optional?: boolean; input: 'words' | 'count' | 'steps' | 'sound' | 'anchor' | 'bonus'; show: string; say: string; rule: string; mat: string[] }
/* eslint-disable @typescript-eslint/no-explicit-any */
export type Content = any; // window.WEHELP from board-content.js (boxes, brainBreaks, places, words, letters, readers, notes…)

declare global {
  interface Window {
    WeHelpStore: StoreApi; WeHelpScoring: ScoringApi; WEHELP: Content; WEHELP_ITEMS: ScreenItem[];
    WEHELP_CARDS: Record<string, { img: string | null; color: string; glyph: string }>; WEHELP_CONFIG: { supabaseUrl: string; supabaseAnonKey: string; sessionDate: string; demo?: boolean; demoRoom?: string | null;
      classRoom?: { site: string; date: string; className: string }; boardTopic?: string };
  }
}

export const St = () => window.WeHelpStore;
export const Sc = () => window.WeHelpScoring;
export const C = () => window.WEHELP;
/** Points on the initial screen (13 since Dec 10: item 4 is 1 point per word). */
export const TOT = () => window.WeHelpScoring.MAX_TOTAL;
/** The screen as a skill profile (Dec 10): "Understood 5/5 · Said 2/5 · Direction ✓ · Sound ✗ · Sentence ✓". */
export function profile(items: { n: number; score: number | null; done: boolean }[]): string {
  const at = (n: number) => items.find(i => i.n === n), num = (n: number) => { const i = at(n); return i?.done && i.score !== null ? `${i.score}/5` : '–'; };
  const yes = (n: number) => { const i = at(n); return !i?.done || i.score === null ? '–' : i.score ? '✓' : '✗'; };
  return `Understood ${num(3)} · Said ${num(4)} · Direction ${yes(5)} · Sound ${yes(6)} · Sentence ${yes(7)}`;
}

/** Everyone on the roster: Setup, Rooms and the attendance ("Who is here?" and the board's list). */
export function classList(): Student[] { return St().get().students.slice().sort((a, b) => a.no - b.no); }
/** The whole class (Dec 14): By part, executive function, the comprehension check, Results, Tomorrow and the Live view
 * record and show every child. Only the initial screen and its recheck are limited to the children switched on in
 * Setup → Assessed today (screenList). Children never screened have no screen result, so they never enter the recheck
 * ranking or the screen-based class numbers. */
export function students(): Student[] { return classList(); }
/** A child who takes the 1:1 initial screen (and can be picked for its recheck). */
export const isScreened = (s: { assess?: boolean }) => s.assess !== false;
/** The children who take the initial screen and its recheck (Dec 12: the starred children on the roster). */
export function screenList(): Student[] { return classList().filter(isScreened); }
/** One child's result. Recheck selection depends on the whole class, so it is read from the class summary. */
export function result(s: Student): StudentResult {
  const list = students(), i = list.findIndex(x => x.id === s.id);
  return i < 0 ? Sc().student(St().toRec(s)) : summary().students[i];
}
export function comp(s: Student): Comprehension { return Sc().comprehension(St().toRec(s)); }
export function summary(): ClassSummary { return Sc().classSummary(students().map(St().toRec)); }
export function meName() { return St().me()?.name || ''; }
/** Change one student and stamp who recorded it (same as the pilot portal). */
export function setField(id: string, fn: (s: Student) => void) {
  St().update(d => { const s = d.students.find(x => x.id === id); if (s) { fn(s); s.recorded_by = meName(); } });
}
export const given = (v: unknown) => v !== null && v !== undefined && v !== '';

interface Rt { ready: boolean; v: number; board: BoardState | null; connected: boolean; status: SyncStatus | null }
const Ctx = createContext<Rt>({ ready: false, v: 0, board: null, connected: false, status: null });

/** ?embed=1: a page shown inside the Live view as a view-only mirror (the lead iPad's screen). It never writes data or
 * sends a board command, whoever is signed in on this device. */
export const isEmbed = () => typeof window !== 'undefined' && /[?&]embed=1/.test(window.location.search);

let wired = false;
const listeners = new Set<() => void>();
function wire() {
  if (wired || typeof window === 'undefined' || !window.WeHelpStore) return;
  wired = true;
  const St = window.WeHelpStore, bump = () => listeners.forEach(f => f());
  if (isEmbed()) { St.update = () => {}; St.board.send = () => {}; }
  // live demo: ?as=teacher (the teacher's phone link) signs this device in as the lesson lead, then drops the flag
  if (isDemo() && /[?&]as=teacher(&|$)/.test(window.location.search)) {
    const m = St.me(); St.setMe({ name: m?.name && m.role !== 'observer' ? m.name : 'Teacher', role: 'lead' });
    try { sessionStorage.removeItem('dreams-demo:view'); } catch { /* storage blocked */ }
    const u = new URL(window.location.href); u.searchParams.delete('as'); history.replaceState(null, '', u.pathname + u.search + u.hash);
  }
  St.subscribe(() => bump());
  St.board.subscribe(() => bump());
  St.board.ping();
  setInterval(bump, 4000); // keeps "Board connected" honest when the board goes quiet
}

export function RuntimeProvider({ children }: { children: ReactNode }) {
  const [rt, setRt] = useState<Rt>({ ready: false, v: 0, board: null, connected: false, status: null });
  useEffect(() => {
    if (!window.WeHelpStore) { console.error('We Help! runtime did not load'); return; }
    wire();
    let alive = true;
    const read = () => { if (!alive) return; const St = window.WeHelpStore;
      setRt(r => ({ ready: true, v: r.v + 1, board: St.board.state(), connected: St.board.connected(), status: St.status() })); };
    listeners.add(read);
    window.WeHelpStore.ready.then(read);
    return () => { alive = false; listeners.delete(read); };
  }, []);
  return <Ctx.Provider value={rt}>{children}</Ctx.Provider>;
}
export const useRuntime = () => useContext(Ctx);

/** Initial screen (toolkit Quick Check) flag wording for the platform. scoring.js stays exactly as the pilot ships it; it calls the five
 * lesson words "Big 5 words", which the platform calls Power Words so they never get confused with the Big 5 domains. */
export const flagText = (f: string) => (window.WeHelpScoring.FLAGS[f] || f).replace(/Big 5 words/g, 'Power Words');
export const teacherFlagText = (f: string) => window.WeHelpScoring.TEACHER_FLAGS[f] || f;
