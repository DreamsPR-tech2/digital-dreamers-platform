// Run: node --test tests/
// Rules from the education lead's scoring note (replaces the 0–3 column of Toolkit v2.0); since Dec 10, 2026 item 4 is
// 1 point per word (13 points) and the reader level comes from the placement rule, not the total.
// Arrays are scores for items 3, 4, 5, 6, 7 in that order.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../lib/wehelp/scoring.js');

// ---- one item: what the screener records → score + status ----
test('item 3: 1 point per word shown correctly', () => {
  assert.deepEqual(S.scoreItem(3, { words: ['help', 'go', 'stop'] }), { score: 3, status: 'correct' });
  assert.deepEqual(S.scoreItem(3, { words: S.BIG5 }), { score: 5, status: 'correct' });
  assert.deepEqual(S.scoreItem(3, { words: [] }), { score: 0, status: 'attempted' });
  assert.deepEqual(S.scoreItem(3, { words: ['help', 'banana'] }), { score: 1, status: 'correct' });   // only the Big 5 count
});
test('item 4: 1 point per word communicated (Dec 10)', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(n => S.scoreItem(4, { count: n }).score), [0, 1, 2, 3, 4, 5]);
  assert.equal(S.scoreItem(4, { count: 2 }).status, 'correct');
  assert.equal(S.scoreItem(4, { count: 0 }).status, 'attempted');
  assert.equal(S.scoreItem(4, {}), null);   // nothing recorded yet
});
test('item 5: 1 point only for both steps in order', () => {
  assert.equal(S.scoreItem(5, { steps: 2, in_order: true }).score, 1);
  assert.equal(S.scoreItem(5, { steps: 2, in_order: false }).score, 0);
  assert.equal(S.scoreItem(5, { steps: 1 }).score, 0);
  assert.equal(S.scoreItem(5, { steps: 0 }).score, 0);
});
test('item 6: correct sound', () => {
  assert.deepEqual(S.scoreItem(6, { sound: true }), { score: 1, status: 'correct' });
  assert.deepEqual(S.scoreItem(6, { sound: false }), { score: 0, status: 'attempted' });
});
test('item 7: both words of "We help."', () => {
  assert.equal(S.scoreItem(7, { anchor: 2 }).score, 1);
  assert.equal(S.scoreItem(7, { anchor: 1 }).score, 0);
  assert.equal(S.scoreItem(7, { anchor: 0 }).score, 0);
});
test('No response and Not administered are blank, never 0 (9-point tool: NR is not scored)', () => {
  for (const n of S.ITEMS) {
    assert.deepEqual(S.scoreItem(n, { status: 'no_response', words: S.BIG5, count: 5 }), { score: null, status: 'no_response' });
    assert.deepEqual(S.scoreItem(n, { status: 'not_administered' }), { score: null, status: 'not_administered' });
  }
});

