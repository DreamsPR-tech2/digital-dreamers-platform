// Executive Live view figures (lib/exec.ts). Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { anonymize, assessed, checkpoints, classTrend, evidenceRecords, goalEvidence, standardsNow, type ExecStudent } from '../lib/exec.ts';
import { DEPR, SOURCE_DEPR } from '../lib/standards.ts';

const BOXES = ['intro', 'today', 'ready', 'move', 'wall', 'pep', 'read', 'comp'].map((id, i) => ({ id, n: i + 1, title: id }));
const kid = (no: number, name: string, x: Partial<ExecStudent> = {}): ExecStudent => ({ id: 's' + no, no, name, ...x });
const res = (complete = false, sel = false, re = false) => ({ complete, recheck_selected: sel, re_complete: re });

test('evidence: attendance alone is not "assessed"; each record counts once', () => {
  const a = kid(1, 'Luna', { present: true }), b = kid(2, 'Mateo', { present: true, obs: { intro: 'ok', today: 'sup' }, stop: ['Y', null], b8: { items: { C0: { score: '1' }, C1: { score: '' } } } });
  assert.equal(assessed(a), false);
  assert.equal(assessed(b), true);
  assert.equal(evidenceRecords(a), 1);
  assert.equal(evidenceRecords(b), 1 + 2 + 1 + 1);   // attendance, two part marks, one STOP, one comprehension item
  const again = { ...b, obs: { intro: 'no', today: 'ok' } };   // a mark changed, not added
  assert.equal(evidenceRecords(again), evidenceRecords(b));
});

test('checkpoints: order, denominators of children here, states follow the board', () => {
  const list = [kid(1, 'A', { present: true, obs: { intro: 'ok', today: 'ok' }, a1: 5 }), kid(2, 'B', { present: true, obs: { intro: 'sup' } }), kid(3, 'C', { present: false, obs: { intro: 'ok' } })];
  const cps = checkpoints({ students: list, results: [res(true), res(), res()], compDone: [false, false, false], boxes: BOXES, cur: 2, stopsCalled: 0, stopWatched: 0 });
  assert.deepEqual(cps.map(c => c.id), ['screen', 'intro', 'today', 'ready', 'move', 'stop', 'wall', 'pep', 'read', 'comp', 'b8', 'recheck']);
  const by = Object.fromEntries(cps.map(c => [c.id, c]));
  assert.equal(by.intro.of, 2);                           // the absent child is not in the denominator…
  assert.equal(by.intro.n, 2);                            // …nor in the count
  assert.equal(by.intro.state, 'done');
  assert.equal(by.today.state, 'active');                 // the part on the board
  assert.equal(by.wall.state, 'upcoming');
  assert.equal(by.screen.n, 1); assert.equal(by.screen.state, 'active');
  assert.equal(by.recheck.state, 'upcoming'); assert.equal(by.recheck.of, 0);
});

test('checkpoints: a passed part with missing children stays partial; the executive function check counts watched children', () => {
  const list = [kid(1, 'A', { present: true, obs: { intro: 'ok' }, stop: ['Y'] }), kid(2, 'B', { present: true })];
  const cps = checkpoints({ students: list, results: [res(), res()], compDone: [false, false], boxes: BOXES, cur: 5, stopsCalled: 2, stopWatched: 1 });
  const by = Object.fromEntries(cps.map(c => [c.id, c]));
  assert.equal(by.intro.state, 'partial');
  assert.equal(by.stop.of, 1); assert.equal(by.stop.n, 1); assert.equal(by.stop.state, 'done');
  assert.match(by.stop.note!, /2 STOPs called/);
});

