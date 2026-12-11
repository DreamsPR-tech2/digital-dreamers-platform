/* Tomorrow's plan for We Help! day 2, generated from what was recorded today.
 * Every line says why, in two layers:
 *  - `why`: one short reason for the teacher, with the number behind it;
 *  - `trail`: how the data got us here, for anyone who asks (what was recorded → what it means in the Big 5 and the
 *    Head Start ELOF → the decision rule).
 * `generic` is the same lesson planned without any data (one plan for every child), so the two can be compared.
 * The teacher can edit any line, save the plan, and apply its board presets (reader level, Brain Break, first word,
 * first letter) to the board. Pure function: no window, so it runs in tests.
 */
import { childByName, type Child } from './children.ts';
import { BIG5, DOMAIN, GROUP_LABEL, INDICATOR, domainOf, groupOf, readiness, todayDomainScore, todayEvidence, type DomainId, type Group, type LiveStudent } from './big5.ts';
import { REGULATION, elofOf } from './elof.ts';

/** Power Words a child did not show on initial screen item 3 (stored a1_words): all five on No response; none when
 * item 3 was not recorded or not administered. */
export const POWER_WORDS = ['help', 'do', 'see', 'go', 'stop'];
export function missedWords(s: { a1_status?: unknown; a1_words?: unknown }) {
  if (s.a1_status === 'no_response') return POWER_WORDS.slice();
  if (s.a1_status !== 'correct' && s.a1_status !== 'attempted') return [];
  const got = Array.isArray(s.a1_words) ? s.a1_words : [];
  return POWER_WORDS.filter(w => !got.includes(w));
}

/** Big 5 indicator → "Domain · indicator · ELOF code" for the data trail. */
export function alignText(ind: string) {
  const d = domainOf(ind), i = INDICATOR[ind], codes = elofOf(ind);
  return `Big 5 ${d.name}: “${i.text}”${codes.length ? ` · ELOF ${codes.join(', ')}` : ''}`;
}
const REG = `Outside the Big 5: ${REGULATION.domain} (${REGULATION.text.split(':')[0].toLowerCase()})`;

export type Kind = 'same' | 'chg' | 'new';
/** How the data got us here: what was recorded → what it means → the rule that turned it into this line. */
export interface Trail { saw: string; means: string; rule: string }
export interface PlanLine { text: string; kind: Kind; why?: string; trail?: Trail }
export interface KidLine { text: string; why: string }
export interface PlanInput {
  students: (LiveStudent & { id: string; name: string; present?: boolean; a1_status?: unknown; a1_words?: unknown; stop?: ('Y' | 'N' | null)[] })[];
  results: { complete: boolean; start_level: number | null; flags: string[]; flagged_items: number[]; rescreen_needed: boolean; rescreen_done: boolean }[];
  summary: { screened: number; class_level: number | null; level_counts: Record<number, number>; stop_percent: number | null; stop_yes: number; stop_no: number; flag_counts: Record<string, number> };
  brainBreaksUsed: string[];
  content: { boxes: { id: string; n: number; title: string }[]; words: { en: string; es: string }[]; letters: { L: string; word: string }[];
    brainBreaks: { id: string; en: string }[]; sequenceCount: Record<number, number> };
  date: string; // today, YYYY-MM-DD
}
export interface Plan {
  date: string; label: string;
  boxes: Record<string, PlanLine[]>;
  /** The same lesson planned without any data: one plan for the whole class. */
  generic: Record<string, string[]>;
  groups: Record<Group, string[]>;
  kid: Record<string, KidLine[]>;
  focus: { dom: DomainId; name: string; score: number } | null;
  family: string; familyWhy: string;
  board: { level: number | null; bb: string | null; word: number; letter: number };
  boardWhy: { level: string; bb: string; word: string; letter: string };
  basis: string;
  stats: { points: number; decisions: number; individual: number; here: number; total: number };
}

export function nextSchoolDay(iso: string) {
  const d = new Date(iso + 'T12:00:00'); do d.setDate(d.getDate() + 1); while (d.getDay() === 0 || d.getDay() === 6);
  return d.toISOString().slice(0, 10);
}
const fmtDay = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
const names = (xs: { name: string }[], max = 4) => xs.slice(0, max).map(x => x.name).join(', ') + (xs.length > max ? ` +${xs.length - max}` : '');
const notOk = (s: LiveStudent, box: string) => !!s.obs?.[box] && s.obs[box] !== 'ok';
const given = (v: unknown) => v !== null && v !== undefined && v !== '';
const of = (n: number, d: number) => `${n} of ${d}`;