// ---- totals and levels ----
const START_CASES = [
  // items 3–7 (item 4 = words said), total, level, flags
  [[5, 5, 1, 1, 1],  13, 3, []],
  [[5, 3, 1, 0, 1],  10, 3, ['sound_game']],              // item 6 is not used for placement
  [[5, 2, 1, 1, 1],  10, 2, []],                          // said 2: Level 3 needs 3
  [[3, 4, 1, 1, 1],  10, 2, ['preteach_words']],          // understood 3: Level 3 needs all 5
  [[5, 0, 0, 0, 0],   5, 2, ['sound_game']],              // understands every word: never Level 1
  [[3, 0, 0, 0, 0],   3, 2, ['preteach_words', 'sound_game']],
  [[2, 5, 1, 1, 1],   10, 1, ['preteach_words']],         // understood 2: Level 1, whatever else
  [[0, 0, 0, 0, 0],   0, 1, ['preteach_words', 'sound_game']],
];
for (const [a, tot, lvl, fl] of START_CASES) {
  test(`start scores ${a.join(',')}`, () => {
    assert.equal(S.total(a), tot, 'total');
    assert.equal(S.level(a), lvl, 'level');
    assert.equal(S.startLevel(a), lvl, 'start level');
    assert.deepEqual(S.flags(a), fl, 'flags');
  });
}
test('placement: every level comes with its reason; item 7 counts only without the Supported tick', () => {
  assert.match(S.placement([2, 5, 1, 1, 1]).reason, /understood 2\/5/);
  assert.match(S.placement([5, 2, 1, 1, 1]).reason, /said 2\/5 \(Level 3 needs 3\)/);
  const helped = { a1: 5, a2: 5, a3: 1, a4: 1, a5: 1, a5_support: 'model' };
  assert.equal(S.student(helped).start_level, 2);
  assert.match(S.student(helped).level_reason, /only with support/);
  assert.equal(S.student({ ...helped, a5_support: 'independent' }).start_level, 3);
  assert.equal(S.placement({}), null);                    // nothing recorded yet
});
test('the total is out of 13', () => { assert.equal(S.MAX_TOTAL, 13); assert.equal(S.MAX[4], 5); });
test('a total of 0 starts at Level 1 and is flagged for the teacher', () => {
  const r = S.student({ a1: 0, a2: 0, a3: 0, a4: 0, a5: 0 });
  assert.equal(r.start_total, 0);
  assert.equal(r.start_level, 1);
  assert.deepEqual(r.teacher_flags, ['zero_total']);
});
test('scores outside each item range are rejected', () => {
  assert.throws(() => S.total([6, 0, 0, 0, 0]), RangeError);
  assert.throws(() => S.total([5, 6, 0, 0, 0]), RangeError);
  assert.throws(() => S.total([5, 1, 2, 0, 0]), RangeError);
  assert.throws(() => S.total({ a1: 0, a2: 0, a3: 0, a4: 0, a5: 0, a3_status: 'maybe' }), RangeError);
});

// ---- not administered and missing ----
const NA = { a1: 5, a1_status: 'correct', a2: 3, a2_status: 'correct', a3: null, a3_status: 'not_administered', a4: 1, a4_status: 'correct', a5: 1, a5_status: 'correct' };
test('a not-administered item stays blank: no total, Level 2 with the reason, teacher flag', () => {
  const r = S.student(NA);
  assert.equal(r.complete, true);
  assert.deepEqual(r.not_administered, [5]);
  assert.equal(r.items[2].score, null);
  assert.equal(r.start_total, null);
  assert.equal(r.partial_total, 10);
  assert.equal(r.auto_level, 2);                 // Level 3 needs the two-step direction, which was not given
  assert.match(r.level_reason, /item 5 not scored/);
  assert.equal(r.start_level, 2);
  assert.equal(r.needs_teacher_level, false);
  assert.deepEqual(r.teacher_flags, ['set_level']);
  assert.deepEqual(r.unscored, [5]);
});
test('not administered wins over a stray score', () => {
  assert.equal(S.itemOf({ a3: 0, a3_status: 'not_administered' }, 5).score, null);
});
test('teacher override sets the level and clears the flag', () => {
  const r = S.student({ ...NA, level_override: 2, level_override_reason: 'Ran out of time' });
  assert.equal(r.start_level, 2);
  assert.equal(r.needs_teacher_level, false);
  assert.deepEqual(r.teacher_flags, []);
});
test('teacher override also works on a full screen', () => {
  assert.equal(S.student({ a1: 5, a2: 1, a3: 0, a4: 0, a5: 0, level_override: 3 }).start_level, 3);
  assert.equal(S.student({ a1: 5, a2: 1, a3: 0, a4: 0, a5: 0, level_override: 3 }).auto_level, 2);
});
test('screens saved under the old 0/1 rule rescore from the stored word count', () => {
  const old = { a1: 5, a1_status: 'correct', a2: 1, a2_status: 'correct', a2_count: 4, a3: 1, a4: 1, a5: 1 };
  assert.equal(S.student(old).items[1].score, 4);
  assert.equal(S.student(old).start_total, 12);
  assert.equal(S.student(old).start_level, 3);
});
test('items not recorded yet are never zero', () => {
  assert.equal(S.total([5, 1, null, 1, 1]), null);
  assert.deepEqual(S.missingItems({ a1: 2, a2: 0 }), [5, 6, 7]);
  assert.equal(S.student({ a1: 2, a2: 0 }).start_level, null);
});
test('No response is not scored: no total, the level comes from the items that were scored', () => {
  const rec = { a1: 5, a2: 4, a3: 1, a4: 1, a5_status: 'no_response' };
  assert.equal(S.total(rec), null);
  assert.equal(S.partialTotal(rec), 11);
  const r = S.student(rec);
  assert.equal(r.needs_teacher_level, false);
  assert.equal(r.start_level, 2);                 // Level 3 needs "We help.", which was not scored
  assert.deepEqual(r.teacher_flags, ['set_level']);
});
test('bonus never changes the total', () => {
  assert.equal(S.student({ a1: 1, a2: 1, a3: 1, a4: 1, a5: 1, bonus: 'Completed' }).start_total, 5);
});

