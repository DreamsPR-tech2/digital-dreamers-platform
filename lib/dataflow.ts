/* How data informs the lesson (Dec 11): for each of the nine parts, what is collected and how data is used, live.
 * The observer's Live view shows it so a visitor can see, part by part, that the data changes what happens in class.
 *
 * Nothing here is a second copy of a rule. Every figure and decision comes from the code that runs the lesson:
 *  - standards: lib/standards.ts (SOURCE_DEPR, OBS_PART, SCREEN_DEPR, COMP_DEPR) and lib/brainbreak.ts (BB_OBS);
 *  - the first Brain Break: lib/brainbreak.ts firstPick (the board's bbFirst uses the same rule);
 *  - who to call: lib/callplan.ts callPlan, the same list the teacher sees on the Lesson page;
 *  - the reader level: the initial screen's class level (summary().class_level), which the teacher confirms or overrides.
 * Pure (no window), so tests check that what the Live view says matches what the lesson does.
 */
import { BB_OBS, firstPick } from './brainbreak.ts';
import { callPlan, type CallPlan, type CallResult, type CallStudent } from './callplan.ts';
import { COMP_DEPR, OBS_PART, SCREEN_DEPR, deprOf } from './standards.ts';

/** The parts during which the 1:1 initial screen runs alongside the lesson (the Live view's precheck block). */
export const SCREEN_PARTS = ['intro', 'today', 'ready', 'move'];

export type UseKind = 'decides' | 'calls' | 'collects';
export const USE_LABEL: Record<UseKind, string> = { decides: 'Data decides', calls: 'Data picks who is called', collects: 'Collects data' };
/** One stream of data in a part: how it is collected and the standards it gives evidence for. */
export interface Stream { how: string; codes: string[]; concurrent?: boolean }
export interface FlowStep { part: string; use: UseKind; short: string; rule: string; streams: Stream[] }

const uniq = (xs: string[]) => [...new Set(xs)];
const screen: Stream = { how: 'Initial screen, 1:1 with an assistant, alongside the lesson', codes: SCREEN_DEPR, concurrent: true };

/** The nine parts in lesson order. `short` fits under the part on the strip; `rule` is the full sentence. */
export const FLOW: FlowStep[] = [
  { part: 'intro', use: 'decides', short: 'Check-in picks the Brain Break',
    rule: 'The class taps how they feel: those counts pick the first Brain Break in part 3. Each child who names or shows a feeling is marked (K.F.5).',
    streams: [{ how: 'Feelings check-in: each child who names or shows a feeling (the class counts pick the Brain Break)', codes: deprOf('obs:feel') }, screen] },
  { part: 'today', use: 'collects', short: 'Initial screen continues',
    rule: 'The initial screen keeps running. Its results decide who is called on from part 4 on and the reader level in part 7.',
    streams: [screen] },
  { part: 'ready', use: 'decides', short: 'Looks random, isn’t',
    rule: 'The board seems to pick an activity at random. It lands on the mood most children chose at the check-in.',
    streams: [{ how: 'One mark per child during the activity', codes: uniq(Object.values(BB_OBS).map(b => b.code)) }, screen] },
  { part: 'move', use: 'calls', short: 'Item 5 + STOP pick turns',
    rule: 'Children who missed the two-step direction on the screen get the first turns, with a model. Children who kept going on a STOP stand near the adult.',
    streams: [{ how: 'Class panel: goes to the place and does its action', codes: deprOf('obs:move') },
      { how: 'STOP grid: stops on the signal', codes: uniq([...deprOf('stop'), ...(OBS_PART.move || [])]) }, screen] },
  { part: 'pep', use: 'calls', short: 'Missed words go first',
    rule: 'Children who missed the word on the screen (or the first sound /h/) say it first, while its picture is up.',
    streams: [{ how: 'Class panel: Power Words', codes: deprOf('obs:pep-words') }, { how: 'Class panel: letter sounds', codes: deprOf('obs:pep-letters') }] },
  { part: 'sent', use: 'calls', short: 'Frame level by screen score',
    rule: 'The easier frames go to the lowest scorers who missed the frame’s word; the hardest frame to the highest scorers.',
    streams: [{ how: 'Class panel: a sentence with the frame', codes: uniq([...deprOf('obs:sent'), ...(OBS_PART.sent || [])]) }] },
  { part: 'read', use: 'decides', short: 'Reader level from the screen',
    rule: 'The initial screen recommends the reader level for the whole class. The teacher confirms it, or changes it with a reason that is logged.',
    streams: [{ how: 'Class panel: who or what in the story', codes: uniq([...deprOf('obs:read'), ...(OBS_PART.read || [])]) }] },
  { part: 'comp', use: 'calls', short: 'Hardest questions to top scorers',
    rule: 'Questions go from easiest to hardest. The highest scorers on the screen get the hardest ones.',
    streams: [{ how: 'Class panel: puts the story pictures in order', codes: deprOf('obs:comp') }, { how: 'Comprehension check, each child', codes: COMP_DEPR }] },
  { part: 'close', use: 'calls', short: 'Fewest records go first',
    rule: 'Children with the least data today get the easy exit ticket question first. The lower-scoring half of those screened are rechecked.',
    streams: [{ how: 'Exit ticket: the day’s main standard', codes: [] }, { how: 'Recheck: the same screen, the lower-scoring half', codes: SCREEN_DEPR }] },
];
export const flowStep = (part: string | null | undefined) => FLOW.find(f => f.part === part) || null;

