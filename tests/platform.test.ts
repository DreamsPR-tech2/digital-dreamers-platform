// Run: npm test  (Node 22: node --experimental-strip-types --test)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { CHILDREN, childByName } from '../lib/children.ts';
import { BIG5, todayEvidence, readiness, groupOf, series, todayIndependence } from '../lib/big5.ts';
import { generatePlan, nextSchoolDay } from '../lib/plan.ts';
import { fillAll } from '../lib/sample.ts';
import { ELOF, IND_ELOF } from '../lib/elof.ts';

const require = createRequire(import.meta.url);
const S = require('../lib/wehelp/scoring.js');
(globalThis as any).WeHelpScoring = S;   // lib/sample.ts reads the scoring rules the browser loads as window.WeHelpScoring

const CONTENT = {
  boxes: ['intro', 'today', 'ready', 'move', 'pep', 'sent', 'read', 'comp', 'close'].map((id, i) => ({ id, n: i + 1, title: id })),
  words: ['help', 'do', 'see', 'go', 'stop'].map(en => ({ en, es: en })),
  letters: [{ L: 'H', word: 'help' }, { L: 'D', word: 'do' }, { L: 'S', word: 'see' }, { L: 'G', word: 'go' }],
  brainBreaks: [{ id: 'fivefinger', en: 'Five-Finger Breathing' }, { id: 'calm', en: 'Calm Breathing' }],
  sequenceCount: { 1: 2, 2: 3, 3: 5 },
};
function sampleLesson() {
  const d: any = { students: CHILDREN.map((c, i) => ({ id: 'id' + i, no: i + 1, name: c.name, zero_notes: {}, stop: [] })),
    stop: { watched: [], turn: 1, turns: 5 }, levelLog: [], activity: { brainBreaks: [], draws: [], stops: [] } };
  fillAll(d, '2026-12-01T15:00:00.000Z');
  return d;
}
const rec = (s: any) => ({ ...s, stop_yes: (s.stop || []).filter((v: string) => v === 'Y').length, stop_no: (s.stop || []).filter((v: string) => v === 'N').length });

test('8 fictional children, none from the earlier rosters', () => {
  assert.equal(CHILDREN.length, 8);
  const old = ['Valentina', 'Liam', 'María', 'Mateo', 'Lucas', 'Noah', 'Sebastián', 'Emma', 'Sofia', 'Isabella', 'Diego', 'Camila', 'Amaya', 'Adrián', 'Gabriela', 'Jomar', 'Kiara', 'Luis', 'Valeria'];
  CHILDREN.forEach(c => assert.ok(!old.includes(c.name), c.name));
  CHILDREN.forEach(c => assert.equal(Object.keys(c.b5Sept).length, 20, c.name));
  assert.equal(childByName('joaquin')?.id, 'joaquin'); // accents don't matter for matching
});

test('Initial screen and box observations become Big 5 evidence', () => {
  const ev = todayEvidence({ a1: 5, a3: 0, a4: 1, a4_support: 'model', obs: { pep: 'sup', 'pep-letters': 'sup', comp: 'ok', ready: 'ok' } } as any);
  assert.equal(ev.ol3.status, 'obs');   // item 3, all five words
  assert.equal(ev.ol1.status, 'not');   // item 5, two-step direction
  assert.equal(ev.pa3.status, 'emg');   // item 6, target sound, but only with a model
  assert.equal(ev.ak3.status, 'emg');   // Learn with Pep's letters mark, with support
  assert.equal(todayEvidence({ obs: { pep: 'ok' } } as any).ak3, undefined);   // Dec 12: the Power Words mark no longer counts for letters
  assert.equal(ev.cp4.status, 'obs');   // sequencing box
  assert.equal(Object.values(ev).some(e => e.source.includes('Ready')), false); // Brain Break is outside the Big 5
  assert.equal(todayEvidence({ a1: 3 }).ol3.status, 'emg');   // 3–4 words: emerging
  assert.equal(todayEvidence({ bonus: 'Completed' }).ol2.status, 'obs');
  assert.equal(todayEvidence({ bonus: 'Not offered' }).ol2, undefined);
  // not administered gives no evidence, never "not yet"
  assert.equal(todayEvidence({ a3: null, a3_status: 'not_administered' } as any).ol1, undefined);
  // second screen replaces the start score for that item
  assert.equal(todayEvidence({ a4: 0, r4: 1 }).pa3.status, 'obs');
  // the best evidence wins (strengths-based): Learn with Pep ✓ beats item 3 = 1 word
  assert.equal(todayEvidence({ a1: 1, obs: { pep: 'ok' } }).ol3.status, 'obs');
});