// ---- flags that use stored support ----
test('needs_model when items 4 or 7 needed a model', () => {
  assert.deepEqual(S.flags({ a1: 5, a2: 1, a3: 1, a4: 1, a5: 1, a5_support: 'model' }), ['needs_model']);
  assert.deepEqual(S.flags({ a1: 5, a2: 0, a3: 1, a4: 1, a5: 1, a2_support: 'model' }), ['needs_model']);
  assert.deepEqual(S.flags({ a1: 5, a2: 1, a3: 1, a4: 1, a5: 1, a2_support: 'prompt' }), []);
});

// ---- response rows (the screen tool) ----
const rows = (o) => S.applyRows({ ...o }, true);
test('rows: item 3 one point per Correct row; Supported still counts', () => {
  const r = rows({ q3: ['C', 'C', 'I', 'C', 'C'], q3_sup: [false, true, false, false, false] });
  assert.equal(r.a1, 4); assert.equal(r.a1_status, 'correct'); assert.deepEqual(r.a1_words, ['help', 'do', 'go', 'stop']);
});
test('rows: an NR word leaves item 3 partly scored, not complete', () => {
  const r = rows({ q3: ['C', 'NR', 'C', 'C', 'C'] });
  assert.equal(r.a1, 4); assert.equal(r.a1_status, 'no_response');
  assert.equal(S.total({ ...r, a2: 1, a3: 1, a4: 1, a5: 1 }), null);
});
test('rows: item 4 one point per Correct row, like item 3; open rows leave it partly scored', () => {
  assert.equal(rows({ q4: ['C', 'C', 'C', 'I', 'C'] }).a2, 4);
  assert.equal(rows({ q4: ['I', 'I', 'I', 'I', 'I'] }).a2, 0);
  assert.equal(rows({ q4: ['C', 'C', 'C', 'I', 'C'] }).a2_count, 4);
  const open = S.applyRows({ q4: ['C', 'I', null, null, null] }, false);
  assert.equal(open.a2_status, null);                                 // still open while screening
  const nr = rows({ q4: ['C', 'NR', 'C', 'I', 'I'] });
  assert.equal(nr.a2_status, 'no_response'); assert.equal(S.itemOf(nr, 4).score, 2);   // keeps the words it has, like item 3
});
test('rows: single-row items; NR not scored; blank = not administered once saved', () => {
  const r = rows({ q5: ['C'], q6: ['I'], q7: ['NR'], q3: [null, null, null, null, null] });
  assert.deepEqual([r.a3, r.a4, r.a5], [1, 0, null]);
  assert.deepEqual([r.a3_status, r.a4_status, r.a5_status, r.a1_status], ['correct', 'attempted', 'no_response', 'not_administered']);
  assert.equal(S.applyRows({ q5: [null] }, false).a3_status, null);
});
test('rows are derived from stored scores for older records', () => {
  const rs = S.rowSummary({ a1: 3, a1_status: 'correct', a1_words: ['help', 'go', 'stop'], a2: 1, a2_count: 4, a2_support: 'model', a3: 1, a3_support: 'prompt', a4: 0, a5: 1 });
  assert.equal(rs.receptive, 3);
  assert.equal(rs.scored, 13);                        // 5 words + 5 words + items 5–7
  assert.equal(rs.independent, 3 + 0 + 0 + 0 + 1);    // item 4 and item 5 were supported
});

