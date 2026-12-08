// The growth report (lib/engine/growth.ts) on the template's worked example: Dec 1–11 (engine-golden.json) and the
// retention run to Dec 23 (engine-golden-retention.json). Every number is the engine's own output, counted.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { growthReport, takeCheckpoint, checkpointCsv } from '../lib/engine/growth.ts';
import { STAGES } from '../lib/engine/engine.ts';

const load = (f: string) => JSON.parse(readFileSync(new URL('./fixtures/' + f, import.meta.url), 'utf8'));
const fx = load('engine-golden.json'), rx = load('engine-golden-retention.json');
const weeks = [{ name: 'Week 1', date: '2026-12-04' }, { name: 'Week 2', date: '2026-12-11' }];

test('a checkpoint is the engine as of that date: the same stages as the template', () => {
  const c = takeCheckpoint(fx.input, { name: 'Dec 11', date: '2026-12-11' });
  for (const e of fx.expected.rows.filter((r: any) => r.current)) {
    const r = c.rows.find(x => x.child === e.child && x.standard === e.standard && x.level === e.level)!;
    assert.equal(r.stage, e.stage, `${e.child} ${e.standard}`);
  }
  assert.equal(c.configVersion, fx.input.config.version);
  const a = c.rows.find(r => r.child === 'Child A' && r.standard === 'K.LS.3.1')!;
  assert.equal(a.level, 2); assert.equal(a.priorBest, 'Generalized');   // moved up a level after Generalized at level 1
});

test('movement: every row compared once; up, same, down, level-ups and first evidence add up', () => {
  const R = growthReport(fx.input, weeks), m = R.movement[0];
  const inMatrix = STAGES.reduce((t, s) => t + STAGES.reduce((u, z) => u + m.matrix[s][z], 0), 0);
  assert.equal(inMatrix + m.levelUps, m.compared);
  const fromNee = STAGES.reduce((t, z) => t + m.matrix['Not enough evidence'][z], 0), neeStays = m.matrix['Not enough evidence']['Not enough evidence'];
  assert.equal(m.up + m.same + m.down + (fromNee - neeStays - m.firstEvidence) + m.firstEvidence + neeStays, m.compared);
  assert.equal(m.levelUps, 1);                                          // Child A, K.LS.3.1, level 1 → 2
  assert.equal(m.down, 0);
});

test('on track and lasting mastery credit a level already passed; retention checks are counted', () => {
  const R = growthReport(fx.input, weeks);
  assert.equal(R.onTrack.atOrAboveIndependent, 2);                      // Child A (Generalized at level 1), Child F (Independent)
  assert.equal(R.lasting.generalizedOrMaintained, 1);                   // Child A
  const D = growthReport(rx.input, [{ name: 'Dec 11', date: '2026-12-11' }, { name: 'Dec 23', date: '2026-12-23' }]);
  assert.equal(D.lasting.generalizedOrMaintained, 2);                   // + Child F, Maintained by Dec 23
  assert.equal(D.lasting.retentionChecks, 3); assert.equal(D.lasting.retentionRate, 1);
  assert.equal(D.checkpoints[1].rows.find(r => r.child === 'Child F' && r.standard === 'K.LS.5.1a')!.stage, 'Maintained');
});

test('pace, responsiveness, evidence quality and language blocks are computed and consistent', () => {
  const R = growthReport(fx.input, weeks);
  for (const p of R.pace) { assert.ok(p.reached <= p.started); if (p.medianDays !== null) assert.ok(p.medianDays >= 0); }
  assert.ok(R.responsiveness.changedWithin3 <= R.responsiveness.notYetEpisodes);
  assert.equal(R.responsiveness.changesJudged, 1); assert.equal(R.responsiveness.changesWorking, 0);   // Child B's change: not working
  assert.ok(R.evidence[1].shareEnough! >= R.evidence[0].shareEnough!);  // evidence builds up over the two weeks
  assert.deepEqual(R.byLanguage.map(b => b.language), ['English']);     // the sample's three standards are English Program
  assert.equal(R.byLanguage[0].onTrack.rows, R.onTrack.rows);
});

test('subgroups under the minimum size are suppressed; deterministic; CSV has no names', () => {
  const groupsOf = (c: string) => ({ 'Response mode': fx.input.roster.find((k: any) => k.child === c)?.responseMode || '?' });
  const R = growthReport(fx.input, weeks, { groupsOf, minGroup: 2 });
  for (const g of R.focusByGroup) assert.equal(g.suppressed, g.children < 2);
  assert.ok(R.focusByGroup.filter(g => g.suppressed).every(g => g.focusPerChild === null && g.ratioToMean === null));
  assert.deepEqual(growthReport(fx.input, weeks, { groupsOf, minGroup: 2 }), R);
  const csv = checkpointCsv(R);
  assert.equal(csv.split('\n')[0], 'checkpoint,date,config_version,child,standard,level,stage,answers,days,low_end,high_end,target_language');
  assert.equal(csv.split('\n').length, 1 + R.checkpoints.reduce((t, c) => t + c.rows.length, 0));
});

test('one checkpoint: no movement, a note says why', () => {
  const R = growthReport(fx.input, [{ name: 'Dec 11', date: '2026-12-11' }]);
  assert.deepEqual(R.movement, []); assert.ok(R.notes.some(n => /two checkpoints/.test(n)));
});
