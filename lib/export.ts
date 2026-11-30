/* Lesson data export (Assess → Export): everything recorded during the lesson, by student number only (no names),
 * like the Dec 1 Assessment Center's export. One row per thing recorded:
 *   student_no · phase · task · score · mode · support · notes · recorded_at
 * Phases: attendance, initial (items 3–7 and the bonus), recheck, lesson part (✓ ◐ ○), executive function (each STOP),
 * comprehension (five items, reader level, sequence), checklist (the teacher's own Big 5 marks).
 * Pure functions: no window, so they run in tests. */
export interface ExportStudent {
  no: number; present?: boolean; obs?: Record<string, string>; stop?: ('Y' | 'N' | null)[]; b5?: Record<string, string>;
  b8?: { level?: number | null; sequence?: string | null; items?: Record<string, { score?: string; mode?: string; support?: string; note?: string }> };
  bonus?: unknown; game_note?: unknown; finished_at?: string; re_finished_at?: string; [k: string]: unknown;
}
export interface ExportResult {
  items: { n: number; score: number | null; status: string | null; done: boolean }[];
  re_items: { n: number; score: number | null; status: string | null; done: boolean }[]; rescreened: boolean;
}
export type Row = [number, string, string, string, string, string, string, string];
export const DETAIL_HEAD = ['student_no', 'phase', 'task', 'score', 'mode', 'support', 'notes', 'recorded_at'];

const ITEM = { 3: 'Item 3 · receptive vocabulary', 4: 'Item 4 · expressive vocabulary', 5: 'Item 5 · two-step direction', 6: 'Item 6 · initial sound /h/', 7: 'Item 7 · anchor sentence “We help.”' } as Record<number, string>;
const MARK: Record<string, string> = { ok: 'independent', sup: 'with support', no: 'not yet' };
const STATUS: Record<string, string> = { correct: '', attempted: '', no_response: 'no response', not_administered: 'not administered' };
const SUP: Record<string, string> = { independent: 'Independent', prompt: 'Prompt', model: 'Model' };
const s = (v: unknown) => (v === null || v === undefined ? '' : String(v));

export function detailRows(students: ExportStudent[], results: ExportResult[], C: { boxes: { id: string; n: number; title: string }[]; compItems: { id: string; label: string }[] }): Row[] {
  const out: Row[] = [];
  students.forEach((st, k) => {
    const r = results[k], x = st as Record<string, unknown>, no = st.no;
    const row = (phase: string, task: string, score: unknown, mode: unknown = '', support: unknown = '', notes: unknown = '', at: unknown = '') => out.push([no, phase, task, s(score), s(mode), s(support), s(notes), s(at)]);
    if (st.present !== undefined) row('attendance', 'Who is here?', st.present ? 'here' : 'not here', '', '', '', s(x.present_at));
    const items = (list: ExportResult['items'], phase: string, pre: '' | 'r', at: unknown) => list.filter(i => i.done).forEach(i => {
      const key = (pre || 'a') + (i.n - 2);
      row(phase, ITEM[i.n] || `Item ${i.n}`, i.score ?? STATUS[i.status || ''] ?? '', x[key + '_mode'], SUP[s(x[key + '_support'])] || x[key + '_support'],
        i.n === 3 && Array.isArray(x[key + '_words']) ? `words: ${(x[key + '_words'] as string[]).join(' ')}` : STATUS[i.status || ''] || '', at);
    });
    items(r?.items || [], 'initial', '', st.finished_at);
    if (st.bonus) row('initial', 'Item 8 · bonus (not scored)', '', '', '', s(st.bonus), st.finished_at);
    if (r?.rescreened) items(r.re_items, 'recheck', 'r', st.re_finished_at);
    for (const b of C.boxes) if (st.obs?.[b.id]) row('lesson part', `${b.n} ${b.title}`, MARK[st.obs[b.id]] || st.obs[b.id]);
    (st.stop || []).forEach((v, i) => { if (v) row('executive function', `STOP ${i + 1}`, v === 'Y' ? 1 : 0, '', '', v === 'Y' ? 'stopped' : 'did not stop'); });
    if (st.game_note) row('executive function', 'Note', '', '', '', s(st.game_note));
    const b8 = st.b8;
    if (b8) {
      for (const it of C.compItems) { const m = b8.items?.[it.id]; if (m?.score) row('comprehension', it.label, m.score, m.mode, m.support, m.note); }
      if (b8.level) row('comprehension', 'Reader level', b8.level);
      if (b8.sequence) row('comprehension', 'Sequence', b8.sequence);
    }
    for (const [ind, v] of Object.entries(st.b5 || {})) if (v) row('checklist', `Big 5 ${ind}`, v);
  });
  return out;
}

export const toCsv = (rows: (string | number)[][]) =>
  rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n') + '\r\n';

/** Save a text file in the browser. */
export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
