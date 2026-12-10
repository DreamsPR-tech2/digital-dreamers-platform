// Run: npm test. The engine must reproduce the expert template (DREAMS_Assessment_Engine_Template.xlsx) value for
// value: the fixtures are the template's worked example, exported after LibreOffice recalculated every formula.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildPlan, betaInv, networkdays, workday, type EngineInput } from '../lib/engine/engine.ts';

const load = (f: string) => JSON.parse(readFileSync(new URL('./fixtures/' + f, import.meta.url), 'utf8'));

for (const file of ['engine-golden.json', 'engine-golden-retention.json']) {
  const fx = load(file), P = buildPlan(fx.input as EngineInput), E = fx.expected;
  test(`${fx.name}: tomorrow is the next school day`, () => assert.equal(P.tomorrow, E.tomorrow));
  test(`${fx.name}: every child × standard × level row matches the template`, () => {
    assert.equal(P.rows.length, E.rows.length);
    E.rows.forEach((e: any, i: number) => {
      const r = P.rows[i], at = `${e.child} ${e.standard} L${e.level}`;
      assert.deepEqual([r.child, r.standard, r.level], [e.child, e.standard, e.level], at);
      assert.equal(r.stage, e.stage, at + ' stage');
      assert.ok(Math.abs(r.low - e.low) < 1e-9, `${at} low ${r.low} vs ${e.low}`);
      assert.ok(Math.abs(r.high - e.high) < 1e-9, `${at} high ${r.high} vs ${e.high}`);
      for (const k of ['watch', 'coverage', 'evidence', 'evidenceAge', 'changeCheck', 'action', 'tomorrow', 'nextStep', 'why', 'current', 'prereqStatus'])
        assert.deepEqual((r as any)[k], e[k], `${at} ${k}`);
    });
  });
  test(`${fx.name}: children, class decisions and nightly checks match the template`, () => {
    E.children.forEach((e: any) => { const k = P.children.find(x => x.child === e.child)!;
      assert.deepEqual([k.dailyCoverage, k.access, k.wellbeing, k.focus], [e.dailyCoverage, e.access, e.wellbeing, e.focus], e.child); });
    E.classLines.forEach((e: any) => { const c = P.classLines.find(x => x.standard === e.standard)!;
      assert.deepEqual(c.counts, e.counts, e.standard); assert.equal(c.decision, e.decision, e.standard); });
    assert.deepEqual(P.checks.map(c => c.problems), E.checks);
  });
}

test('the same input always gives the same plan', () => {
  const fx = load('engine-golden.json');
  const shuffled = { ...fx.input, obs: [...fx.input.obs].reverse() };
  assert.deepEqual(buildPlan(shuffled), buildPlan(fx.input));
});

test('the one rule: days with no records never change a child\'s numbers', () => {
  const fx = load('engine-golden.json'), base = buildPlan(fx.input);
  // a "No response" (not counted, with the default setting) and a whole-class scan must change no child's counts or bounds
  const extra = [...fx.input.obs, { ...fx.input.obs[0], seq: 9999, outcome: 'No response' }, { ...fx.input.obs[0], seq: 10000, mode: 'Class scan', outcome: 'Seen wrong' }];
  const P = buildPlan({ ...fx.input, obs: extra });
  P.rows.forEach((r, i) => assert.deepEqual([r.n, r.ind, r.low, r.high], [base.rows[i].n, base.rows[i].ind, base.rows[i].low, base.rows[i].high]));
});

test('school-day arithmetic and the Beta bound match Excel', () => {
  const hol = new Set(['2026-12-24', '2026-12-25']);
  assert.equal(networkdays('2026-12-01', '2026-12-11', hol), 9);
  assert.equal(workday('2026-12-11', 1, hol), '2026-12-14');
  assert.equal(workday('2026-12-23', 1, hol), '2026-12-28');
  assert.equal(workday('2026-12-11', -4, hol), '2026-12-07');
  assert.ok(Math.abs(betaInv(0.1, 12, 1) - Math.pow(0.1, 1 / 12)) < 1e-12);   // 11 of 11: low end 0.1^(1/12)
});

test('today\'s records become one observation per check, on its primary standard', async () => {
  const { recordsToObs } = await import('../lib/engine/fromRecords.ts');
  const rec = { id: 's1', no: 1, name: 'Ana', a1: 4, a2: 3, a2_support: 'model', a3: 0, a4_status: 'no_response', a5_status: 'not_administered',
    bonus: 'Attempted', obs: { wall: 'ok', move: 'no', read: '' }, b8: { level: 2, items: { C0: { score: '1', support: 'Independent' }, C4: { score: '0' } } } };
  const O = recordsToObs([rec], { date: '2026-12-11', startSeq: 100, childKey: s => 'child-' + s.no });
  const by = (m: string) => O.find(o => o.measure === m)!;
  assert.equal(by('item:3').outcome, 'With support');               // 4 of 5 words
  assert.equal(by('item:4').outcome, 'With support');               // 3 of 5 words (evidence bar), right after a model
  assert.equal(recordsToObs([{ ...rec, a2: 2 }], { date: '2026-12-11', startSeq: 1, childKey: s => 'c' + s.no }).find(o => o.measure === 'item:4')!.outcome, 'Miss');   // 2 words: a point each, not yet the evidence bar
  assert.equal(by('item:5').outcome, 'Miss');
  assert.equal(by('item:5').standard, 'K.LS.1.1b');                 // one observation, the primary standard only
  assert.equal(by('item:6').outcome, 'No response');
  assert.equal(O.some(o => o.measure === 'item:7'), false);          // not administered: no observation
  assert.equal(by('obs:pep').outcome, 'Independent');               // an old Word wall mark is read as Learn with Pep
  assert.equal(by('obs:move').outcome, 'Miss');
  assert.equal(O.some(o => o.measure === 'reader'), false);       // reader level: placement only, no kindergarten code
  assert.equal(by('comp:C4').outcome, 'Miss');
  assert.deepEqual(O.map(o => o.seq), O.map((_, i) => 100 + i));
  assert.ok(O.every(o => o.child === 'child-1' && o.date === '2026-12-11' && o.mode === 'Individual'));
});

test('recency: 5 misses then 5 right beats 5 right then 5 misses (Dec 8)', () => {
  const fx = load('engine-golden.json'), base = fx.input;
  const seq = (pattern: string, child: string) => [...pattern].map((p, i) => ({ seq: 9000 + i + (child === 'Up' ? 0 : 100), date: '2026-12-0' + (1 + Math.floor(i / 4)), child,
    standard: 'K.LS.3.1', level: 1, part: 'Closing', measure: 'EXIT-SAY', checkType: 'Standard', outcome: p === '1' ? 'Independent' : 'Miss', mode: 'Individual' }));
  const inp = { ...base, obs: [...seq('0000011111', 'Up'), ...seq('1111100000', 'Down')],
    roster: [{ child: 'Up', present: true, lowCheckins: 0 }, { child: 'Down', present: true, lowCheckins: 0 }], changes: [] };
  const P = buildPlan(inp as EngineInput), row = (c: string) => P.rows.find(r => r.child === c && r.standard === 'K.LS.3.1' && r.level === 1)!;
  assert.ok(Math.abs(row('Up').low - 0.46) < 0.01, `Up low ${row('Up').low}`);
  assert.ok(Math.abs(row('Down').low - 0.26) < 0.01, `Down low ${row('Down').low}`);
  assert.ok(row('Up').high > row('Down').high);
});