/** Everything recorded on one child today: attendance, box observations, screen items, stop marks, checklist marks. */
export function dataPoints(s: PlanInput['students'][number]) {
  const x = s as unknown as Record<string, unknown>;
  let n = s.present !== undefined ? 1 : 0;
  n += Object.keys(s.obs || {}).length + Object.keys(s.b5 || {}).length + (s.stop || []).filter(Boolean).length;
  for (const k of ['a1', 'a2', 'a3', 'a4', 'a5', 'r1', 'r2', 'r3', 'r4', 'r5', 'bonus']) if (given(x[k])) n++;
  return n;
}

/** The one-size plan: what tomorrow looks like when nothing is recorded today. */
export function genericPlan(C: PlanInput['content']): Record<string, string[]> {
  const g: Record<string, string[]> = {
    intro: ['Who is here? · calendar'],
    today: ['Today we will, with the seven pictures'],
    ready: ['Any Brain Break, whole class'],
    move: ['Let’s Explore Puerto Rico: GO and STOP, the same for everyone'],
    pep: ['Learn with Pep: five Power Words in order (HELP, DO, SEE, GO, STOP), then H · D · S · G, whole class'],
    sent: ['Make Sentences: Level 2 frame “The ___ helps us.” for everyone'],
    read: ['Reader Level 2 for everyone (the default)'],
    comp: ['Story retell: put the 3 story cards in order (First · Next · Last), whole class'],
    close: ['Exit ticket, feelings check-out, angel moment'],
  };
  C.boxes.forEach(b => { if (!g[b.id]) g[b.id] = ['Same as today']; });
  return g;
}

