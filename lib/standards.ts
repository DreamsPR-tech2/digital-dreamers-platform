/* Puerto Rico Department of Education (PRDE) standards, by lesson part, for the Live view's standards band.
 *
 * EMPTY ON PURPOSE. No verified PRDE crosswalk is in this repository:
 *  - the Dec 1 lesson plan (v03) lists "verified PRDE English competency codes" as an open item (Kristen);
 *  - the Nov 6 handoffs say the earlier workbook crosswalk was never independently rechecked.
 * Do not fill this from memory or from another unit. When the verified codes arrive, add one entry per part
 * (keys: the board box ids intro, today, ready, move, wall, pep, read, comp; or 'screen' for the 1:1 initial screen):
 *
 *   wall: [{ code: '<official code>', text: '<official wording, shortened>', grade: 'PK', assessed: true }],
 *
 * `assessed: true` only when the platform records evidence for it in that part (a class-panel question, a screen item,
 * the executive function check or the comprehension check); otherwise it is shown as taught, not assessed.
 * The Live view then shows these first, and the Head Start ELOF goals become the second line. */
export interface PrdeStandard { code: string; text: string; grade?: string; assessed: boolean }

export const PRDE_BY_PART: Record<string, PrdeStandard[]> = {};
/** Where the codes came from (document and date), shown under the band once there are codes. */
export const PRDE_SOURCE = '';

export const prdeFor = (part: string | null | undefined): PrdeStandard[] => (part ? PRDE_BY_PART[part] || [] : []);
export const prdeReady = () => Object.values(PRDE_BY_PART).some(x => x.length > 0);
