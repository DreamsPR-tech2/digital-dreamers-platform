'use client';
/* Live demo: a room seeded mid-lesson also needs the board moved to where that lesson is (part 5, attendance and
 * date shown). The board may not be open yet when the room is seeded, so the room remembers it on this device and
 * the first demo page that sees a board come online sends the moves once. */
import { useEffect } from 'react';
import { demoRoom, isDemo, St, useRuntime } from './runtime';
import { MID_LESSON_BOARD } from './demoSeed';

const KEY = () => `dreams-demo:board-pending:${demoRoom()}`;
export function markBoardPending() { try { localStorage.setItem(KEY(), '1'); } catch { /* storage blocked */ } }
export function useMidLessonBoard() {
  const rt = useRuntime();
  useEffect(() => {
    if (!isDemo() || !demoRoom() || !rt.connected) return;
    let pending = false; try { pending = localStorage.getItem(KEY()) === '1'; localStorage.removeItem(KEY()); } catch { /* ignore */ }
    if (pending) MID_LESSON_BOARD.forEach(([cmd, ...args]) => St().board.send(cmd, ...args));
  }, [rt.connected, rt.v]);   // rt.v: also when the room is seeded after the board is already open
}
