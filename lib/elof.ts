/* Head Start Early Learning Outcomes Framework (ELOF), preschool goals that the We Help! lesson gives evidence for.
 * Goal statements are the ELOF's own wording (headstart.gov, School Readiness → ELOF, preschool).
 * Only goals checked against the official wording are listed. Regulation (Brain Break, executive function check) maps to the
 * ELOF Approaches to Learning self-regulation goals; that code is shown as the sub-domain until it is confirmed.
 */
export interface ElofGoal { code: string; domain: string; text: string }

export const ELOF: Record<string, ElofGoal> = {
  'P-ATL 2': { code: 'P-ATL 2', domain: 'Approaches to Learning', text: 'Child follows classroom rules and routines with increasing independence.' },
  'P-LC 1': { code: 'P-LC 1', domain: 'Language and Communication', text: 'Child attends to communication and language from others.' },
  'P-LC 2': { code: 'P-LC 2', domain: 'Language and Communication', text: 'Child understands and responds to increasingly complex communication and language from others.' },
  'P-LC 5': { code: 'P-LC 5', domain: 'Language and Communication', text: 'Child expresses self in increasingly long, detailed, and sophisticated ways.' },
  'P-LC 6': { code: 'P-LC 6', domain: 'Language and Communication', text: 'Child understands and uses a wide variety of words for a variety of purposes.' },
  'P-LIT 1': { code: 'P-LIT 1', domain: 'Literacy', text: 'Child demonstrates awareness that spoken language is composed of smaller segments of sound.' },
  'P-LIT 2': { code: 'P-LIT 2', domain: 'Literacy', text: 'Child demonstrates an understanding of how print is used (functions of print) and the rules that govern how print works (conventions of print).' },
  'P-LIT 3': { code: 'P-LIT 3', domain: 'Literacy', text: 'Child identifies letters of the alphabet and produces correct sounds associated with letters.' },
  'P-LIT 4': { code: 'P-LIT 4', domain: 'Literacy', text: 'Child demonstrates an understanding of narrative structure through storytelling/re-telling.' },
  'P-LIT 5': { code: 'P-LIT 5', domain: 'Literacy', text: 'Child asks and answers questions and makes comments about print materials.' },
  'P-LIT 6': { code: 'P-LIT 6', domain: 'Literacy', text: 'Child writes for a variety of purposes using increasingly sophisticated marks.' },
};
/** Regulation: Brain Break and the executive function check. Outside the Big 5, inside the ELOF. */
export const REGULATION = { code: 'ATL · Self-regulation', domain: 'Approaches to Learning', text: 'Emotional, behavioral and cognitive self-regulation: getting the body ready, stopping and starting on a signal.' };

/** Big 5 checklist indicator → the ELOF goal(s) it gives evidence for. */
export const IND_ELOF: Record<string, string[]> = {
  bk1: ['P-LC 1'], bk2: ['P-LC 6'], bk3: ['P-LIT 5'], bk4: ['P-ATL 2'],
  ol1: ['P-LC 2'], ol2: ['P-LC 5'], ol3: ['P-LC 6'], ol4: ['P-LIT 5'],
  pa1: ['P-LIT 1'], pa2: ['P-LIT 1'], pa3: ['P-LIT 1'], pa4: ['P-LIT 1'],
  ak1: ['P-LIT 3'], ak2: ['P-LIT 3'], ak3: ['P-LIT 3'], ak4: ['P-LIT 6'],
  cp1: ['P-LIT 2'], cp2: ['P-LIT 2'], cp3: ['P-LIT 5'], cp4: ['P-LIT 4'],
};
export const elofOf = (ind: string | null | undefined) => (ind ? IND_ELOF[ind] || [] : []);
/** All ELOF codes for a set of indicators, in ELOF order, no repeats. */
export function elofCodes(inds: string[]) {
  const order = Object.keys(ELOF), set = new Set(inds.flatMap(elofOf));
  return order.filter(c => set.has(c));
}
