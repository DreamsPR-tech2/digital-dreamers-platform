// How data informs the lesson, as the Live view says it (lib/dataflow.ts). Run: npm test
// These tests hold the Live view to what the lesson actually does: the Brain Break pick, who to call and the reader level.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FLOW, SCREEN_PARTS, flowNow, type FlowInput } from '../lib/dataflow.ts';
import { callPlan, type CallStudent } from '../lib/callplan.ts';
import { firstPick } from '../lib/brainbreak.ts';
import { standardsNow } from '../lib/exec.ts';
import { DEPR } from '../lib/standards.ts';

const PARTS = ['intro', 'today', 'ready', 'move', 'pep', 'sent', 'read', 'comp', 'close'];
const kid = (id: string, x: Partial<CallStudent> = {}): CallStudent => ({ id, name: id, present: true, ...x });
const list = [kid('Ana', { q3: ['I', 'C', 'C', 'C', 'C'], q7: ['I'] }), kid('Ben', { q3: ['C', 'C', 'I', 'C', 'C'], stop: ['N'] }), kid('Cai', { q3: ['C', 'C', 'C', 'C', 'C'] })];
const results = [{ start_total: 3 }, { start_total: 6 }, { start_total: 12 }];
const base = (board: FlowInput['board'] = {}): FlowInput => ({ board, students: list, results, classLevel: 2, levelCounts: { 1: 1, 2: 1, 3: 1 }, screened: 3,
  activityName: id => ({ simon: 'Simon Says', fivefinger: 'Finger breathing', march: 'Marching in place' } as Record<string, string>)[id] || id });

test('the flow covers the nine parts in lesson order, and every code is a real standard', () => {
  assert.deepEqual(FLOW.map(f => f.part), PARTS);
  for (const f of FLOW) for (const s of f.streams) for (const c of s.codes) assert.ok(DEPR[c], `${f.part}: unknown code ${c}`);
  assert.deepEqual(SCREEN_PARTS, ['intro', 'today', 'ready', 'move']);
});

test('Brain Break: the Live view names the same activity the board lands on', () => {
  const feel = { start: { happy: 1, calm: 1, sad: 4, excited: 1 } };
  const pick = firstPick(feel.start);
  assert.equal(pick.activity, 'march');
  const before = flowNow('ready', base({ feel }))!;
  assert.match(before.headline, /Marching in place/);
  const landed = flowNow('ready', base({ feel, bb: 'march', bbf: { auto: true } }))!;
  assert.equal(landed.followed, true); assert.match(landed.headline, /picked by the check-in/);
  const chosen = flowNow('ready', base({ feel, bb: 'simon' }))!;
  assert.equal(chosen.followed, false); assert.match(chosen.headline, /chosen by the teacher/); assert.match(chosen.because, /pointed to Marching/);
  assert.match(flowNow('intro', base({ feel }))!.headline, /Marching in place/);
});

test('who to call: the Live view shows the teacher’s own list for the part on the board', () => {
  for (const part of ['move', 'pep', 'sent', 'read', 'comp', 'close']) {
    const board = { word: 0, sent: { level: 1 } };
    const live = flowNow(part, base(board))!, own = callPlan(part, list, results, { word: 0, sentLevel: 1 });
    assert.deepEqual(live.call, own, part);
  }
  assert.equal(flowNow('pep', base({ word: 0 }))!.call!.groups[0].kids[0].name, 'Ana');   // missed "help" on item 3
});

test('reader level: recommended by the screen, override flagged with its reason', () => {
  assert.match(flowNow('read', base({ level: null }))!.headline, /recommends Level 2/);
  assert.equal(flowNow('read', base({ level: 2 }))!.followed, true);
  const ov = flowNow('read', { ...base({ level: 3 }), levelLog: [{ level: 3, recommended: 2, source: 'override', reason: 'strong group' }] })!;
  assert.equal(ov.followed, false); assert.match(ov.because, /strong group/);
  assert.match(flowNow('read', { ...base({}), classLevel: null })!.headline, /teacher picks/);
});

test('standards now: the Brain Break activity and the letters half show their own code', () => {
  const bb = standardsNow('ready', { screening: false, goals: {}, bb: 'fivefinger' }).cards.map(c => c.code);
  assert.deepEqual(bb, ['K.P.1']);
  assert.deepEqual(standardsNow('ready', { screening: false, goals: {} }).cards, []);
  const letters = standardsNow('pep', { screening: false, goals: {}, pepPart: 'letters' }).cards.map(c => c.code);
  assert.ok(letters.includes('K.FS.3.1a'));
});