// ---- targeted recheck ----
const full = (no, a) => ({ student_no: no, a1: a[0], a2: a[1], a3: a[2], a4: a[3], a5: a[4] });
test('recheck: the bottom half of the children screened with complete results (Dec 12; was the bottom three)', () => {
  assert.deepEqual([0, 1, 3, 4, 6, 7, 8, 12, 13].map(S.recheckCount), [0, 0, 1, 2, 3, 3, 4, 6, 6]);   // Dec 14 demo: 6 assessed → bottom 3
  const c = S.classSummary([full(1, [5, 1, 1, 1, 1]), full(2, [2, 0, 0, 0, 0]), full(3, [4, 1, 1, 0, 1]), full(4, [3, 1, 0, 0, 0])]);
  assert.equal(c.recheck_count, 2);
  assert.deepEqual(c.students.map(r => r.recheck_selected), [false, true, false, true]);
  assert.deepEqual(c.students.map(r => r.recheck_rank), [4, 1, 3, 2]);
});
test('recheck: ties at the cut broken by fewer independent responses, then receptive vocabulary', () => {
  const a = full(1, [3, 1, 1, 0, 0]), b = { ...full(2, [3, 1, 1, 0, 0]), a3_support: 'prompt' }, c = full(3, [5, 1, 1, 1, 1]), d = full(4, [1, 0, 1, 0, 0]), e = full(5, [2, 0, 1, 0, 0]);
  const s = S.classSummary([a, b, c, d, e, full(6, [5, 1, 1, 1, 1]), full(7, [5, 1, 1, 1, 1])]);   // 7 screened → 3
  assert.deepEqual(s.students.map(r => r.recheck_selected), [false, true, false, true, true, false, false]);
});
test('recheck: incomplete records are never ranked; the teacher may add or remove', () => {
  const s = S.classSummary([full(1, [5, 1, 1, 1, 1]), { student_no: 2, a1: 0, a2: 0, a3: 0, a4: 0, a5_status: 'no_response' },
    { ...full(3, [1, 0, 0, 0, 0]), recheck_pick: false }, { ...full(4, [5, 1, 1, 1, 1]), recheck_pick: true }]);
  assert.equal(s.students[1].recheck_rank, null);
  assert.equal(s.students[2].recheck_auto, true); assert.equal(s.students[2].recheck_selected, false);
  assert.equal(s.students[3].recheck_selected, true);
});
test('recheck: the same screen again, recorded on its own (rq rows → r-fields)', () => {
  const rec = { ...full(1, [2, 0, 0, 0, 0]), a1_status: 'attempted', a2_status: 'attempted', a3_status: 'attempted', a4_status: 'attempted', a5_status: 'attempted', recheck_pick: true };   // a class of one: the teacher adds the child
  rec.rq3 = ['C', 'C', 'C', 'I', 'C']; rec.rq4 = ['C', 'C', 'C', 'I', 'I']; rec.rq5 = ['C']; rec.rq6 = ['I'];
  S.applyRows(rec, false, true);
  let r = S.classSummary([rec]).students[0];
  assert.equal(rec.a1, 2, 'first screen unchanged');
  assert.deepEqual([rec.r1, rec.r2, rec.r3, rec.r4], [4, 3, 1, 0]); assert.equal(rec.r5 ?? null, null);   // item 7 not given yet
  assert.equal(r.rescreened, true); assert.equal(r.re_complete, false); assert.equal(r.re_total, null); assert.equal(r.re_partial_total, 8);
  rec.rq7 = ['C']; S.applyRows(rec, false, true);
  r = S.classSummary([rec]).students[0];
  assert.equal(r.re_total, 9); assert.equal(r.re_level, 2); assert.equal(r.re_change, 7);   // understood 4 of 5: Level 2
  assert.match(r.re_level_reason, /understood 4\/5/);
  assert.equal(r.rescreen_done, true);
  rec.rq7 = ['NR']; S.applyRows(rec, true, true);
  assert.equal(S.classSummary([rec]).students[0].re_total, 8);   // Dec 12: an NR on the recheck keeps the first screen's answer (0 here), not the earlier recheck tap
});

