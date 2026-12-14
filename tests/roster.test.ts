// Roster text and who is assessed (Dec 12). Fictional names only: real names are entered in the room, never stored here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { parseRoster, rosterText } from '../lib/roster.ts';

test('a * marks the children to assess; no * means everyone', () => {
  const a = parseRoster('1, Ana *\n2, Beto\n3, Carla *\n\n4, Dani');
  assert.deepEqual(a.rows.map(r => [r.no, r.name, r.assess]), [[1, 'Ana', true], [2, 'Beto', false], [3, 'Carla', true], [4, 'Dani', false]]);
  assert.deepEqual(parseRoster('1, Ana\n2, Beto').rows.map(r => r.assess), [true, true]);
  assert.deepEqual(parseRoster('1, Ana\nBeto\n1, Carla').bad, [2, 3]);   // no number; a repeated number
});

test('the roster text round-trips the switches', () => {
  const list = [{ no: 1, name: 'Ana' }, { no: 2, name: 'Beto', assess: false }, { no: 3, name: 'Carla Ruth' }];
  assert.equal(rosterText(list), '1, Ana *\n2, Beto\n3, Carla Ruth *');
  assert.equal(rosterText([{ no: 1, name: 'Ana' }, { no: 2, name: 'Beto' }]), '1, Ana\n2, Beto');   // all on: no marks
  assert.deepEqual(parseRoster(rosterText(list)).rows.map(r => r.assess), [true, false, true]);
});

// the browser store (public/runtime/store.js) on this device: saving a roster keeps the switches, clearing scores keeps them
function store() {
  const mem: Record<string, string> = {};
  const window: any = { WEHELP_CONFIG: {}, location: { search: '', hostname: 'localhost' }, addEventListener() {}, crypto: globalThis.crypto };
  const ctx = vm.createContext({ window, localStorage: { getItem: (k: string) => mem[k] ?? null, setItem: (k: string, v: string) => { mem[k] = v; }, removeItem: (k: string) => { delete mem[k]; } },
    location: window.location, console, setTimeout, clearTimeout, crypto: globalThis.crypto, JSON, Date, Math, URLSearchParams, document: { addEventListener() {}, visibilityState: 'visible' }, BroadcastChannel: undefined });
  window.window = window;
  vm.runInContext(readFileSync(new URL('../public/runtime/store.js', import.meta.url), 'utf8'), ctx);
  return window.WeHelpStore;
}
test('the store keeps who is assessed through a roster save and a score reset', () => {
  const S = store();
  S.replaceRoster([[1, 'Ana', true], [2, 'Beto', false], [3, 'Carla', true]]);
  const off = () => S.get().students.filter((s: any) => s.assess === false).map((s: any) => s.name);
  assert.deepEqual(off(), ['Beto']);
  S.replaceRoster([[1, 'Ana'], [2, 'Beto'], [3, 'Carla'], [4, 'Dani']]);   // no flags given: each child keeps theirs
  assert.deepEqual(off(), ['Beto']);
  S.reset(true);
  assert.deepEqual(off(), ['Beto']);
});

test('Dec 14: the initial screen counts only the children who take it; everyone else is still in the class', async () => {
  const { precheck } = await import('../lib/exec.ts');
  const kids = [{ no: 1, name: 'Ana' }, { no: 2, name: 'Beto', assess: false }, { no: 3, name: 'Carla', assess: false }];
  const r = (complete: boolean) => ({ complete, start_total: complete ? 9 : null, start_level: complete ? 2 : null, partial_total: null, items: [] });
  const p = precheck({ students: kids as never, results: [r(true), r(false), r(false)] });
  assert.equal(p.of, 1);
  assert.equal(p.done, 1);
});
