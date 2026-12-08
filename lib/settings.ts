'use client';
/* Settings for this device, switched in Setup (kept in this browser, so each iPad has its own).
 *  - byPart: show the "By part" tab in Assess (every child × every lesson part). On by default (Dec 8; was off Nov 30–Dec 7). v2 key so earlier "off" choices reset to on. */
import { useEffect, useState } from 'react';

export interface Settings { byPart: boolean }
const KEY = 'dreams-platform:settings:v2', DEFAULTS: Settings = { byPart: true };

export function getSettings(): Settings {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULTS }; }
}
export function setSetting<K extends keyof Settings>(k: K, v: Settings[K]) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...getSettings(), [k]: v })); } catch { /* storage blocked */ }
  window.dispatchEvent(new Event('dreams-settings'));
}
/** Current settings, updated when they change in this tab or another. */
export function useSettings(): Settings {
  const [s, set] = useState<Settings>(DEFAULTS);
  useEffect(() => {
    const read = () => set(getSettings()); read();
    window.addEventListener('dreams-settings', read); window.addEventListener('storage', read);
    return () => { window.removeEventListener('dreams-settings', read); window.removeEventListener('storage', read); };
  }, []);
  return s;
}
