/* Live feed for the observer view: turns each change in the shared data or on the board into one plain-English event,
 * with who recorded it (which iPad) and the DEPR standards it gives evidence for (lib/standards.ts).
 * Pure functions: no window, so they run in tests.
 */
import { BOX_OBS, COMP_B5, compLabel, DOMAIN, INDICATOR, QC_B5, QC_ITEM, domainOf, todayEvidence, type DomainId, type LiveStudent } from './big5.ts';
import { REGULATION, elofOf } from './elof.ts';
import { deprLabel, deprOf } from './standards.ts';
import { BB_OBS } from './brainbreak.ts';

export type Device = 'lead' | 'assess' | 'board';
/** part · how · codes (Dec 12): the same event in parts, for the observer's Latest record (Student · Lesson part ·
 * Collection · Standard). Older stored events lack them and show `what` and `align` instead. */
export interface FeedEvent { id: string; at: string; device: Device; who: string; child?: string; what: string; align: string; dom: DomainId | 'reg' | null;
  part?: string; how?: string; codes?: string[] }
export interface FeedStudent extends LiveStudent { id: string; name: string; present?: boolean; stop?: ('Y' | 'N' | null)[]; recorded_by?: string; level_override?: number | null; [k: string]: unknown }
export interface FeedBoard { cur?: number; word?: number; letter?: number; level?: number | null; signal?: string | null; bb?: string | null; place?: number | null; page?: number; here?: number; total?: number }
export interface FeedContent { boxes: { id: string; n: number; title: string }[]; words: { en: string; es: string }[]; letters: { L: string; word: string }[];
  brainBreaks: { id: string; en: string }[]; places?: { en: string }[] }

/** "Big 5 domain · ELOF code" for one indicator. */
export function alignShort(ind: string | null | undefined) {
  if (!ind || !INDICATOR[ind]) return `${REGULATION.domain} · ${REGULATION.code}`;
  const codes = elofOf(ind); return `${domainOf(ind).name}${codes.length ? ' · ELOF ' + codes.join(', ') : ''}`;
}
const domOf = (ind: string | null | undefined): DomainId | 'reg' => (ind && INDICATOR[ind] ? domainOf(ind).id : 'reg');
const ITEM_WHAT: Record<number, string> = { 3: 'Power Words shown', 4: 'says Power Words', 5: 'two-step direction', 6: 'the /h/ sound', 7: 'anchor sentence “We help.”', 8: 'bonus' };
const OBS_WORD: Record<string, string> = { ok: '✓ on their own', sup: '◐ with support', no: '○ missed', nr: '– no response' };
const given = (v: unknown) => v !== null && v !== undefined && v !== '';
let seq = 0;
const ev = (e: Omit<FeedEvent, 'id'>): FeedEvent => ({ id: `${Date.parse(e.at) || 0}-${++seq}`, ...e });

/** "5 Learn with Pep" for a part id. */
const partName = (C: FeedContent, id: string) => { const b = C.boxes.find(q => q.id === id); return b ? `${b.n} ${b.title}` : id; };

