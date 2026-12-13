// Brain Break (Dec 11): the check-in picks the first activity; each activity's tap gives evidence for a standard. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BB_OBS, firstPick, MOOD_ACTIVITY } from '../lib/brainbreak.ts';
import { deprStatus, DEPR } from '../lib/standards.ts';

test('first pick: the biggest mood group wins; excited and mad count together', () => {
  assert.equal(firstPick({ excited: 3, mad: 2, calm: 4 }).activity, 'fivefinger');    // 5 excited or mad vs 4 calm
  assert.equal(firstPick({ sad: 4, happy: 2, calm: 1 }).activity, 'march');            // tired
  assert.equal(firstPick({ happy: 5, calm: 2, excited: 1 }).activity, 'simon');        // calm
});
test('first pick: ties go excited, then tired, then calm; no answers is calm', () => {
  assert.equal(firstPick({ excited: 2, sad: 2, calm: 2 }).mood, 'excited');
  assert.equal(firstPick({ sad: 3, happy: 3 }).mood, 'tired');
  assert.equal(firstPick({}).mood, 'calm');
  assert.equal(firstPick(null).why, 'No check-in answers yet');
  assert.match(firstPick({ excited: 1, mad: 1, sad: 0, happy: 2 }).why, /2 excited or mad · 0 sad · 2 calm or happy/);
});
test('the board uses the same rule (bbFirst in board.js)', () => {
  const src = readFileSync(new URL('../public/board/js/board.js', import.meta.url), 'utf8');
  assert.match(src, /excited:n\('excited'\)\+n\('mad'\), tired:n\('sad'\), calm:n\('calm'\)\+n\('happy'\)/);
  const content = readFileSync(new URL('../public/board/js/board-content.js', import.meta.url), 'utf8');
  for (const [mood, act] of Object.entries(MOOD_ACTIVITY)) assert.match(content, new RegExp(`id: '${mood}',[^}]*bb: '${act}'`), mood);
});
test('each activity tap is evidence for its standard', () => {
  for (const o of Object.values(BB_OBS)) assert.ok(DEPR[o.code], o.code);
  const r = deprStatus({ obs: { 'bb-march': 'ok', 'bb-simon': 'sup', ready: 'ok' } });
  assert.equal(r['K.LS.1.1b'].mark, 'met');           // marching: both steps, "Lift one knee, then lift the other knee"
  assert.equal(r['K.LS.4.1'].mark, 'sup');            // Simon Says: the action for the English word
  assert.equal(r['K.CR1.1.E'], undefined);            // inhibitory control comes from STOP in Move together, not Simon Says
});
test('the engine gets one observation per tap, on the activity standard', async () => {
  const { recordsToObs } = await import('../lib/engine/fromRecords.ts');
  const O = recordsToObs([{ id: 's1', no: 1, name: 'Ana', obs: { 'bb-fivefinger': 'ok', ready: 'ok' } }], { date: '2026-12-11', startSeq: 1, childKey: s => 'c' + s.no });
  assert.deepEqual(O.map(o => o.standard), ['K.P.1']);   // obs.ready only marks the part as done
});
