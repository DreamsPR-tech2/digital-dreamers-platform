/* Brain Break (Dec 11): the class's feelings from Today's check-in pick the first activity, and each activity has one
 * quick mark per child that gives evidence for a standard.
 *
 * First pick: the check-in faces are grouped into the three moods on the board's grid.
 *   Excited = excited + mad (energy to bring down)  → finger breathing
 *   Tired   = sad                                   → marching in place
 *   Calm    = calm + happy                          → Simon Says
 * The biggest group wins. A tie goes to Excited, then Tired, then Calm (settle energy first). No answers → Calm.
 * The board (public/board/js/board.js, bbFirst) uses the same rule: keep the two in step.
 *
 * Data: during each activity the teacher taps one mark per child (✓ ◐ ○ –) in the class panel. It is stored as
 * obs['bb-<activity>'] (and obs.ready, so the part shows as done) and gives evidence for one code (lib/standards.ts):
 *   Simon Says        → K.LS.4.1   does the right action for the English word ("touch your head"); a skill (Dec 11:
 *                                  was K.CR1.1.E, which STOP in Move together already covers)
 *   Finger breathing  → K.P.1      uses a calming strategy (self-management; an observation)
 *   Marching in place → K.LS.1.1b  follows "Lift one knee, then lift the other knee": doing steps in order (a two-step direction; a skill)
 * "How do you feel now?" after each activity is a class count (no names), kept with the round in the activity log. */

export type BbMood = 'calm' | 'excited' | 'tired';
export const MOOD_ACTIVITY: Record<BbMood, string> = { calm: 'simon', excited: 'fivefinger', tired: 'march' };

/** The first Brain Break from the opening check-in counts (happy, calm, sad, mad, excited). */
export function firstPick(feel: Record<string, number> | undefined | null): { mood: BbMood; activity: string; counts: Record<BbMood, number>; why: string } {
  const f = feel || {}, n = (k: string) => Math.max(0, +(f[k] || 0));
  const counts: Record<BbMood, number> = { excited: n('excited') + n('mad'), tired: n('sad'), calm: n('calm') + n('happy') };
  const order: BbMood[] = ['excited', 'tired', 'calm'];
  const total = counts.excited + counts.tired + counts.calm;
  const mood = total ? order.reduce((best, m) => (counts[m] > counts[best] ? m : best), order[0]) : 'calm';
  const why = total ? `${counts.excited} excited or mad · ${counts.tired} sad · ${counts.calm} calm or happy` : 'No check-in answers yet';
  return { mood, activity: MOOD_ACTIVITY[mood], counts, why };
}

/** The one mark per child during each activity: what the teacher looks for, and the obs key it is stored under. */
export const BB_OBS: Record<string, { key: string; question: string; label: string; code: string }> = {
  simon: { key: 'bb-simon', code: 'K.LS.4.1', question: 'Did they do the right action for the English word (“touch your head”)?', label: 'Does the action for the English word' },
  fivefinger: { key: 'bb-fivefinger', code: 'K.P.1', question: 'Did they follow the finger breathing to calm down?', label: 'Follows the finger breathing to calm down' },
  march: { key: 'bb-march', code: 'K.LS.1.1b', question: 'Did they follow both steps: lift one knee, then lift the other knee?', label: 'Follows both steps: lift one knee, then the other' },
};
