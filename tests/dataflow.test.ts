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

test('Learn with Pep letters: their own mark, standard and checkpoint (Dec 12)', async () => {
  const { deprEvidence } = await import('../lib/standards.ts');
  const { checkpoints } = await import('../lib/exec.ts');
  const { recordsToObs } = await import('../lib/engine/fromRecords.ts');
  const letters = { id: 's1', no: 1, name: 'Ana', present: true, obs: { 'pep-letters': 'ok' } };
  assert.deepEqual([...deprEvidence(letters)], ['K.FS.3.1a']);   // letters only: not the Power Words standard
  const boxes = PARTS.map((id, i) => ({ id, n: i + 1, title: id }));
  const pep = checkpoints({ students: [letters as never], results: [{ complete: false, recheck_selected: false, re_complete: false }], compDone: [false], boxes, cur: 5, stopsCalled: 0, stopWatched: 0 }).find(c => c.id === 'pep')!;
  assert.equal(pep.n, 1);   // a letters mark counts as recorded on Learn with Pep
  const obs = recordsToObs([letters as never], { date: '2026-12-12', startSeq: 0, childKey: s => s.id as string });
  assert.ok(obs.some((o: { standard?: string }) => o.standard === 'K.FS.3.1a'), JSON.stringify(obs));
});

test('Assessment timeline: the standards each part assesses, with children who have evidence (Dec 12)', async () => {
  const { partStandards } = await import('../lib/exec.ts');
  const kids = [
    { id: 'a', no: 1, name: 'Ana', present: true, obs: { pep: 'ok', 'pep-letters': 'sup', move: 'ok' }, stop: ['Y'], a1: 5, a1_status: 'correct', b8: { items: { C4: { score: '1' } } } },
    { id: 'b', no: 2, name: 'Ben', present: true, obs: { pep: 'no' }, r1: 3, r1_status: 'correct' },
    { id: 'c', no: 3, name: 'Cai', present: false, obs: { pep: 'ok' } },
  ] as never[];
  const P = partStandards(kids);
  const n = (g: string, c: string) => P[g].find(x => x.code === c)?.n;
  assert.equal(n('pep', 'K.LS.3.1'), 2); assert.equal(n('pep', 'K.FS.3.1a'), 1);   // the absent child is not counted
  assert.equal(n('move', 'K.LS.1.1b'), 1); assert.equal(n('move', 'K.CR1.1.E'), 1);
  assert.equal(n('screen', 'K.LS.4.1'), 1); assert.equal(n('recheck', 'K.LS.4.1'), 1);
  assert.equal(n('comp', 'K.CC.3.1'), 1); assert.equal(n('comp', 'K.R.3.1L'), 0);   // planned, nobody yet
  assert.deepEqual(P.intro, [{ code: 'K.F.5', n: 0 }]); assert.deepEqual(P.today, []); assert.deepEqual(P.ready, []);   // feelings planned; no Brain Break ran yet
  assert.deepEqual(partStandards(kids, { bb: 'fivefinger' }).ready.map(x => x.code), ['K.P.1']);
  assert.deepEqual(partStandards(kids, { parts: false }).pep, []);
});

test('Today feelings check-in: one mark per child counts for K.F.5 (Dec 12)', async () => {
  const { deprEvidence } = await import('../lib/standards.ts');
  const { partStandards, checkpoints } = await import('../lib/exec.ts');
  const { dataEvents } = await import('../lib/feed.ts');
  const kid = { id: 'a', no: 1, name: 'Ana', present: true, obs: { feel: 'ok' } };
  assert.deepEqual([...deprEvidence(kid)], ['K.F.5']);
  assert.deepEqual(partStandards([kid as never]).intro, [{ code: 'K.F.5', n: 1 }]);
  const boxes = PARTS.map((id, i) => ({ id, n: i + 1, title: id }));
  assert.equal(checkpoints({ students: [kid as never], results: [{ complete: false, recheck_selected: false, re_complete: false }], compDone: [false], boxes, cur: 1, stopsCalled: 0, stopWatched: 0 }).find(c => c.id === 'intro')!.n, 1);
  const C = { boxes: boxes.map(b => ({ ...b, title: b.id === 'intro' ? 'Today' : b.id })), words: [], letters: [], brainBreaks: [] };
  const [e] = dataEvents([{ ...kid, obs: {} }], [kid], C, '2026-12-12T15:00:00Z', () => 'assess');
  assert.equal(e.part, '1 Today'); assert.deepEqual(e.codes, ['K.F.5']); assert.match(e.how!, /Names or shows how they feel/);
});