test('recheck keeps the first screen (Dec 12): only rows not correct on their own are asked; each row is the better of both', () => {
  const rec = { recheck_pick: true,
    q3: ['C', 'C', 'C', 'I', 'I'], q3_sup: [false, false, false, false, false],    // 3 of 5 words
    q4: ['C', 'C', 'I', 'I', 'I'], q4_sup: [false, true, false, false, false],     // 2 words, one with support
    q5: ['C'], q5_sup: [false], q6: ['I'], q6_sup: [false], q7: ['C'], q7_sup: [true] };   // "We help." only with support
  S.applyRows(rec, true, false);
  const first = S.classSummary([rec]).students[0];
  assert.equal(first.start_total, 3 + 2 + 1 + 0 + 1);
  assert.deepEqual(S.askRows(rec, 3), [3, 4]); assert.deepEqual(S.askRows(rec, 4), [1, 2, 3, 4]);   // the supported word is asked again
  assert.deepEqual(S.askRows(rec, 5), []); assert.deepEqual(S.askRows(rec, 7), [0]);
  // the recheck goes worse on everything it asks, and even marks a kept row wrong: nothing is lost
  rec.rq3 = ['I', 'I', 'I', 'I', 'I']; rec.rq4 = ['I', 'I', 'I', 'I', 'I']; rec.rq5 = ['I']; rec.rq6 = ['NR']; rec.rq7 = ['I'];
  S.applyRows(rec, true, true);
  let r = S.classSummary([rec]).students[0];
  assert.equal(r.re_total, first.start_total); assert.equal(r.re_change, 0);
  assert.equal(r.re_level, first.start_level);
  // and it can gain: two more words shown, "We help." on their own now, the /h/ sound
  rec.rq3 = [null, null, null, 'C', 'C']; rec.rq6 = ['C']; rec.rq7 = ['C']; rec.rq7_sup = [false];
  S.applyRows(rec, true, true);
  r = S.classSummary([rec]).students[0];
  assert.equal(r.re_total, 5 + 2 + 1 + 1 + 1); assert.equal(r.re_change, 3);
  assert.deepEqual(rec.r1_words, ['help', 'do', 'see', 'go', 'stop']);
  // before the recheck is saved, a row asked again and not marked yet is still open
  const open = { ...rec, rq3: [null, null, null, null, null], re_finished_at: null };
  S.applyRows(open, false, true);
  assert.equal(S.classSummary([open]).students[0].re_complete, false);
});

test('recheck stored without rows (older records): never below the first screen, item by item', () => {
  const rec = { a1: 4, a1_status: 'correct', a2: 3, a2_status: 'correct', a3: 1, a3_status: 'correct', a4: 1, a4_status: 'correct', a5: 1, a5_status: 'correct',
    r1: 2, r1_status: 'correct', r2: 5, r2_status: 'correct', r3: 0, r3_status: 'attempted', r4: null, r4_status: 'no_response', r5: 1, r5_status: 'correct' };
  const r = S.classSummary([rec]).students[0];
  assert.equal(r.re_total, 4 + 5 + 1 + 1 + 1); assert.ok(r.re_change >= 0);
});

// ---- Comprehension check (Dec 1 Assessment Center, tool 4) ----
test('Comprehension check: 1 / 0 / NS, NS never counted as 0, class-panel mark from the sequencing item', () => {
  const b8 = { level: 2, sequence: 'Three pictures', items: { C0: { score: '1', support: 'Independent', mode: 'Pointing' }, C1: { score: '1', support: 'Verbal prompt' },
    C2: { score: '0' }, C3: { score: '1', support: 'Modeling' }, C4: { score: 'NS', note: 'absent for retell' } } };
  const c = S.comprehension({ b8 });
  assert.equal(c.scored, 4); assert.equal(c.correct, 3); assert.equal(c.independent, 1); assert.equal(c.not_scored, 1);
  assert.equal(c.complete, true); assert.equal(c.level, 2); assert.equal(c.sequence, 'Three pictures');
  assert.equal(c.obs, 'sup');                                    // sequencing correct with a model
  assert.equal(S.comprehension({ b8: { items: { C3: { score: '1' } } } }).obs, 'ok');
  assert.equal(S.comprehension({ b8: { items: { C3: { score: 'NS' } } } }).obs, null);   // not scored is not a 0
  assert.equal(S.comprehension({ b8: { items: { C0: { score: '1' } } } }).complete, false);
  assert.equal(S.comprehension({}).recorded, false);
});

// ---- class ----
const CLASS_CASES = [
  [[1, 2, 2, 3], 2],
  [[1, 1, 2, 2], 1],      // tie → lower level
  [[3, 3, 1, 1, 2], 1],   // tie → lower level
];
for (const [levels, expected] of CLASS_CASES) {
  test(`class level for ${levels.join(',')}`, () => assert.equal(S.classLevel(levels), expected));
}
test('class level ignores unscreened students; none screened → blank', () => {
  assert.equal(S.classLevel([null, 3, undefined]), 3);
  assert.equal(S.classLevel([]), null);
});