test('readiness keeps the 70/30 group standard; no evidence and no profile means no group', () => {
  assert.equal(readiness(null, {}), null);
  assert.equal(groupOf(68), 'adv'); assert.equal(groupOf(67), 'pro'); assert.equal(groupOf(45), 'pro'); assert.equal(groupOf(44), 'beg');
  const z = childByName('Zoe')!, l = childByName('Luna')!;
  assert.equal(groupOf(readiness(z, {})), 'adv');
  assert.equal(groupOf(readiness(l, {})), 'beg');
  assert.equal(todayIndependence({ a1: 5, a2: 0, obs: { pep: 'ok', sent: 'no' } }), 50);
  assert.equal(series(childByName('Elías'), {}, 'ol')[0], null); // joined in October
});

test('sample lesson scores follow the 13-point rules and the placement rule (Dec 10)', () => {
  const d = sampleLesson(), sm = S.classSummary(d.students.map(rec));
  assert.equal(sm.screened, 8);
  assert.equal(sm.class_level, 2);
  assert.deepEqual(sm.level_counts, { 1: 2, 2: 5, 3: 1 });   // Aurora (understood 2) → 1; Zoe (no "We help." yet) → 2
  const joaquin = S.student(rec(d.students[1]));
  assert.equal(joaquin.start_total, 7);
  // recheck: the bottom half of 8 (Dec 12; was three) are Luna (3), Aurora (6), Joaquín (7) and the next lowest
  assert.deepEqual(sm.rescreen_list, [1, 4, 5, 7]);
  const j = sm.students[1];
  assert.equal(j.re_total, 11); assert.equal(j.re_change, 4); assert.equal(j.rescreen_done, true);   // same screen again: 7 → 11
  assert.ok(sm.stop_percent! > 50);
});

test('tomorrow’s plan explains every change and presets the board', () => {
  const d = sampleLesson(), recs = d.students.map(rec), sm = S.classSummary(recs);
  const P = generatePlan({ students: d.students, results: sm.students, summary: sm, brainBreaksUsed: ['fivefinger'], content: CONTENT, date: '2026-12-01' });
  assert.equal(P.date, '2026-12-02');
  assert.equal(P.board.level, 2);
  assert.equal(P.board.word, 1);                 // DO is the most-missed Power Word
  assert.equal(P.board.letter, 0);               // /h/ sound game → start on H
  // every line says why; every change also shows how the data got there (recorded → Big 5 / ELOF → rule)
  for (const lines of Object.values(P.boxes)) for (const l of lines) {
    assert.ok(l.why, `no reason for: ${l.text}`);
    if (l.kind !== 'same') assert.ok(l.trail?.saw && l.trail.means && l.trail.rule, `no data trail for: ${l.text}`);
  }
  for (const lines of Object.values(P.kid)) for (const l of lines) assert.ok(l.why, `no reason for child line: ${l.text}`);
  // the plan without data is one line per box, the same for everyone
  assert.deepEqual(Object.keys(P.generic).sort(), CONTENT.boxes.map(b => b.id).sort());
  assert.ok(P.stats.points > 40 && P.stats.decisions > 3 && P.stats.individual > 0, JSON.stringify(P.stats));
  assert.ok(P.boardWhy.word.includes('DO') && P.boardWhy.level.includes('Level 2'));
  assert.ok(P.boxes.pep.some(l => l.kind === 'chg' && /DO \(5\)/.test(l.text)));
  assert.ok(P.boxes.comp.some(l => /Recheck still open/.test(l.text)));
  assert.ok(P.focus && BIG5.some(b => b.id === P.focus!.dom));
  assert.equal(Object.values(P.groups).flat().length, 8);
});