test('standards: DEPR codes for the part, the comprehension check in part 8, screen codes only while screening; Grade 8 first', () => {
  const w = standardsNow('wall', { screening: false, goals: { 'K.LA.6.1': 3 } });
  assert.deepEqual(w.cards.map(c => [c.code, c.role]), [['K.LA.6.1', 'part']]);
  assert.equal(w.cards[0].evidence, 3);
  const m = standardsNow('move', { screening: false, goals: {} });
  assert.deepEqual(m.cards.map(c => c.code), ['8.LS.1.1d', 'K.LS.1.1b']);   // Grade 8 expectation before the K target
  const c = standardsNow('comp', { screening: false, goals: {} });
  assert.ok(c.cards.some(x => x.code === '8.R.1.1' && x.role === 'check'));
  const s = standardsNow('wall', { screening: true, goals: {} });
  assert.ok(s.cards.some(x => x.role === 'screen' && x.code === 'K.FS.2.1f'));
  assert.equal(new Set(s.cards.map(x => x.code)).size, s.cards.length);   // no code twice
  assert.deepEqual(standardsNow('ready', { screening: false, goals: {} }).cards, []);   // Brain Break: no literacy standard
  assert.deepEqual(standardsNow(null, { screening: false, goals: {} }).cards, []);
  for (const codes of Object.values(SOURCE_DEPR)) codes.forEach(code => assert.ok(DEPR[code], code));   // every mapped code is on the sheet
});

test('DEPR evidence counts children here, once per code; NS and executive function count for nothing', () => {
  const g = goalEvidence([kid(1, 'A', { present: true, obs: { wall: 'ok' }, a1: 5, a1_status: 'correct' }), kid(2, 'B', { present: false, obs: { wall: 'ok' } }),
    kid(3, 'C', { present: true, stop: ['N'], b8: { level: 2, items: { C4: { score: '1' }, C0: { score: 'NS' } } } })]);
  assert.equal(g['K.LA.6.1'], 1);
  assert.equal(g['K.LA.4.1a'], 1);
  assert.equal(g['8.R.1.1'], 1); assert.equal(g['8.FS.4.1a'], 1);
  assert.equal(g['8.LS.1.1c'], undefined);       // C0 was not scored
});

test('trend: only children with a history profile; anonymize swaps names for codes', () => {
  const t = classTrend([kid(1, 'Nobody-Real', { present: true })]);
  assert.equal(t.withHistory, 0);
  assert.equal(anonymize('Model STOP with Ana, Anabel next to the leader', [{ name: 'Ana', no: 2 }, { name: 'Anabel', no: 5 }]), 'Model STOP with #2, #5 next to the leader');
});

test('live feed: a comprehension check item becomes one event, aligned to comprehension', async () => {
  const { dataEvents } = await import('../lib/feed.ts');
  const C = { boxes: BOXES, words: [], letters: [], brainBreaks: [] };
  const a = { id: 's1', name: 'Luna', recorded_by: 'Assistant' }, b = { ...a, b8: { items: { C3: { score: '1', support: 'Visual prompt' } } } };
  const ev = dataEvents([a], [b], C, '2026-12-01T10:00:00Z', () => 'assess');
  assert.equal(ev.length, 1);
  assert.match(ev[0].what, /Comprehension check · sequences story pictures: correct, visual prompt/);
  assert.equal(ev[0].dom, 'cp');
  assert.equal(dataEvents([b], [b], C, '2026-12-01T10:00:00Z', () => 'assess').length, 0);
});

test('precheck: results so far over children here, and the child whose screen is open now', async () => {
  const { precheck } = await import('../lib/exec.ts');
  const it = (n: number) => Array.from({ length: 5 }, (_, i) => ({ done: i < n }));
  const p = precheck({
    students: [kid(1, 'A', { present: true, started_at: 't1', finished_at: 't2' }) as never, kid(2, 'B', { present: true, started_at: 't3' }) as never,
      kid(3, 'C', { present: true, started_at: 't4' }) as never, kid(4, 'D', { present: false, started_at: 't9' }) as never],
    results: [{ complete: true, start_total: 6, start_level: 2, partial_total: 6, items: it(5) }, { complete: false, start_total: null, start_level: null, partial_total: 2, items: it(2) },
      { complete: false, start_total: null, start_level: null, partial_total: 1, items: it(1) }, { complete: false, start_total: null, start_level: null, partial_total: 0, items: it(0) }],
  });
  assert.equal(p.done, 1); assert.equal(p.of, 3); assert.equal(p.levels[2], 1); assert.equal(p.avg, 6);
  assert.equal(p.now?.name, 'C');              // most recently opened, absent child ignored
  assert.equal(p.now?.items, 1);
});