const STOP_CASES = [
  [6, 2, 75, false],
  [1, 3, 25, true],
  [0, 0, null, false],
];
for (const [yes, no, pct, flag] of STOP_CASES) {
  test(`executive function check ${yes} yes / ${no} no`, () => {
    assert.equal(S.stopPercent(yes, no), pct);
    assert.deepEqual(S.stopFlags(S.stopPercent(yes, no)), flag ? ['repeat_stop_go'] : []);
  });
}

// ---- class summary, picker, CSV ----
const roster = [
  { student_no: 1, a1: 5, a1_status: 'correct', a1_words: S.BIG5, a2: 1, a2_status: 'correct', a2_count: 4, a2_mode: 'Speech',
    a3: 0, a3_status: 'attempted', a3_steps: 1, a3_support: 'prompt', a4: 0, a4_status: 'attempted', a5: 1, a5_status: 'correct',
    rc: { t5: 'CI', t6: 'CS' }, stop_yes: 3, stop_no: 1, collected: 'Live demonstration', screened_by: 'Assistant' },
  { student_no: 2, a1: 0, a1_status: 'attempted', a1_words: [], a2: 0, a2_status: 'attempted', a3: 0, a3_status: 'attempted', a4: 0, a4_status: 'attempted', a5: 0, a5_status: 'attempted',
    zero_notes: { a1: 'distracted', a4: 'did not want to take part' }, stop_yes: 1, stop_no: 2, engagement_note: 'tired, said "later"' },
  { student_no: 3, a1: 5, a2: 1, a3: 1, a4: 1, a5: 1, a5_anchor: 2, a5_mode: 'AAC', a5_support: 'model', bonus: 'Completed',
    b8: { level: 3, sequence: 'Two pictures', items: { C0: { score: '1' }, C1: { score: '1' }, C2: { score: '0' }, C3: { score: 'NS' } } } },
  { student_no: 4, a1: 2, a2: 0 },   // screen not finished
  { ...NA, student_no: 5 },
];

test('class summary', () => {
  const c = S.classSummary(roster);
  assert.equal(c.screened, 4);
  assert.equal(c.not_screened, 1);
  assert.equal(c.with_total, 3);
  assert.equal(c.target_met, 2);                 // 10 and 9 meet 7+; 0 does not
  assert.deepEqual(c.level_counts, { 1: 1, 2: 3, 3: 0 });   // #1 no direction, #3 said 1 word, #5 direction not given
  assert.equal(c.needs_teacher_level, 0);
  assert.equal(c.class_level, 2);
  assert.equal(c.recheck_complete, 3); assert.equal(c.recheck_count, 1);
  assert.deepEqual(c.rescreen_list, [1]);  // the bottom half of the three with complete results: #2 (total 0)
  assert.equal(c.stop_percent, 57.1);            // 4 of 7
  assert.deepEqual(c.flag_counts, { preteach_words: 1, sound_game: 2, needs_model: 1 });   // #2 (0 words); #5 now shows all 5
  assert.deepEqual(c.teacher_flag_counts, { zero_total: 1, set_level: 1 });
  assert.equal(c.students[3].complete, false);
  assert.deepEqual(c.students[3].missing, [5, 6, 7]);
  assert.equal(c.students[0].recheck_selected, false); assert.equal(c.students[1].recheck_selected, true);
  assert.equal(c.students[1].rescreen_done, false);
});

test('sequencing picker calls recheck students first', () => {
  assert.deepEqual(S.pickerOrder([roster[2], roster[0], roster[3], roster[1]]), [3, 0, 1, 2]);
});