test('next school day skips the weekend', () => {
  assert.equal(nextSchoolDay('2026-12-04'), '2026-12-07');
});

test('every Big 5 indicator maps to an ELOF goal, and each domain lists exactly its indicators’ goals', () => {
  for (const d of BIG5) {
    const codes = new Set(d.ind.flatMap(i => IND_ELOF[i.id] || []));
    d.ind.forEach(i => assert.ok(IND_ELOF[i.id]?.length, `${i.id} has no ELOF goal`));
    codes.forEach(c => assert.ok(ELOF[c], `${c} has no goal statement`));
    assert.deepEqual(d.elof.split(' · ').sort(), [...codes].sort(), d.name);
  }
});

test('live feed: each change becomes one event with its iPad and its DEPR alignment', async () => {
  const { dataEvents, boardEvents, coverage } = await import('../lib/feed.ts');
  const C = { ...CONTENT, places: [{ en: 'School' }] };
  const before: any[] = [{ id: 'a', name: 'Ana', obs: {}, stop: [] }, { id: 'b', name: 'Beto', obs: {}, stop: [] }];
  const after: any[] = [
    { id: 'a', name: 'Ana', present: true, obs: { pep: 'ok' }, stop: ['Y'], a3: 1, a3_status: 'correct', recorded_by: 'Assistant' },
    { id: 'b', name: 'Beto', obs: {}, stop: [] }];
  const dev = (w: string) => (w === 'Teacher' ? 'lead' : 'assess') as any;
  const E = dataEvents(before, after, C, '2026-12-01T15:00:00Z', dev);
  assert.equal(E.length, 4, E.map(e => e.what).join(' | '));
  assert.ok(E.every(e => e.child === 'Ana' && e.who === 'Assistant' && e.device === 'assess'));
  assert.ok(E.find(e => /^5 pep/.test(e.what))!.align.includes('DEPR K.LS.3.1'));
  assert.ok(E.find(e => /item 5/.test(e.what))!.align.includes('K.LS.1.1b'));
  assert.equal(E.find(e => /STOP 1/.test(e.what))!.dom, 'reg');
  assert.ok(E.find(e => /STOP 1/.test(e.what))!.align.includes('K.CR1.1.E'));   // stops on cue, not "no standard"
  const E4 = dataEvents(before, [{ ...before[0], a2: 3, a2_status: 'correct', recorded_by: 'Assistant' }, before[1]], C, '2026-12-01T15:01:00Z', dev);
  assert.match(E4[0].what, /item 4, says Power Words: 3\/5$/);   // item 4 is 0–5 since Dec 10, not "3/1"
  assert.deepEqual(dataEvents(after, after, C, '', dev), []);   // no change, no event
  const B = boardEvents({ cur: 4, signal: 'go' }, { cur: 5, signal: 'stop' }, C, '2026-12-01T15:01:00Z');
  assert.ok(B.some(e => e.what === 'Board moved to 5 pep' && e.align.includes('K.LS.3.1')));
  assert.ok(B.some(e => /STOP called/.test(e.what)));
  const cv = coverage(after);
  assert.equal(cv.doms.find(d => d.id === 'ol')!.kids, 1);
  assert.equal(cv.goals['P-LC 6'], 1);
});

test('live demo: a new room starts mid-lesson with believable, consistent data', async () => {
  const { seedMidLesson, isBlank } = await import('../lib/demoSeed.ts');
  const d: any = { students: CHILDREN.map((c, i) => ({ id: 'id' + i, no: i + 1, name: c.name, zero_notes: {}, stop: [] })),
    stop: { watched: [], turn: 1, turns: 5 }, levelLog: [], activity: { brainBreaks: [], draws: [], stops: [] } };
  assert.equal(isBlank(d), true);
  seedMidLesson(d, '2026-12-01T15:30:00.000Z');
  assert.equal(isBlank(d), false);
  assert.equal(d.students.filter((s: any) => s.present).length, 7);
  assert.equal(d.students.find((s: any) => s.name === 'Elías').present, false);
  const sm = S.classSummary(d.students.map(rec));
  assert.equal(sm.screened, 5);                       // five finished, Luna halfway
  assert.equal(d.activity.stops.length, 4);
  assert.equal(d.students.filter((s: any) => s.obs?.pep).length, 4);   // part 5 (Learn with Pep) still being recorded
  assert.ok(d.students.every((s: any) => !s.obs || Object.keys(s.obs).every(k => ['intro', 'today', 'ready', 'move', 'pep'].includes(k))));
});