/** Events from one change in the shared data. `deviceOf(name)` says which iPad a team member uses. */
export function dataEvents(prev: FeedStudent[], next: FeedStudent[], C: FeedContent, at: string, deviceOf: (who: string) => Device): FeedEvent[] {
  const out: FeedEvent[] = [], P = Object.fromEntries(prev.map(s => [s.id, s]));
  for (const s of next) {
    const o = P[s.id]; if (!o) continue;
    const who = String(s.recorded_by || 'Team'), device = deviceOf(who), x = s as Record<string, unknown>, y = o as Record<string, unknown>;
    const push = (what: string, align: string, dom: FeedEvent['dom'], part?: string, how?: string, codes?: string[]) =>
      out.push(ev({ at, device, who, child: s.name, what, align, dom, part, how, codes }));
    if (s.present !== o.present && s.present !== undefined)
      push(s.present ? 'marked here at “Who is here?”' : 'marked not here', 'Attendance (no DEPR literacy standard)', s.present ? 'bk' : null,
        partName(C, 'intro'), s.present ? 'Attendance · here at “Who is here?”' : 'Attendance · not here', []);
    const ob = s.obs || {}, oo = o.obs || {};
    const bbChanged = Object.keys({ ...ob, ...oo }).some(k => k.startsWith('bb-') && ob[k] !== oo[k]);
    for (const box of Object.keys({ ...ob, ...oo })) {
      if (ob[box] === oo[box]) continue;
      if (box === 'ready' && bbChanged) continue;   // the Brain Break activity's own mark says it (with its standard)
      const bb = box.startsWith('bb-') ? Object.values(BB_OBS).find(q => q.key === box) : null;
      const m = BOX_OBS[box], partId = bb ? 'ready' : m?.part || box, b = C.boxes.find(q => q.id === partId);
      const label = bb ? bb.label : m?.label ?? '', pn = `${b?.n ?? ''} ${b?.title ?? partId}`.trim(), codes = deprOf('obs:' + box);
      if (!ob[box]) { push(`${pn}: mark cleared`, deprLabel('obs:' + box), domOf(m?.b5), pn, `Class panel · ${label}: mark cleared`, codes); continue; }
      push(`${pn} · ${label}: ${OBS_WORD[ob[box]] ?? ob[box]}`, deprLabel('obs:' + box), domOf(m?.b5), pn, `Class panel · ${label}: ${OBS_WORD[ob[box]] ?? ob[box]}`, codes);
    }
    for (const k of Object.keys(QC_B5)) for (const f of k === 'bonus' ? ['bonus'] : [k, 'r' + k.slice(1)]) {
      const a = x[f], b = y[f], st = x[f + '_status'], sb = y[f + '_status'];
      if (a === b && st === sb) continue;
      const n = QC_ITEM[k], max = k === 'a1' || k === 'a2' ? 5 : 1, second = f.startsWith('r');   // items 3 and 4 are 0–5 (item 4 since Dec 10)
      let res = given(a) ? (k === 'bonus' ? String(a) : `${a}/${max}`) : st === 'not_administered' ? 'not administered' : st === 'no_response' ? 'no response' : '';
      if (!res) continue;
      if (k === 'a1' && Array.isArray(x.a1_words) && given(a)) res += ` (${(x.a1_words as string[]).map(w => w.toUpperCase()).join(', ') || 'none'})`;
      push(`${second ? 'Recheck' : 'Initial screen'} · item ${n}, ${ITEM_WHAT[n]}: ${res}`, deprLabel('item:' + n), domOf(QC_B5[k]),
        second ? 'Recheck (1:1, at the end)' : 'Initial screen (1:1, alongside the lesson)', `${second ? 'Recheck' : 'Initial screen'} · item ${n}, ${ITEM_WHAT[n]}: ${res}`, deprOf('item:' + n));
    }
    // comprehension check (box 8): one event per item scored or changed
    type CM = { score?: string; mode?: string; support?: string };
    const ci = (x.b8 as { items?: Record<string, CM> } | undefined)?.items || {}, co = (y.b8 as { items?: Record<string, CM> } | undefined)?.items || {};
    for (const k of Object.keys(COMP_B5)) {
      const m = ci[k], p = co[k];
      if (!m?.score || (m.score === p?.score && (m.support || '') === (p?.support || '') && (m.mode || '') === (p?.mode || ''))) continue;
      const res = m.score === '1' ? 'correct' : m.score === '0' ? 'not yet' : 'not scored';
      const what = `Comprehension check · ${compLabel(k)}: ${res}${m.score !== 'NS' && m.support ? `, ${m.support.toLowerCase()}` : ''}${m.mode ? ` (${m.mode.toLowerCase()})` : ''}`;
      push(what, deprLabel('comp:' + k), domOf(COMP_B5[k]), partName(C, 'comp'), what, deprOf('comp:' + k));
    }
    const sa = s.stop || [], so = o.stop || [];
    for (let i = 0; i < Math.max(sa.length, so.length); i++) if ((sa[i] || null) !== (so[i] || null) && sa[i])
      push(`Executive function · STOP ${i + 1}: ${sa[i] === 'Y' ? 'stopped' : 'did not stop'}`, deprLabel('stop'), 'reg',   // K.CR1.1.E, stops on cue
        partName(C, 'move'), `STOP grid · STOP ${i + 1}: ${sa[i] === 'Y' ? 'stopped' : 'did not stop'}`, deprOf('stop'));
    if (s.level_override !== o.level_override && given(s.level_override)) push(`Reader level set to Level ${s.level_override} by the teacher`, 'Teacher judgement over the screen', null,
      partName(C, 'read'), `Reader level set to Level ${s.level_override} by the teacher`, []);
    const bb = s.b5 || {}, bo = o.b5 || {};
    for (const ind of Object.keys(bb)) if (bb[ind] !== bo[ind] && INDICATOR[ind]) push(`Checklist · ${INDICATOR[ind].text}: ${bb[ind]}`, alignShort(ind), domOf(ind),
      'Teacher checklist', `Checklist · ${INDICATOR[ind].text}: ${bb[ind]}`, []);
  }
  return out;
}