export function generatePlan(inp: PlanInput): Plan {
  const { students, results, summary: sm, content: C } = inp;
  const here = students.filter(s => s.present !== false);
  const P: Plan = { date: nextSchoolDay(inp.date), label: '', boxes: {}, generic: genericPlan(C), groups: { beg: [], pro: [], adv: [] }, kid: {}, focus: null,
    family: '', familyWhy: '', board: { level: sm.class_level, bb: null, word: 0, letter: 0 },
    boardWhy: { level: '', bb: '', word: 'Starts on HELP, the first Power Word', letter: 'Starts on H, the first letter' }, basis: '',
    stats: { points: 0, decisions: 0, individual: 0, here: here.length, total: students.length } };
  P.label = fmtDay(P.date);
  C.boxes.forEach(b => (P.boxes[b.id] = []));
  students.forEach(s => (P.kid[s.id] = []));
  const add = (box: string, text: string, kind: Kind, why: string, trail?: Trail) => P.boxes[box].push({ text, kind, why, trail });
  const kid = (s: { id: string }, text: string, why: string) => P.kid[s.id].push({ text, why });
  const prof = (s: { name: string }): Child | null => childByName(s.name);
  const res = (s: { id: string }) => results[students.findIndex(x => x.id === s.id)];
  const flagged = (f: string) => students.filter(s => res(s)?.flags.includes(f));
  /** How many children here were recorded on a box, and how many of them did it on their own. */
  const boxCount = (box: string) => { const rec = here.filter(s => s.obs?.[box]); return { rec: rec.length, ok: rec.filter(s => s.obs![box] === 'ok').length }; };
  const keepWhy = (box: string, fallback: string) => { const c = boxCount(box);
    return c.rec ? `${of(c.ok, c.rec)} recorded did it on their own, so it stays` : fallback; };
  const keepTrail = (box: string, ind: string | null, part: string): Trail | undefined => { const c = boxCount(box);
    return c.rec ? { saw: `${part}: ${c.ok} ✓ on their own, ${c.rec - c.ok} ◐ or ○, out of ${c.rec} recorded on the class panel`, means: ind ? alignText(ind) : REG,
      rule: 'A part that works for the class stays as it is; only the children who needed support get a change.' } : undefined; };

  // groups (readiness) and the Big 5 focus
  students.forEach(s => { const g = groupOf(readiness(prof(s), s)); if (g) P.groups[g].push(s.id); });
  const evs = students.map(s => todayEvidence(s));
  const lows = BIG5.map(d => { const xs = evs.map(e => todayDomainScore(e, d.id)).filter((x): x is number => x !== null);
    return { d, a: xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null }; }).filter(x => x.a !== null).sort((a, b) => a.a! - b.a!);
  if (lows.length) P.focus = { dom: lows[0].d.id, name: lows[0].d.name, score: lows[0].a! };

  /* 1 · Today */
  add('intro', 'Who is here? · calendar with the full weekday', 'same', keepWhy('intro', 'The greeting and the date open every lesson'), keepTrail('intro', 'bk1', '“Who is here?”'));
  const away = students.filter(s => s.present === false);
  if (away.length) { add('intro', `Welcome back ${names(away)}: one-minute Power Words catch-up with a partner`, 'new', `${away.length} not here today`,
    { saw: `${names(away, 8)} marked not here at “Who is here?”`, means: 'No Power Words, no initial screen and no box marks for them yet, so the plan has nothing to adjust for them',
      rule: 'A child who missed a lesson gets a short catch-up first, and is screened before the new part.' });
    away.forEach(s => kid(s, 'Catch up on today: Power Words + initial screen', 'Not here today, so there’s no data on them yet')); }

  /* 2 · Plan */
  add('today', 'Today we will, with the seven pictures · point and say each part', 'same', keepWhy('today', 'The visual schedule is the daily routine'), keepTrail('today', 'bk4', 'Follows the plan'));
  const planK = students.filter(s => notOk(s, 'today'));
  if (planK.length) { add('today', `First · Next strip on the table for ${names(planK)}`, 'chg', `${planK.length} needed support to follow the plan`,
    { saw: `${names(planK, 8)} marked ◐ or ○ on “Did they follow the plan on the board?”`, means: alignText('bk4'),
      rule: 'A child who needed help following the whole-class schedule gets a personal First · Next strip.' });
    planK.forEach(s => kid(s, 'First · Next strip at their seat', `Box 2: ${s.obs!.today === 'sup' ? 'followed the plan with support' : 'did not follow the plan yet'}`)); }

  /* 3 · Brain Break */
  const readyK = students.filter(s => notOk(s, 'ready'));
  const lastBB = inp.brainBreaksUsed[inp.brainBreaksUsed.length - 1] || null;
  const bbName = (id: string | null) => C.brainBreaks.find(b => b.id === id)?.en || id || '';
  if (readyK.length >= 3 || (sm.stop_percent !== null && sm.stop_percent < 50)) {
    P.board.bb = 'fivefinger';
    const why = readyK.length >= 3 ? `${of(readyK.length, here.length)} needed support to get ready` : `Executive function ${sm.stop_percent}% Yes`;
    P.boardWhy.bb = `Finger breathing: ${why}`;
    add('ready', `Finger breathing first${readyK.length ? ` · adult beside ${names(readyK)}` : ''}`, 'chg', why,
      { saw: readyK.length >= 3 ? `${names(readyK, 8)} marked ◐ or ○ on getting their body ready` : `Executive function: ${sm.stop_yes} Yes, ${sm.stop_no} No`, means: REG,
        rule: 'When 3 or more children need help getting ready, or under half stop on the signal, tomorrow starts with the calmest Brain Break.' });
    readyK.forEach(s => kid(s, 'Calm Breathing with an adult beside', `Box 3: ${s.obs!.ready === 'sup' ? 'got ready with support' : 'not ready yet'}`));
  } else {
    P.board.bb = lastBB;
    P.boardWhy.bb = lastBB ? `${bbName(lastBB)}: used today and the class got ready` : 'No Brain Break recorded today, so the teacher picks';
    add('ready', lastBB ? `${bbName(lastBB)} again (it worked today)` : 'Pick the Brain Break for how the class is doing', 'same',
      lastBB ? keepWhy('ready', 'Fewer than 3 needed support to get ready') : 'No Brain Break was logged today', keepTrail('ready', null, 'Gets ready'));
  }

  /* 4 · Move together */
  const helperK = students.filter(s => notOk(s, 'move'));
  const stopTrail = (rule: string): Trail => ({ saw: `Executive function: ${sm.stop_yes} Yes, ${sm.stop_no} No across the STOPs called (${sm.stop_percent}% stopped)`, means: REG, rule });
  if (sm.stop_percent !== null && sm.stop_percent < 50) {
    add('move', 'Play the stop-and-go part again before adding a new skill', 'chg', `Executive function: ${sm.stop_yes} Yes of ${sm.stop_yes + sm.stop_no} (${sm.stop_percent}%)`,
      stopTrail('Under 50% stopping means the class isn’t ready for a new step: repeat stop-and-go first.'));
  } else if (sm.stop_percent !== null) {
    add('move', 'Keep the routine: GO and STOP at all four places', 'same', `Executive function ${sm.stop_percent}% Yes`, stopTrail('50% or more stopping on the signal: the routine stays.'));
  } else add('move', 'Let’s Explore Puerto Rico: GO and STOP at all four places', 'same', 'No executive function check recorded today, so the game stays as planned');
  const stopNo = students.filter(s => (s.stop || []).filter(v => v === 'N').length > (s.stop || []).filter(v => v === 'Y').length);
  if (stopNo.length) { add('move', `Model STOP with ${names(stopNo)} next to the leader`, 'chg', `${stopNo.length} had more No than Yes`,
    { saw: `${names(stopNo, 8)}: more STOPs missed than made on the executive function check`, means: REG, rule: 'A child who misses more STOPs than they make stands next to the adult who models STOP.' });
    stopNo.forEach(s => { const st = (s.stop || []).filter(Boolean); kid(s, 'Stands next to the leader for STOP', `Executive function: stopped ${st.filter(v => v === 'Y').length} of ${st.length}`); }); }
  if (helperK.length) add('move', `Show each place’s action first, then GO · partner for ${names(helperK)}`, 'chg', `${helperK.length} needed support to go and do the action`,
    { saw: `${names(helperK, 8)} marked ◐ or ○ on “Did they go to the place and do its action?”`, means: alignText('ol1'), rule: 'A child who needed support with the two steps (go, then do) gets the action modelled first and a partner to copy.' });
  helperK.forEach(s => kid(s, 'Partner to copy at the game; action modelled first', 'Box 4: needed support to go and do the action'));

  /* 5 · Learn with Pep, part 1: the Power Words */
  const miss: Record<string, number> = {};
  students.forEach(s => missedWords(s).forEach(w => (miss[w] = (miss[w] || 0) + 1)));
  const missed = Object.entries(miss).sort((a, b) => b[1] - a[1]);
  const pre = flagged('preteach_words');
  if (pre.length && missed.length) {
    const wi = C.words.findIndex(w => w.en === missed[0][0]); if (wi >= 0) P.board.word = wi;
    P.boardWhy.word = `Starts on ${missed[0][0].toUpperCase()}: missed by ${missed[0][1]} on initial screen item 3`;
    const trail: Trail = { saw: `Initial screen item 3 (show the Power Word card): missed ${missed.map(([w, n]) => `${w.toUpperCase()} by ${n}`).join(', ')}`,
      means: alignText('ol3'), rule: 'Words a child missed are pre-taught before the reader uses them; Learn with Pep starts on the word most children missed.' };
    add('pep', `Pre-teach before the reader: ${missed.map(([w, n]) => `${w.toUpperCase()} (${n})`).join(' · ')}`, 'chg', `${of(pre.length, sm.screened)} screened had a Power Word to pre-teach`, trail);
    add('pep', `Start the Power Words on ${missed[0][0].toUpperCase()}, then the rest as a quick review`, 'new', `${missed[0][0]} missed by ${missed[0][1]}`, trail);
    pre.forEach(s => { const m = missedWords(s); if (m.length) kid(s, 'Pre-teach ' + m.join(', '), `Item 3: showed ${5 - m.length} of 5 Power Words`); });
  } else add('pep', 'Five Power Words, one card at a time · say it, show it', 'same',
    sm.screened ? `No Power Word to pre-teach for the ${sm.screened} screened` : keepWhy('pep', 'No initial screen yet, so the Power Words stay as planned'), keepTrail('pep', 'ol3', 'Power Words'));

  /* 5 · Learn with Pep, part 2: the letters */
  const snd = flagged('sound_game'), letK = students.filter(s => notOk(s, 'pep'));
  if (snd.length) { P.board.letter = Math.max(0, C.letters.findIndex(l => l.L === 'H'));
    P.boardWhy.letter = `Starts on H: ${snd.length} did not make the /h/ sound`;
    add('pep', 'Quick /h/ sound game first: HELP or SEE? (2 minutes)', 'chg', `${of(snd.length, sm.screened)} did not produce the target sound`,
      { saw: `Initial screen item 6 (target sound /h/): ${names(snd, 8)} did not produce it`, means: alignText('pa3'),
        rule: 'If any child misses the target sound, tomorrow opens the letters with a 2-minute sound game on it.' });
    snd.forEach(s => kid(s, '/h/ sound game', 'Item 6: did not make the /h/ sound yet')); }
  else add('pep', 'H · D · S · G with the word for each', 'same', sm.screened ? `Everyone screened made the /h/ sound` : keepWhy('pep', 'The letters follow the Power Words'), keepTrail('pep', 'ak3', 'Letters'));
  if (letK.length) { add('pep', `Tactile letter cards for ${names(letK)}`, 'chg', `${letK.length} needed support on letters`,
    { saw: `${names(letK, 8)} marked ◐ or ○ on “Did they link each letter to its sound?”`, means: alignText('ak3'), rule: 'A child who needed support on letters gets cards they can trace and hold.' });
    letK.forEach(s => kid(s, 'Tactile letter cards', 'Box 5: needed support with the Power Words or linking letters to sounds')); }

  /* 7 · Read together */
  const L = sm.class_level;
  P.boardWhy.level = L ? `Level ${L}: the class level on today’s initial screen` : 'Set from tomorrow’s initial screen';
  if (L) add('read', `Reader Level ${L} for the whole class`, 'same', `Initial screen class level ${L} (L1 ${sm.level_counts[1]} · L2 ${sm.level_counts[2]} · L3 ${sm.level_counts[3]})`,
    { saw: `Initial screen (9 points): ${sm.screened} screened · Level 1: ${sm.level_counts[1]} · Level 2: ${sm.level_counts[2]} · Level 3: ${sm.level_counts[3]}`,
      means: 'The reader level matches what most of the class can read with the group', rule: 'The whole-class reader is the class level from the initial screen; children above or below get their own line.' });
  else add('read', 'Reader level from tomorrow’s initial screen', 'same', 'No initial screen yet');
  const model = flagged('needs_model');
  if (model.length) { add('read', `Partner echo, then fade support: ${names(model)}`, 'chg', `${model.length} understand but need a model`,
    { saw: `Initial screen: ${names(model, 8)} scored only with a prompt or a model`, means: alignText('ol2'), rule: 'A child who understands but needs a model reads with a partner first, then on their own.' });
    model.forEach(s => kid(s, 'Partner echo, then fade', 'Initial screen: got it with a model')); }
  const l1 = students.filter(s => res(s)?.start_level === 1), l3 = students.filter(s => res(s)?.start_level === 3);
  if (L && l1.length && L > 1) { add('read', `Re-read the Level 1 pages with an adult: ${names(l1)}`, 'new', `${l1.length} at Level 1`,
    { saw: `Initial screen: ${names(l1, 8)} at Level 1, the class at Level ${L}`, means: 'The class reader is a step above them', rule: 'Children below the class level re-read their own level with an adult.' });
    l1.forEach(s => kid(s, 'Level 1 pages with an adult', `Initial screen: Level 1 (class Level ${L})`)); }
  if (L && l3.length && L < 3) { add('read', `${names(l3)} read the Level 3 story aloud to the group`, 'new', `${l3.length} at Level 3 · they lead`,
    { saw: `Initial screen: ${names(l3, 8)} at Level 3, the class at Level ${L}`, means: 'They’re ready for more than the class reader', rule: 'Children above the class level read the harder story and lead.' });
    l3.forEach(s => kid(s, 'Reads the Level 3 story to the group', `Initial screen: Level 3 (class Level ${L})`)); }

  /* 8 · Comprehension */
  add('comp', `Story retell with the 3 cards, then the Level ${L || 2} follow-up (${L === 1 ? 'who found the phone' : L === 3 ? 'explain how a detail shows who found it' : 'who and where'})`, 'same',
    L ? `Every level orders the same 3 cards; the follow-up is the Level ${L} page of the class packet` : keepWhy('comp', 'The follow-up follows the reader level'), keepTrail('comp', 'cp4', 'Puts pictures in order'));
  const ordK = students.filter(s => notOk(s, 'comp'));
  if (ordK.length) { add('comp', `Call first: ${names(ordK)} · First · Next cards on the table`, 'chg', `${ordK.length} needed support to order the pictures`,
    { saw: `${names(ordK, 8)} marked ◐ or ○ on “Did they put the story pictures in order?”`, means: alignText('cp4'), rule: 'Children who needed support go first, while the pictures are fresh, with First · Next cards.' });
    ordK.forEach(s => kid(s, 'Called first for sequencing, First · Next cards', 'Box 8: needed support ordering the pictures')); }
  const reOpen = students.filter(s => res(s)?.rescreen_needed && !res(s)?.rescreen_done);
  if (reOpen.length) { add('comp', `Recheck still open: ${names(reOpen)} · finish at centers`, 'new', `${reOpen.length} of the bottom three not rechecked yet`,
    { saw: `${names(reOpen, 8)} in the bottom three on the initial screen, recheck not finished`, means: 'The same screen given again shows whether today’s result holds before we decide what they need', rule: 'Open rechecks are finished the next day, at centers.' });
    reOpen.forEach(s => kid(s, 'Recheck: the same screen again (items 3–7)', 'In the bottom three today, recheck not finished yet')); }

  // Big 5 focus: the lowest domain in today's evidence gets a 5-minute small group in the box that teaches it
  if (P.focus) {
    const where: Record<DomainId, string> = { bk: 'move', ol: 'pep', pa: 'pep', ak: 'pep', cp: 'comp' };
    const act: Record<DomainId, string> = { bk: 'name a helper for each place card', ol: 'two-word phrase with each card (“we help”, “we go”)',
      pa: 'clap help · see · stop and find the /h/ word', ak: 'trace H, D, S, G and match each to its picture', cp: 'order three pictures and tell First · Next · Last' };
    const low = students.filter((s, i) => { const t = todayDomainScore(evs[i], P.focus!.dom); return t !== null && t < 50; });
    if (low.length) { const D = DOMAIN[P.focus.dom];
      add(where[P.focus.dom], `Big 5 focus · ${P.focus.name}: 5-min small group, ${act[P.focus.dom]} · ${names(low)}`, 'new', `Lowest domain today: ${P.focus.score}/100`,
        { saw: `Class average today: ${lows.map(x => `${x.d.name} ${x.a}`).join(' · ')}. ${names(low, 8)} under 50 in ${D.name}`,
          means: `Big 5 ${D.name} · ELOF ${D.elof}`, rule: 'The lowest Big 5 domain gets a 5-minute small group, for the children under 50 in it, in the part of the lesson that teaches it.' });
      low.forEach(s => kid(s, `Big 5 · ${P.focus!.name} small group`, `${P.focus!.name}: under 50 today`)); }
  }
  // per child: the support from their profile goes first
  students.forEach(s => { const c = prof(s); if (c) P.kid[s.id].unshift({ text: c.supports[0], why: 'From their profile: the support that works for them' }); });
  // family note: the most-missed Power Word
  const top = missed[0]?.[0], w = C.words.find(x => x.en === top);
  P.family = w ? `At home: find “${w.en} / ${w.es}” in a picture book and act it out together.` : 'At home: name the helpers you see on the way home: teacher, cashier, firefighter, park ranger.';
  P.familyWhy = w ? `${w.en.toUpperCase()} was the Power Word missed most (${missed[0][1]} children)` : 'No Power Word was missed, so the note practises the unit’s theme';
  P.basis = `${sm.screened} screened · ${here.length} here · executive function check ${sm.stop_percent === null ? '–' : sm.stop_percent + '%'}`;
  P.stats.points = students.reduce((a, s) => a + dataPoints(s), 0);
  P.stats.decisions = Object.values(P.boxes).flat().filter(l => l.kind !== 'same').length;
  P.stats.individual = students.filter(s => P.kid[s.id].some(l => !l.why.startsWith('From their profile'))).length;
  return P;
}
export { GROUP_LABEL };