test('CSV: column order, no names, statuses, blanks for not scored, recheck and comprehension check', () => {
  const csv = S.toCSV(roster.map(r => ({ ...r, first_name: 'SHOULD_NOT_APPEAR' })), '2026-12-01');
  const lines = csv.trim().split('\r\n');
  const head = lines[0].split(',');
  assert.equal(lines[0], S.CSV_COLUMNS.join(','));
  assert.equal(lines.length, 6);
  assert.ok(!csv.includes('SHOULD_NOT_APPEAR'));
  const row = i => { const cells = lines[i].match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(c => c.replace(/,$/, '')); return Object.fromEntries(head.map((h, k) => [h, cells[k]])); };
  const r1 = row(1);
  assert.equal(r1.item3_score, '5'); assert.equal(r1.item3_words_correct, 'help;do;see;go;stop');
  assert.equal(r1.item4_words_count, '4');
  assert.equal(r1.item5_steps, '1'); assert.equal(r1.item5_status, 'Attempted-incorrect'); assert.equal(r1.item5_assistance, 'Prompt');
  assert.equal(r1.total, '10'); assert.equal(r1.start_level, '2'); assert.equal(r1.level_reason, 'two-step direction not yet');   // 5 + 4 words + 0 + 0 + 1; no two-step direction
  assert.equal(r1.collected, 'Live demonstration'); assert.equal(r1.screener, 'Assistant');
  assert.equal(r1.recheck_selected, 'no');   // bottom half of 3 screened = 1: only #2
  const r2 = row(2);
  assert.equal(r2.engagement_note, '"tired, said ""later"""');
  assert.equal(r2.notes, 'item 3: distracted; item 6: did not want to take part');
  assert.equal(r2.teacher_flags, 'zero_total');
  assert.equal(r2.recheck_selected, 'yes');
  const r3 = row(3);
  assert.equal(r3.item8_bonus, 'Completed');
  assert.equal(r3.b8_reader_level, '3'); assert.equal(r3.b8_sequence, 'Two pictures'); assert.equal(r3.b8_character, '1');
  assert.equal(r3.b8_story_event, '0'); assert.equal(r3.b8_sequences_pictures, 'NS'); assert.equal(r3.b8_how_helped, '');
  assert.equal(r3.b8_correct, '2'); assert.equal(r3.b8_scored, '3');
  const r5 = row(5);
  assert.equal(r5.item5_score, ''); assert.equal(r5.item5_status, 'Not administered');
  assert.equal(r5.total, ''); assert.equal(r5.start_level, '2'); assert.equal(r5.teacher_flags, 'set_level');   // item 5 not given: Level 2
  assert.equal(S.csvFileName('2026-12-01'), 'DREAMS_WeHelpQuickCheck_Results_2026-12-01_v05.csv');
});

test('old 0–3 scores on a device do not break the class summary', () => {
  const c = S.classSummary([{ a1: 3, a2: 2, a3: 1, a4: 0, a5: 3 }, { a1: 5, a2: 1, a3: 1, a4: 1, a5: 1 }]);
  assert.ok(c.students[0].invalid);
  assert.equal(c.students[0].complete, false);
  assert.equal(c.screened, 1);
  assert.ok(S.toCSV([{ student_no: 1, a1: 3, a2: 2 }]).startsWith('student_no,'));
});

// Dec 12 kindergarten demo: 12 children screened that day → the 6 lowest are rechecked; absent or unfinished ones never count
test('recheck: 12 screened on the day → the bottom 6; children not screened are left out', () => {
  const totals = [[5, 1, 1, 1, 1], [1, 0, 0, 0, 0], [4, 1, 1, 1, 1], [0, 0, 0, 0, 0], [3, 1, 1, 0, 1], [2, 0, 1, 0, 0],
    [5, 1, 1, 1, 0], [2, 1, 0, 0, 0], [4, 1, 0, 1, 1], [3, 0, 0, 0, 0], [5, 0, 1, 1, 1], [1, 1, 0, 0, 0]];
  const recs = [...totals.map((a, i) => full(i + 1, a)), { student_no: 13 }, { student_no: 14, a1: 2, a2: 0 }];   // #13 absent, #14 not finished
  const c = S.classSummary(recs);
  assert.equal(c.recheck_complete, 12); assert.equal(c.recheck_count, 6);
  const picked = c.students.map((r, i) => r.recheck_selected ? i + 1 : null).filter(Boolean);
  assert.equal(picked.length, 6);
  const tot = recs.map(r => S.student(r).start_total);
  const worstUnpicked = Math.min(...c.students.map((r, i) => !r.recheck_selected && tot[i] !== null ? tot[i] : 99));
  for (const n of picked) assert.ok(tot[n - 1] <= worstUnpicked, `#${n} picked with ${tot[n - 1]}, someone lower (${worstUnpicked}) left out`);
  assert.ok(!picked.includes(13) && !picked.includes(14));
});