test('lesson export: student numbers only, one row per record, NS kept as NS', async () => {
  const { detailRows, toCsv, DETAIL_HEAD } = await import('../lib/export.ts');
  const st = [{ no: 3, name: 'Luna', present: true, obs: { move: 'sup' }, stop: ['Y', null, 'N'], a2_mode: 'AAC', a2_support: 'model',
    b8: { level: 2, sequence: 'Two pictures', items: { C0: { score: '1', mode: 'Pointing', support: 'Independent' }, C4: { score: 'NS', note: 'left early' } } } }];
  const res = [{ items: [{ n: 3, score: 4, status: 'correct', done: true }, { n: 4, score: 1, status: 'correct', done: true }], re_items: [], rescreened: false }];
  const rows = detailRows(st as never, res, { boxes: BOXES, compItems: [{ id: 'C0', label: 'Identifies a story character' }, { id: 'C4', label: 'Communicates how someone helped' }] });
  const csv = toCsv([DETAIL_HEAD, ...rows]);
  assert.ok(!csv.includes('Luna'));
  assert.deepEqual(rows.map(r => r[1]), ['attendance', 'initial', 'initial', 'lesson part', 'executive function', 'executive function', 'comprehension', 'comprehension', 'comprehension', 'comprehension']);
  assert.deepEqual(rows.find(r => r[2] === 'Item 4 · expressive vocabulary')!.slice(3, 6), ['1', 'AAC', 'Model']);
  assert.deepEqual(rows.find(r => r[2] === 'STOP 3')!.slice(3), ['0', '', '', 'did not stop', '']);
  assert.deepEqual(rows.find(r => r[2] === 'Communicates how someone helped')!.slice(3, 7), ['NS', '', '', 'left early']);
});

test('By part off: lesson-part marks do not count toward DEPR evidence; the screen and checks still do', () => {
  const k = [kid(1, 'A', { present: true, obs: { wall: 'ok', move: 'ok' }, a2: 1, a2_status: 'correct' })];
  assert.equal(goalEvidence(k)['K.LS.1.1b'], 1);                       // from the move mark
  assert.equal(goalEvidence(k, { parts: false })['K.LS.1.1b'], undefined);
  assert.equal(goalEvidence(k, { parts: false })['K.LA.6.1'], 1);        // item 4 still counts
  assert.match(standardsNow('move', { screening: false, goals: {}, parts: false }).cards[0].how, /initial screen/);
});

test('DEPR results per child: best evidence counts; NS and not administered never count; recheck can raise it', async () => {
  const { deprStatus } = await import('../lib/standards.ts');
  const r = deprStatus({ a1: 4, a1_status: 'correct', a2: 1, a2_status: 'correct', a2_support: 'model', a3: 0, a3_status: 'attempted', r3: 1, r3_status: 'correct',
    a4: null, a4_status: 'not_administered', b8: { level: 2, items: { C0: { score: '1', support: 'Independent' }, C4: { score: 'NS' }, C3: { score: '0' } } } });
  assert.equal(r['K.LA.4.1a'].mark, 'sup');            // 4 of 5 words
  assert.equal(r['K.LA.6.1'].mark, 'sup');             // with a model
  assert.equal(r['K.LS.1.1b'].mark, 'met');            // 0 on the first screen, 1 on the recheck
  assert.match(r['K.LS.1.1b'].source, /Recheck/);
  assert.equal(r['K.FS.2.1f'], undefined);             // not administered
  assert.equal(r['8.LS.1.1c'].mark, 'met');            // C0 correct beats C3 incorrect
  assert.equal(r['8.R.1.1'], undefined);               // C4 not scored
  assert.equal(r['8.FS.4.1a'].level, 2);
});