/** What the data is doing right now in this part: a headline, the numbers behind it, and who to call (if any). */
export interface FlowNow { headline: string; because: string; call: CallPlan | null; followed?: boolean | null }
export interface FlowBoard {
  feel?: { start?: Record<string, number> }; bb?: string | null; bbf?: { auto?: boolean; phase?: string } | null; level?: number | null;
  word?: number; letter?: number; pepPart?: string; sent?: { level?: number; pick?: string | null }; letters?: { L: string }[]; compAsks?: Record<string, string>;
}
export interface FlowInput {
  board: FlowBoard; students: CallStudent[]; results: CallResult[];
  classLevel: 1 | 2 | 3 | null; levelCounts: Record<number, number>; screened: number;
  activityName?: (id: string) => string;               // 'simon' → 'Simon Says' (from the board content)
  levelLog?: { level: number; recommended: number | null; source: string; reason: string }[];
}

export function flowNow(part: string | null, i: FlowInput): FlowNow | null {
  if (!part) return null;
  const b = i.board, name = (id: string) => i.activityName?.(id) || id;
  const call = callPlan(part, i.students, i.results, { word: b.word, letter: b.letter, pepPart: b.pepPart, sentLevel: b.sent?.level, sentPick: b.sent?.pick, letters: b.letters, compAsks: b.compAsks });
  const pick = firstPick(b.feel?.start);
  const tally = `${pick.counts.excited} excited or mad · ${pick.counts.tired} sad · ${pick.counts.calm} calm or happy`;
  const levels = `${i.screened} screened · L1 ${i.levelCounts[1] || 0} · L2 ${i.levelCounts[2] || 0} · L3 ${i.levelCounts[3] || 0}`;

  if (part === 'intro') {
    const n = pick.counts.excited + pick.counts.tired + pick.counts.calm;
    return { call: null, headline: n ? `So far the check-in points to ${name(pick.activity)}` : 'Waiting for the feelings check-in',
      because: n ? `${tally} → the biggest group picks the Brain Break` : 'Each tap on a face is counted; the biggest mood picks part 3' };
  }
  if (part === 'today') return { call: null, headline: `${i.screened} children have finished the initial screen`,
    because: i.classLevel ? `Class level so far: Level ${i.classLevel} (${levels})` : 'Their results set who is called on and the reader level' };
  if (part === 'ready') {
    const n = pick.counts.excited + pick.counts.tired + pick.counts.calm, now = b.bb || null, obs = now ? BB_OBS[now] : null;
    if (!now) return { call: null, followed: null, headline: n ? `The board will land on ${name(pick.activity)}` : 'No check-in answers: the board will land on Simon Says',
      because: n ? `${tally} at the check-in` : 'With no answers the calm activity is the default' };
    const followed = now === pick.activity;
    return { call: null, followed,
      headline: followed ? `${name(now)}, picked by the check-in` : `${name(now)}, chosen by the teacher`,
      because: (followed ? `${tally} → ${pick.mood}` : `The check-in pointed to ${name(pick.activity)} (${tally})`) + (obs ? ` · marking: ${obs.label.toLowerCase()} (${obs.code})` : '') };
  }
  if (part === 'read') {
    const rec = i.classLevel, cur = b.level || null, last = i.levelLog?.length ? i.levelLog[i.levelLog.length - 1] : null;
    const followed = rec && cur ? cur === rec : null;
    const headline = !rec ? 'No initial screens yet: the teacher picks the level' : !cur ? `The screen recommends Level ${rec}` : followed ? `Level ${cur}, as the initial screen recommends` : `Level ${cur}, the teacher’s choice (screen says Level ${rec})`;
    const why = followed === false && last?.reason ? ` · reason logged: “${last.reason}”` : '';
    return { call, followed, headline, because: (rec ? `Class level from ${levels}` : 'Waiting for screen results') + why };
  }
  if (!call) return null;
  const first = call.groups.find(g => g.kids.length);
  return { call, headline: (first || call.groups[0])?.title || flowStep(part)?.short || '', because: call.rule };
}
