/* Today's student records → engine observations (Dec 7, 2026), so the screens that capture data today keep feeding
 * the engine: the initial screen and recheck (items 3–8), the comprehension check, the reader level and the class-panel
 * marks by lesson part. Pure: takes the stored student records of one day.
 *
 * Rules (the template's Measures rules):
 *  - One record → one observation, on the source's primary standard (the first code in SOURCE_DEPR). One check is
 *    one piece of evidence, never two. The experts' Measures tab will name each measure's standard.
 *  - Not administered and not scored make no observation. A recorded "no response" becomes a No response
 *    observation (the engine leaves it out of the numbers unless Settings says otherwise).
 *  - Item 3 is k of 5 words, one session: 5 → Independent, 3–4 → With support, 0–2 → Miss (the platform's current
 *    reading; PROVISIONAL until the experts fill the Measures tab).
 *  - The reader level is placement only: the kindergarten list has no code for it, so it makes no observation.
 *  - Item 7 ("We help.") is K.LS.3.1. When it was modeled, the list also marks K.LS.5.1a Supported: the one
 *    exception to one record → one observation (kindergarten master list, p. 1; experts to confirm).
 *  - STOP marks (executive function) have no standard and make no observation.
 *  - The board's lesson-part ids changed on Dec 7 (wall + pep → pep). Old 'wall' marks are read as 'pep'. */
import { SOURCE_DEPR } from '../standards.ts';
import type { Obs, Outcome } from './engine.ts';

type Rec = { id?: string; no?: number; name?: string; obs?: Record<string, string>;
  b8?: { level?: number | null; items?: Record<string, { score?: string; support?: string }> }; [k: string]: unknown };
export interface FromRecordsOpts {
  date: string;                          // the session date (YYYY-MM-DD)
  startSeq: number;                      // first sequence number for this day (the log orders by seq)
  childKey: (s: Rec) => string;          // the child's id that lasts across days (see the Dec 7 migration)
  scoredBy?: string;
  closeStandard?: string;                // the day's main standard (Unit_Map): the Closing exit ticket is scored on it
}
const PART_OF: Record<string, string> = { item: 'Initial screen', comp: 'Comprehension', reader: 'Read together' };
const primary = (source: string) => (SOURCE_DEPR[source] || [])[0];
const given = (v: unknown) => v !== null && v !== undefined && v !== '';

export function recordsToObs(students: Rec[], o: FromRecordsOpts): Obs[] {
  const out: Obs[] = [];
  const push = (s: Rec, source: string, part: string, outcome: Outcome, level = 1, support: string | null = null, code?: string) => {
    const standard = code || (source === 'obs:close' && o.closeStandard ? o.closeStandard : primary(source)); if (!standard) return;
    out.push({ seq: o.startSeq + out.length, date: o.date, child: o.childKey(s), standard, level, part, measure: source,
      checkType: 'Standard', outcome, support, scoredBy: o.scoredBy ?? null, mode: 'Individual' });
  };
  // in lesson order: the screen (initial, then recheck), the class-panel marks by part, the comprehension check
  for (const pre of ['a', 'r']) for (const s of students) {
    const x = s as Record<string, unknown>;
    [3, 4, 5, 6, 7].forEach((n, i) => {
      const k = pre + (i + 1), v = x[k], status = x[k + '_status'];
      if (status === 'not_administered') return;
      if (pre === 'r') {   // Dec 12: the recheck keeps the first screen's points. Count it only where it was asked again and
        const rq = x['rq' + n];   // never below the first screen (older records stored only the recheck's fields)
        if (Array.isArray(rq) && !rq.some(Boolean)) return;
        const a = x['a' + (i + 1)];
        if (given(a) && x['a' + (i + 1) + '_status'] !== 'not_administered' && (!given(v) || +(v as number) < +(a as number))) return;
      }
      if (status === 'no_response') return push(s, 'item:' + n, PART_OF.item, 'No response');
      if (!given(v)) return;
      const num = +(v as number), sup = x[k + '_support'] === 'prompt' || x[k + '_support'] === 'model';
      const ok = n === 4 ? num >= 3 : num >= 1;   // item 4 is a word count since Dec 10: evidence at 3 or more of 5 words
      const outcome: Outcome = n === 3 ? (num >= 5 ? 'Independent' : num >= 3 ? 'With support' : 'Miss') : ok ? (sup ? 'With support' : 'Independent') : 'Miss';
      push(s, 'item:' + n, PART_OF.item, outcome, 1, sup ? String(x[k + '_support']) : null);
      if (n === 7 && outcome === 'With support') push(s, 'item:7', PART_OF.item, 'With support', 1, String(x[k + '_support']), 'K.LS.5.1a');
    });
    if (pre === 'a') { if (x.bonus === 'Completed') push(s, 'item:8', PART_OF.item, 'Independent'); else if (x.bonus === 'Attempted') push(s, 'item:8', PART_OF.item, 'With support'); }
  }
  for (const s of students) for (const [rawPart, v] of Object.entries(s.obs || {})) {
    const part = rawPart === 'wall' || rawPart === 'pep-letters' ? 'pep' : rawPart === 'feel' ? 'intro' : rawPart;   // Dec 12: marks inside a part belong to it
    const outcome: Outcome | null = v === 'ok' ? 'Independent' : v === 'sup' ? 'With support' : v === 'no' ? 'Miss' : v === 'nr' ? 'No response' : null;
    if (outcome) push(s, 'obs:' + (rawPart === 'wall' ? 'pep' : rawPart), part, outcome);   // the source keeps its own standard (pep-letters → K.FS.3.1a)
  }
  for (const s of students) {
    for (const [k, m] of Object.entries(s.b8?.items || {})) {
      if (m?.score !== '1' && m?.score !== '0') continue;
      const helped = !!m.support && m.support !== 'Independent' && m.support !== 'Not applicable';
      push(s, 'comp:' + k, PART_OF.comp, m.score === '0' ? 'Miss' : helped ? 'With support' : 'Independent', 1, helped ? m.support! : null);
    }
    if (s.b8?.level) push(s, 'reader', PART_OF.reader, 'Independent', s.b8.level);
  }
  return out;
}
