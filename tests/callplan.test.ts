// Who to call on the Lesson page (lib/callplan.ts). Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { callPlan, missedWord, todayData, type CallStudent } from '../lib/callplan.ts';
import { EF_OBS, DEPR } from '../lib/standards.ts';

const kid = (id: string, x: Partial<CallStudent> = {}): CallStudent => ({ id, name: id, present: true, ...x });
// Ana missed "help" and "We help."; Ben missed "see"; Cai got everything; Dee is not screened; Eli is absent.
const list = [
  kid('Ana', { q3: ['I', 'C', 'C', 'C', 'C'], q7: ['I'], q5: ['C'], q5_sup: [true], obs: { intro: 'ok' } }),
  kid('Ben', { q3: ['C', 'C', 'I', 'C', 'C'], q7: ['C'], stop: ['N', 'Y'], obs: { intro: 'ok', move: 'sup' } }),
  kid('Cai', { q3: ['C', 'C', 'C', 'C', 'C'], q7: ['C'], q5: ['C'], obs: { intro: 'ok', move: 'ok', pep: 'ok' } }),
  kid('Dee'),
  kid('Eli', { present: false, q3: ['I', 'I', 'I', 'I', 'I'] }),
];
const res = [{ start_total: 3 }, { start_total: 5 }, { start_total: 9 }, {}, { start_total: 1 }];

test('missed words come from the screen rows, then the stored word lists', () => {
  assert.equal(missedWord(list[0], 'help'), true);
  assert.equal(missedWord(list[0], 'do'), false);
  assert.equal(missedWord(kid('x', { a1_words: ['help', 'go'] }), 'see'), true);
  assert.equal(missedWord(kid('x'), 'help'), null);   // not asked yet is not a miss
  assert.equal(todayData(list[2]), 3);
});

test('Learn with Pep: the word on the board → children who missed it', () => {
  const p = callPlan('pep', list, res, { word: 0 })!;
  assert.deepEqual(p.groups[0].kids.map(k => k.name), ['Ana']);   // Eli also missed it but is not here
  assert.match(p.groups[0].kids[0].why, /missed “help” on item 3/);
});

test('Make Sentences: easy frames go to the lowest scorers who struggled with the word; Level 3 to the highest', () => {
  // Level 1 "We ___." (Dec 11): the picked Power Word, help by default (plus item 7 "We help.")
  const l1 = callPlan('sent', list, res, { sentLevel: 1 })!;
  assert.equal(l1.groups[0].kids[0].name, 'Ana');
  assert.match(l1.groups[0].kids[0].why, /We help/);
  assert.match(l1.groups[0].title, /We ___\./);
  assert.deepEqual(callPlan('sent', list, res, { sentLevel: 1, sentPick: 'see' })!.groups[0].kids.map(k => k.name), ['Ben']);
  // Level 2 "I see a ___.": the word see
  const l2 = callPlan('sent', list, res, { sentLevel: 2 })!;
  assert.deepEqual(l2.groups[0].kids.map(k => k.name), ['Ben']);   // missed "see"
  // Level 3 "The ___ helps us.": the highest scorers
  const l3 = callPlan('sent', list, res, { sentLevel: 3 })!;
  assert.deepEqual(l3.groups[0].kids.map(k => k.name), ['Cai', 'Ben', 'Ana']);
});

test('Comprehension: the highest scorers get the hardest question, the lowest the easiest', () => {
  const p = callPlan('comp', list, res)!;
  assert.match(p.groups[0].title, /C4/);
  assert.equal(p.groups[0].kids[0].name, 'Cai');
  const last = p.groups.at(-1)!;
  assert.match(last.title, /C1/);   // the easiest question
  assert.deepEqual(last.kids.map(k => k.name), ['Ana']);
});

test('Closing: the least data today first; Move together: item 5 and STOP marks', () => {
  assert.equal(callPlan('close', list, res)!.groups[0].kids[0].name, 'Dee');
  const m = callPlan('move', list, res)!;
  assert.deepEqual(m.groups[0].kids.map(k => k.name), ['Ana']);
  assert.deepEqual(m.groups[1].kids.map(k => k.name), ['Ben']);
  assert.equal(callPlan('today', list, res), null);
});

test('final standards list: five executive functions, each tied to a DEPR code on the sheet', () => {
  assert.deepEqual(EF_OBS.map(e => e.name), ['Working memory', 'Sustained attention', 'Self-regulation', 'Inhibitory control', 'Cognitive flexibility']);
  for (const e of EF_OBS) assert.ok(DEPR[e.related], e.related);
});