/** What the class is being taught in a box: the Big 5 indicator it gives evidence for (null = regulation). */
export const boxIndicator = (box: string | undefined) => (box ? BOX_OBS[box]?.b5 ?? null : null);

/** Events from one change on the board (driven from the lead iPad). */
export function boardEvents(prev: FeedBoard | null, next: FeedBoard | null, C: FeedContent, at: string): FeedEvent[] {
  if (!prev || !next) return [];
  const out: FeedEvent[] = [], box = C.boxes[(next.cur || 1) - 1];
  // align: the DEPR codes the part assesses (lib/standards.ts); dom: the Big 5 colour of the part, for the feed's swatch
  const push = (what: string, src: string, ind: string | null, dom?: FeedEvent['dom']) => out.push(ev({ at, device: 'board', who: 'Lead iPad', what, align: deprLabel(src), dom: dom ?? domOf(ind) }));
  if (next.cur !== prev.cur && box) push(`Board moved to ${box.n} ${box.title}`, 'obs:' + box.id, boxIndicator(box.id));
  if (next.here !== prev.here && next.total) push(`Attendance: ${next.here} of ${next.total} here`, '', 'bk1');
  if (next.bb !== prev.bb && next.bb) push(`Brain Break: ${C.brainBreaks.find(b => b.id === next.bb)?.en ?? next.bb}`, '', null, 'reg');
  if (next.word !== prev.word && box?.id === 'pep' && C.words[next.word ?? 0]) push(`Learn with Pep shows ${C.words[next.word ?? 0].en.toUpperCase()} / ${C.words[next.word ?? 0].es.toUpperCase()}`, 'obs:pep', 'ol3');
  if (next.letter !== prev.letter && box?.id === 'pep' && C.letters[next.letter ?? 0]) push(`Learn with Pep, letters: ${C.letters[next.letter ?? 0].L} for ${C.letters[next.letter ?? 0].word}`, 'obs:pep', 'ak3');
  if (next.level !== prev.level && next.level) push(`Reader set to Level ${next.level}`, 'reader', 'cp3');
  if (next.place !== prev.place && next.place != null && C.places?.[next.place]) push(`Game place: ${C.places[next.place].en}`, 'obs:move', 'bk2');
  if (next.signal !== prev.signal && next.signal) push(next.signal === 'stop' ? 'STOP called: everyone freezes' : 'GO: everyone moves', '', null, 'reg');
  return out;
}

/** Per Big 5 domain: children here with any evidence today, and which ELOF goals have evidence (children per goal). */
export function coverage(students: FeedStudent[]) {
  const here = students.filter(s => s.present !== false);
  const evs = here.map(s => todayEvidence(s));
  const doms = (Object.keys(DOMAIN) as DomainId[]).map(id => {
    const D = DOMAIN[id], kids = evs.filter(e => D.ind.some(i => e[i.id] && e[i.id].status !== 'nop')).length;
    return { id, name: D.name, color: D.color, kids, of: here.length };
  });
  const goals: Record<string, number> = {};
  evs.forEach(e => { const codes = new Set(Object.values(e).filter(x => x.status !== 'nop').flatMap(x => elofOf(x.ind))); codes.forEach(c => (goals[c] = (goals[c] || 0) + 1)); });
  return { doms, goals, here: here.length };
}
