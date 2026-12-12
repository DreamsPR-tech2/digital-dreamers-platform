/* Feature flags (Dec 8). A flagged feature is off unless turned on:
 *   build:  NEXT_PUBLIC_FLAGS=growth (comma-separated) when building the site
 *   device: open any page with ?flags=growth to turn it on for this browser, ?flags= (empty) to clear
 * The device setting is kept in localStorage under 'dreams-flags'.
 *   growth: the Growth page · adapt: the observer's Adapt and Grow sections (hidden from Dec 12, for now)
 *   records: the observer's Every record view (the four-pane feed, key D), hidden from Dec 12, for now */
export type Flag = 'growth' | 'adapt' | 'records';

const BUILD = (process.env.NEXT_PUBLIC_FLAGS || '').split(',').map(s => s.trim()).filter(Boolean);
const KEY = 'dreams-flags';

function deviceFlags(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.has('flags')) localStorage.setItem(KEY, q.get('flags') || '');
    return (localStorage.getItem(KEY) || '').split(',').map(s => s.trim()).filter(Boolean);
  } catch { return []; }
}

export const flagOn = (f: Flag) => BUILD.includes(f) || deviceFlags().includes(f);