test('the full sample lesson gives evidence for every skill standard that has a data source, with By part off', async () => {
  const { DEPR, DEPR_CODES, SOURCE_DEPR, deprStatus } = await import('../lib/standards.ts');
  const d = sampleLesson(), seen = new Set<string>();
  for (const s of d.students) Object.keys(deprStatus(s, { parts: false })).forEach(c => seen.add(c));
  const sourced = new Set(Object.entries(SOURCE_DEPR).filter(([k]) => !k.startsWith('obs:') && k !== 'item:8').flatMap(([, v]) => v).filter(c => DEPR[c].kind === 'Skill'));
  assert.deepEqual([...sourced].filter(c => !seen.has(c)), []);
  assert.ok(DEPR_CODES.length === 21 && sourced.size < DEPR_CODES.length);   // Español, writing, chant and more have no capture screen yet
  assert.ok(d.students.every((s: any) => s.present === false || s.b8?.items?.C3));   // every child here has a comprehension check
});

test('tomorrow (DEPR): whole class at half or more not yet, small group below, same when all met; each child up to 2 focus standards', async () => {
  const { buildTomorrow } = await import('../lib/tomorrow.ts');
  const d = sampleLesson(), sm = S.classSummary(d.students.map((s: any) => ({ ...s, student_no: s.no })));
  const P = buildTomorrow({ students: d.students, results: sm.students, summary: sm, content: CONTENT, brainBreaksUsed: [], date: '2026-12-01', byPart: false });
  assert.equal(P.rows.length, 21);   // the kindergarten skill standards (SEL and EF are observations)
  for (const l of P.lines) {
    assert.ok(l.because.length > 0);
    if (l.scope === 'group') assert.ok(l.children.length > 0);
  }
  const sound = P.lines.find(l => l.id === 'sound')!, row = P.rows.find(r => r.code === 'K.FS.2.1')!;
  const ev = row.met + row.sup + row.not;
  assert.equal(sound.scope, row.not === 0 ? 'same' : row.not * 2 >= ev ? 'class' : 'group');
  assert.ok(Object.values(P.kids).every(k => k.focus.length <= 2));
  assert.equal(P.date, '2026-12-02');
});

test('recheck never lowers the Big 5 evidence or the engine (Dec 12)', async () => {
  const { recordsToObs } = await import('../lib/engine/fromRecords.ts');
  const s: any = { id: 'a', name: 'Ana', a1: 5, a1_status: 'correct', r1: 2, r1_status: 'correct', a4: 1, a4_status: 'correct', r4: 0, r4_status: 'attempted' };
  const ev = todayEvidence(s);
  assert.equal(ev.ol3.status, 'obs'); assert.equal(ev.pa3.status, 'obs');   // the first screen's better evidence stands
  const obs = recordsToObs([s], { date: '2026-12-12', startSeq: 0, childKey: (x: any) => x.id });
  assert.equal(obs.filter((o: any) => o.measure === 'item:3').length, 1);   // the lower recheck is not counted
  const asked: any = { ...s, r1: 5, rq3: ['C', 'C', 'C', 'C', 'C'], rq6: [null] };
  const o2 = recordsToObs([asked], { date: '2026-12-12', startSeq: 0, childKey: (x: any) => x.id });
  assert.equal(o2.filter((o: any) => o.measure === 'item:3').length, 2);    // asked again and as good: counted
  assert.equal(o2.filter((o: any) => o.measure === 'item:6').length, 1);    // not asked again: not counted twice
});
