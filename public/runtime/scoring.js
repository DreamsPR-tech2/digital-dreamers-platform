/* We Help! Quick Check scoring: the 13-point initial screen (9-point until Dec 10, 2026).
 * Source of truth: the education lead's scoring note (Nov 2026), which replaces the 0–3 column of Toolkit v2.0,
 * and the Dec 1 Pilot Screen tool (LVBD_Dec1_Pilot_Screen_9pt.html, Nov 30 2026): per-response marks
 * (Correct / Incorrect / NR + Supported), NR not scored, targeted recheck. Levels by thirds until Dec 10; now placement().
 * Every rule lives here so the portal, board and report all agree.
 * PLATFORM COPY: since Nov 30 this differs from the pilot's site/js/scoring.js (rows, NR not scored, recheck).
 *
 * Works in the browser (window.WeHelpScoring) and in Node (require) for tests.
 *
 * Items (numbered as in the toolkit; record keys in brackets, `a` = first screen, `r` = second screen):
 *   Item 3 [a1] Receptive vocabulary   0–5  1 point per word shown correctly (help, do, see, go, stop)
 *   Item 4 [a2] Expressive vocabulary  0–5  1 point per word communicated (Dec 10; was 1 point at 3 of 5)
 *   Item 5 [a3] Two-step direction     0–1  1 = both steps, in order
 *   Item 6 [a4] Target sound           0–1  1 = produces the target sound correctly
 *   Item 7 [a5] Anchor sentence        0–1  1 = communicates "We help." (both words, any mode)
 *   Item 8 [bonus] Bonus               not scored: Completed / Attempted / Not offered
 * Total = items 3–7 = 0 to 13: a skill profile and the recheck ranking, not the reader level.
 * Reader level (Dec 10, approved): a placement rule on specific items, not the total (placement(), PLACEMENT):
 *   Level 1: understood fewer than 3 of the 5 words (item 3).
 *   Level 3: understood all 5 (item 3), said at least 3 (item 4), "We help." on their own (item 7, not marked
 *            Supported) and the two-step direction (item 5).
 *   Level 2: everyone else. Every level comes with its reason. Item 6 (first sound) is not used for placement.
 *
 * What the screener records (the screen tool): one mark per response row, C (correct) / I (incorrect) / NR
 * (no response, not scored) / blank (not administered), plus a Supported tick per row (needed a prompt or model).
 * Rows are stored as q3…q7 (marks) and q3_sup…q7_sup (ticks); item 3 and item 4 have one row per Power Word,
 * items 5–7 one row. applyRows() turns them into the stored score + status (a1…a5, a1_status…) so the database,
 * Big 5, results and the pilot portal keep reading the same fields. Records without rows (older screens, samples)
 * get rows derived from their stored fields (rowsOf).
 *
 * Every item stores a status: correct / attempted (Attempted-incorrect) / no_response (NR: not scored, or only
 * partly scored) / not_administered. Neither NR nor Not administered is ever a zero. If any core item is not
 * fully scored there is no total and no automatic level: the teacher sets the level (level_override).
 * A score of null/undefined with no status means "not given yet", which is NOT a zero either.
 *
 * Recheck (Nov 30 team decision; Dec 12: the bottom half, was the bottom three): the bottom half of the students screened
 * that day (complete results; 12 screened → 6),
 * ranked by lowest total, then fewer independently correct responses, then lower receptive vocabulary, take the
 * exact same screen again at the end of the lesson (rows rq3…rq7 → r1…r5, same rules). The teacher may add or remove
 * a student (recheck_pick true/false, recheck_reason).
 * Dec 12: the recheck KEEPS the first screen's points. A row answered correctly on their own the first time is kept and
 * not asked again; every other row (incorrect, no response, or correct only with support) is asked again, and each row
 * counts as the better of the two attempts (recheckRows). So a recheck can never score below the first screen.
 */
(function(root, factory){
  if(typeof module === 'object' && module.exports) module.exports = factory();
  else root.WeHelpScoring = factory();
})(typeof self !== 'undefined' ? self : this, function(){
  'use strict';

  var ITEMS = [3, 4, 5, 6, 7];
  var KEY = { 3: 'a1', 4: 'a2', 5: 'a3', 6: 'a4', 7: 'a5' };
  var MAX = { 3: 5, 4: 5, 5: 1, 6: 1, 7: 1 };
  var MAX_TOTAL = 13;
  var TARGET = 7;          // ASSUMPTION: 50% of the total, rounded up, as Toolkit v2.0 did with 8 of 15. To confirm.
  // Reader placement cutoffs (Dec 10). Experts can change them in the template's Settings tab; keep both in step.
  var PLACEMENT = { l1UnderstoodBelow: 3, l3Understood: 5, l3Said: 3 };
  var BIG5 = ['help', 'do', 'see', 'go', 'stop'];
  var RESPONSE_MODES = ['Speech', 'Point', 'Eye gaze', 'Gesture', 'Sign', 'AAC'];
  var SUPPORT = { independent: 'Independent', prompt: 'Prompt', model: 'Model' };   // I / P / M, as in the readers
  var STATUS = { correct: 'Correct', attempted: 'Attempted-incorrect', no_response: 'No response', not_administered: 'Not administered' };
  var BONUS = ['Completed', 'Attempted', 'Not offered'];
  var BONUS_LABEL = { Completed: 'Offered: completed', Attempted: 'Offered: not completed', 'Not offered': 'Not offered' };
  var MARKS = { C: 'Correct', I: 'Incorrect', NR: 'NR' };
  var COLLECTED = ['Before demonstration', 'Live demonstration'];
  // Rows per item: items 3 and 4 have one row per Power Word, items 5–7 a single row.
  var ROWS = { 3: BIG5.length, 4: BIG5.length, 5: 1, 6: 1, 7: 1 };
  var THRESHOLD = {};   // Dec 10: item 4 is 1 point per word (it was 1 point at 3 or more of 5 words)
  var ITEM4_EVIDENCE = 3;   // item 4 still counts as K.LS.3.1 evidence at 3 or more words (lib/standards.ts, engine)

  var ITEM_INFO = {
    3: { area: 'Receptive vocabulary', max: 5 },
    4: { area: 'Expressive vocabulary', max: 5 },
    5: { area: 'Two-step direction', max: 1 },
    6: { area: 'Target sound', max: 1 },
    7: { area: 'Anchor sentence', max: 1 },
    8: { area: 'Bonus (not scored)', max: 0 }
  };

  // Class-level "what to do tomorrow" flags.
  var FLAGS = {
    preteach_words: 'Pre-teach the missing Big 5 words before the reader.',
    sound_game:     'Add a quick /h/ sound game before the reader.',
    needs_model:    'Understands but needs a model: partner echo, then fade support.',
    repeat_stop_go: 'Tomorrow: repeat the stop-and-go activity before adding a new executive skill.'
  };
  // Per-student flags for the teacher.
  var TEACHER_FLAGS = {
    zero_total: 'Total of 0: starts at Level 1. Flag for the teacher and prioritize for recheck.',
    set_level:  'Some items not scored: the level comes from the points earned (not-scored items earn nothing and are never a 0). The teacher can change it; this record is not ranked for the recheck.'
  };

  function given(v){ return v !== null && v !== undefined && v !== ''; }
  function isStatus(s){ return Object.prototype.hasOwnProperty.call(STATUS, s); }
  function checkScore(n, v, label){
    if(v === null) return v;
    if(typeof v !== 'number' || v !== Math.floor(v) || v < 0 || v > MAX[n]) throw new RangeError((label || 'Item '+n)+' score must be 0–'+MAX[n]+' (got '+v+')');
    return v;
  }

  // ---------- one item: raw observation → score + status ----------
  // x: { status?, words?: [...] (item 3), count?: 0–5 (item 4), steps?: 0–2, in_order?: bool (item 5),
  //      sound?: bool (item 6), anchor?: 0–2 words (item 7) }
  // status 'no_response' and 'not_administered' → blank (not scored, never a zero). Otherwise the score comes from the
  // raw data and the status is Correct when the item earns a point, Attempted-incorrect when it earns none.
  function scoreItem(n, x){
    x = x || {};
    if(x.status === 'not_administered') return { score: null, status: 'not_administered' };
    if(x.status === 'no_response') return { score: null, status: 'no_response' };
    var sc;
    if(n === 3){ sc = BIG5.filter(function(w){ return (x.words || []).indexOf(w) >= 0; }).length; }
    else if(n === 4){ if(!given(x.count)) return null; sc = Math.max(0, Math.min(5, +x.count)); }
    else if(n === 5){ if(!given(x.steps)) return null; sc = +x.steps === 2 && x.in_order !== false ? 1 : 0; }
    else if(n === 6){ if(typeof x.sound !== 'boolean') return null; sc = x.sound ? 1 : 0; }
    else if(n === 7){ if(!given(x.anchor)) return null; sc = +x.anchor === 2 ? 1 : 0; }
    else throw new RangeError('No item '+n);
    return { score: sc, status: sc > 0 ? 'correct' : 'attempted' };
  }

  // ---------- reading a record ----------
  // rec: { a1..a5, a1_status..a5_status, r1..r5, r1_status.., level_override, ... }  or an array of 5 scores (items 3–7).
  function itemOf(rec, n, p){
    p = p || 'a';
    var k = KEY[n].replace(/^a/, p), v, st;
    if(Array.isArray(rec)){ v = rec[ITEMS.indexOf(n)]; st = null; }
    else { v = rec ? rec[k] : null; st = rec ? rec[k+'_status'] : null; }
    v = given(v) ? +v : null;
    // Item 4 (Dec 10): the stored word count is the score, so screens saved under the old 0/1 rule rescore themselves.
    if(n === 4 && v !== null && !Array.isArray(rec) && rec && given(rec[p+'2_count'])) v = Math.max(0, Math.min(5, +rec[p+'2_count']));
    if(st !== null && st !== undefined && !isStatus(st)) throw new RangeError('Unknown status for item '+n+': '+st);
    if(st === 'not_administered') v = null;                    // never a zero
    else if(st === 'no_response' && n !== 3 && n !== 4) v = null;   // NR is not scored; items 3 and 4 may keep their partly scored words
    else if(!st && v !== null) st = v > 0 ? 'correct' : 'attempted';   // a bare score (tests, old rows)
    checkScore(n, v, (p === 'r' ? 'Second-screen item ' : 'Item ')+n);
    return { n: n, score: v, status: st || null, done: !!st };
  }
  function itemsOf(rec, p){ return ITEMS.map(function(n){ return itemOf(rec, n, p); }); }

  // Items with nothing recorded yet (no status, no score).
  function missingItems(a){ return itemsOf(a).filter(function(i){ return !i.done; }).map(function(i){ return i.n; }); }
  function notAdministered(a){ return itemsOf(a).filter(function(i){ return i.status === 'not_administered'; }).map(function(i){ return i.n; }); }
  function isComplete(a){ return missingItems(a).length === 0; }

  // Items that have a result but are not fully scored (NR or not administered): no automatic total or level.
  function unscored(a){ return itemsOf(a).filter(function(i){ return i.status === 'not_administered' || i.status === 'no_response'; }).map(function(i){ return i.n; }); }
  // Total of items 3–7. Null until every item has a result, and null if any item is not fully scored.
  function total(a){
    var it = itemsOf(a);
    if(it.some(function(i){ return !i.done || i.status === 'not_administered' || i.status === 'no_response'; })) return null;
    return it.reduce(function(s, i){ return s + i.score; }, 0);
  }
  // Sum of the items that were given, for display when an item was not administered.
  function partialTotal(a){ return itemsOf(a).reduce(function(s, i){ return s + (i.score || 0); }, 0); }
  function targetMet(t){ return t === null || t === undefined ? null : t >= TARGET; }
  // Reader placement (Dec 10): from specific items, not the total. Returns { level, reason } or null before item 3
  // has a result. p = 'a' (first screen) or 'r' (recheck). Item 7 counts only when not marked Supported.
  function placement(a, p){
    p = p || 'a';
    var it = itemsOf(a, p), u = it[0].score, said = it[1].score, dir = it[2].score, sent = it[4];
    if(!it[0].done) return null;
    if(u === null) return { level: 2, reason: 'Item 3 not scored: Level 2 until the teacher sets the level' };
    if(u < PLACEMENT.l1UnderstoodBelow) return { level: 1, reason: 'understood '+u+'/5 words (Level 2 needs '+PLACEMENT.l1UnderstoodBelow+')' };
    var rec = isRec(a) ? a : {}, sentOwn = sent.score === 1 && !sentSupported(rec, p), miss = [];
    if(u < PLACEMENT.l3Understood) miss.push('understood '+u+'/5 (Level 3 needs '+PLACEMENT.l3Understood+')');
    if(said === null) miss.push('item 4 not scored'); else if(said < PLACEMENT.l3Said) miss.push('said '+said+'/5 (Level 3 needs '+PLACEMENT.l3Said+')');
    if(sent.score === null) miss.push('item 7 not scored'); else if(!sentOwn) miss.push(sent.score === 1 ? '"We help." only with support' : 'not yet "We help."');
    if(dir === null) miss.push('item 5 not scored'); else if(dir !== 1) miss.push('two-step direction not yet');
    if(!miss.length) return { level: 3, reason: 'understood '+u+'/5, said '+said+'/5, "We help." on their own, two-step direction' };
    return { level: 2, reason: miss.join(' · ') };
  }
  function sentSupported(rec, p){
    if(p === 'r' && Array.isArray(rec.rq7)){ var m = recheckRows(rec, 7); return m.marks[0] === 'C' && !!m.sups[0]; }   // the better of both (Dec 12)
    var rows = rec[(p === 'r' ? 'rq' : 'q')+'7_sup'], s = rec[(p === 'r' ? 'r5' : 'a5')+'_support'];
    return (Array.isArray(rows) && !!rows[0]) || s === 'prompt' || s === 'model';
  }
  // The level from placement (kept under its old name for callers that only need the number).
  function level(a, p){ var pl = placement(a, p); return pl ? pl.level : null; }
  function overrideOf(rec){ var L = rec && !Array.isArray(rec) ? rec.level_override : null; L = given(L) ? +L : null; return L === 1 || L === 2 || L === 3 ? L : null; }
  // The level the student starts at: the teacher's override if there is one, else the placement rule.
  function startLevel(a){ var o = overrideOf(a); return o || (isComplete(a) ? level(a) : null); }

  // ---------- response rows (the screen tool) ----------
  function isRec(a){ return a && !Array.isArray(a); }
  function markOf(m){ return m === 'C' || m === 'I' || m === 'NR' ? m : null; }
  // Rows for one item: { marks: [C/I/NR/null…], sups: [bool…] }. Stored rows win; otherwise they are derived from the
  // stored score fields (older screens, sample data), so every record can be ranked and rechecked the same way.
  // re = true reads the recheck: rows rq3…rq7 and fields r1…r5 (the same screen given again).
  function rowsOf(rec, n, re){
    var q = re ? 'rq' : 'q', len = ROWS[n], k = re ? KEY[n].replace(/^a/, 'r') : KEY[n], i, marks = [], sups = [];
    rec = isRec(rec) ? rec : {};
    if(Array.isArray(rec[q+n])){
      for(i = 0; i < len; i++){ marks.push(markOf(rec[q+n][i])); sups.push(!!(rec[q+n+'_sup'] || [])[i]); }
      return { marks: marks, sups: sups, stored: true };
    }
    var st = rec[k+'_status'], v = given(rec[k]) ? +rec[k] : null, sup = rec[k+'_support'] === 'prompt' || rec[k+'_support'] === 'model';
    for(i = 0; i < len; i++){ marks.push(null); sups.push(false); }
    if(st === 'not_administered' || (!st && v === null)) return { marks: marks, sups: sups, stored: false };
    if(st === 'no_response' && n !== 3){ for(i = 0; i < len; i++) marks[i] = 'NR'; return { marks: marks, sups: sups, stored: false }; }
    if(n === 3){
      var got = Array.isArray(rec[re ? 'r1_words' : 'a1_words']) ? rec[re ? 'r1_words' : 'a1_words'] : null;
      for(i = 0; i < len; i++) marks[i] = st === 'no_response' && !got ? 'NR' : got ? (got.indexOf(BIG5[i]) >= 0 ? 'C' : 'I') : (i < v ? 'C' : 'I');
    } else if(n === 4){
      var c = given(rec[re ? 'r2_count' : 'a2_count']) ? +rec[re ? 'r2_count' : 'a2_count'] : v !== null ? v : 0;   // item 4: the score is the word count (Dec 10)
      for(i = 0; i < len; i++){ marks[i] = i < c ? 'C' : 'I'; sups[i] = marks[i] === 'C' && sup; }
    } else { marks[0] = v ? 'C' : 'I'; sups[0] = !!v && sup; }
    return { marks: marks, sups: sups, stored: false };
  }
  // ---------- the recheck keeps the first screen's points (Dec 12) ----------
  // A response's rank: correct on their own > correct with support > incorrect > no response > not given.
  function rowRank(m, sup){ return m === 'C' ? (sup ? 3 : 4) : m === 'I' ? 2 : m === 'NR' ? 1 : 0; }
  // Kept from the first screen (not asked again): the row was correct on their own.
  function keptRow(rec, n, i){ var f = rowsOf(rec, n, false); return f.marks[i] === 'C' && !f.sups[i]; }
  // The rows to ask again on the recheck: every row that was not correct on their own the first time.
  function askRows(rec, n){ var out = []; for(var i = 0; i < ROWS[n]; i++) if(!keptRow(rec, n, i)) out.push(i); return out; }
  // The recheck's rows as they count: each row is the better of the first screen and the recheck. A kept row is the first
  // screen's. A row asked again and not marked yet is open until the recheck is saved; then the first screen's answer stands.
  // Without stored recheck rows (older records), the recheck's stored fields are read as before (rowsOf re).
  function recheckRows(rec, n, saved){
    rec = isRec(rec) ? rec : {};
    var rq = rec['rq'+n];
    if(!Array.isArray(rq)) return rowsOf(rec, n, true);
    if(saved === undefined) saved = !!rec.re_finished_at;
    var f = rowsOf(rec, n, false), rs = rec['rq'+n+'_sup'] || [], marks = [], sups = [], i;
    for(i = 0; i < ROWS[n]; i++){
      var fm = f.marks[i], fs = !!f.sups[i], rm = markOf(rq[i]), rsup = !!rs[i] && rm === 'C';
      if(fm === 'C' && !fs){ marks.push('C'); sups.push(false); }
      else if(rm){ if(rowRank(rm, rsup) >= rowRank(fm, fs)){ marks.push(rm); sups.push(rsup); } else { marks.push(fm); sups.push(fs); } }
      else if(saved){ marks.push(fm); sups.push(fs); }
      else { marks.push(null); sups.push(false); }
    }
    return { marks: marks, sups: sups, stored: true };
  }

  // Initial state of one response: Independent, Supported, Incorrect, No response, Missing
  function rowState(m, sup){ return m === 'C' ? (sup ? 'Supported' : 'Independent') : m === 'I' ? 'Incorrect' : m === 'NR' ? 'No response' : 'Missing'; }

  // One item from its rows → { score, status, done, scored, independent, state (items 4–7), text }.
  // saved: the screen was saved, so an item with no marks at all is Not administered (otherwise: not recorded yet).
  function scoreRows(n, rows, saved){
    var m = rows.marks, c = 0, inc = 0, nr = 0, blank = 0, ci = 0, any = false;
    m.forEach(function(x, i){ if(x) any = true; if(x === 'C'){ c++; if(!rows.sups[i]) ci++; } else if(x === 'I') inc++; else if(x === 'NR') nr++; else blank++; });
    var open = nr + blank, out = { score: null, status: null, done: false, scored: 0, independent: 0, state: null, text: '' };
    if(THRESHOLD[n]){
      var T = THRESHOLD[n];
      if(c >= T){ out.score = 1; out.status = 'correct'; out.done = true; out.text = c+' of 5 words: 1 point'; out.state = ci >= T ? 'Independent' : 'Supported'; }
      else if(c + open < T){ out.score = 0; out.status = 'attempted'; out.done = true; out.text = c+' of 5 words: 0 points'; out.state = 'Incorrect'; }
      else if(!c && !inc && nr){ out.status = 'no_response'; out.text = 'No response: not scored'; out.state = 'No response'; }
      else if(any){ out.status = saved ? 'no_response' : null; out.text = c+' of 5 words so far; mark the remaining words'; out.state = 'Missing'; }
      else { out.status = saved ? 'not_administered' : null; out.state = 'Missing'; }
      out.scored = out.done ? 1 : 0; out.independent = out.state === 'Independent' ? 1 : 0;
      return out;
    }
    out.scored = c + inc; out.independent = ci;
    if(!any){ out.status = saved ? 'not_administered' : null; return out; }
    if(m.length > 1){
      out.score = c; out.done = open === 0;
      out.status = open === 0 ? (c > 0 ? 'correct' : 'attempted') : (nr || saved ? 'no_response' : null);
      out.text = c+' of '+(c + inc)+' scored words correct'+(open ? ' · '+open+' not scored' : '');
    } else {
      if(m[0] === 'C'){ out.score = 1; out.status = 'correct'; out.done = true; out.text = '1 point'; }
      else if(m[0] === 'I'){ out.score = 0; out.status = 'attempted'; out.done = true; out.text = '0 points'; }
      else { out.status = 'no_response'; out.text = 'No response: not scored'; }
      out.state = rowState(m[0], rows.sups[0]);
    }
    return out;
  }
  // Writes the stored fields from the rows: a1…a5, a1_status…, a1_words (words shown), a2_count (words communicated).
  // Call after every change on the screen; saved = the screener pressed Save (blank items become Not administered).
  // re = true: the recheck rows (rq…) write r1…r5 (+ r1_words, r2_count); saved defaults to re_finished_at.
  function applyRows(rec, saved, re){
    var q = re ? 'rq' : 'q', p = re ? 'r' : 'a';
    if(saved === undefined) saved = !!(re ? rec.re_finished_at : rec.finished_at);
    ITEMS.forEach(function(n){
      if(!Array.isArray(rec[q+n])) return;
      var k = KEY[n].replace(/^a/, p), rows = re ? recheckRows(rec, n, saved) : rowsOf(rec, n, re), r = scoreRows(n, rows, saved);   // recheck: the better of both (Dec 12)
      rec[k] = re && !r.status ? null : r.score; rec[k+'_status'] = r.status;   // recheck: no score until the item's asked rows are all marked (Dec 12)
      if(n === 3) rec[p+'1_words'] = BIG5.filter(function(w, i){ return rows.marks[i] === 'C'; });
      if(n === 4) rec[p+'2_count'] = rows.marks.filter(function(x){ return x === 'C'; }).length;
    });
    return rec;
  }
  // Per item: score text and scored/independent counts, from rows (stored or derived).
  function rowSummary(rec, re){
    var scored = 0, indep = 0, items = {};
    var rows = function(n){ return re ? recheckRows(rec, n, true) : rowsOf(rec, n, re); };
    ITEMS.forEach(function(n){ var r = scoreRows(n, rows(n), true); items[n] = r; scored += r.scored; indep += r.independent; });
    return { scored: scored, independent: indep, receptive: rows(3).marks.filter(function(x){ return x === 'C'; }).length, items: items };
  }

  // ---------- recheck (Nov 30 team decision) ----------
  // Dec 12 (kindergarten demo): the bottom HALF of the children screened that day with complete results (12 → 6;
  // an odd number rounds down: 13 → 6) take the exact same screen. It was the bottom three (8 children on Dec 1).
  // again at the end of the lesson: items 3–7, the same rows and the same scoring, recorded as rq3…rq7 → r1…r5.
  // The teacher may still add or remove a child with a reason (recheck_pick true/false, recheck_reason).
  var RECHECK_SHARE = 0.5, RECHECK_WHO = 'bottom half';
  function recheckCount(n){ n = +n || 0; return Math.max(0, Math.floor(n * RECHECK_SHARE)); }
  // Ranking key: lowest total, then fewer independently correct responses, then lower receptive vocabulary.
  function rankCmp(x, y){ return x.total - y.total || x.independent - y.independent || x.receptive - y.receptive; }
  // Selection for a class. recs: student records. Returns per record { auto, selected, rank, tie } plus counts.
  function recheckSelection(recs){
    var res = (recs || []).map(function(r){ var st = student(r); var rs = rowSummary(r);
      return { total: st.start_total, independent: rs.independent, receptive: rs.receptive, complete: st.complete && st.start_total !== null }; });
    var ranked = res.map(function(x, k){ return k; }).filter(function(k){ return res[k].complete; })
      .sort(function(a, b){ return rankCmp(res[a], res[b]) || ((+recs[a].student_no || 0) - (+recs[b].student_no || 0)); });
    var n = recheckCount(ranked.length), out = res.map(function(){ return { auto: false, selected: false, rank: null, tie: false }; });
    ranked.forEach(function(k, i){ out[k].rank = i + 1; out[k].auto = i < n; });
    // a tie across the cut line: the teacher resolves it
    if(n > 0 && n < ranked.length && rankCmp(res[ranked[n-1]], res[ranked[n]]) === 0)
      ranked.forEach(function(k){ if(rankCmp(res[k], res[ranked[n-1]]) === 0) out[k].tie = true; });
    out.forEach(function(o, k){ var p = recs[k] && recs[k].recheck_pick; o.selected = p === true ? true : p === false ? false : o.auto; });
    return { students: out, complete: ranked.length, count: n };
  }

  // Per-student "what to do tomorrow" flags (ids in FLAGS).
  function flags(a){
    var it = itemsOf(a), out = [], rec = Array.isArray(a) ? {} : (a || {});
    if(it[0].score !== null && it[0].score < 5) out.push('preteach_words');
    if(it[3].score === 0) out.push('sound_game');
    if(rec.a2_support === 'model' || rec.a5_support === 'model') out.push('needs_model');
    return out;
  }
  // Per-student teacher flags (ids in TEACHER_FLAGS).
  function teacherFlags(a){
    var out = [];
    if(total(a) === 0) out.push('zero_total');
    if(unscored(a).length && !overrideOf(a)) out.push('set_level');
    return out;
  }

  // Class level: the level held by the most screened students; on a tie, the lowest tied level.
  function classLevel(levels){
    var n = {1:0, 2:0, 3:0}, any = false;
    (levels || []).forEach(function(L){ if(L === 1 || L === 2 || L === 3){ n[L]++; any = true; } });
    if(!any) return null;
    var best = 1; [2, 3].forEach(function(L){ if(n[L] > n[best]) best = L; });
    return best;
  }

  // stop_percent = yes / (yes + no) across all watched students, 0–100. Null if nothing was observed.
  function stopPercent(yes, no){ yes = +yes || 0; no = +no || 0; return yes + no === 0 ? null : Math.round(yes / (yes + no) * 1000) / 10; }
  function stopFlags(pct){ return pct !== null && pct !== undefined && pct < 50 ? ['repeat_stop_go'] : []; }

  // Full result for one student record. A record that breaks the rules (e.g. old 0–3 scores still on a device)
  // comes back as not complete with `invalid` set, so one bad row never stops the portal.
  function emptyRecheck(){ return { recheck_selected: false, recheck_auto: false, recheck_rank: null, recheck_tie: false,
    re_items: [], re_complete: false, re_total: null, re_partial_total: null, re_level: null, re_level_reason: null, re_change: null, re_scored: 0, re_independent: 0,
    flagged_items: [], rescreen_needed: false, rescreen_done: false, rescreened: false }; }
  function student(rec){
    try{ return studentStrict(rec); }
    catch(e){
      if(!(e instanceof RangeError)) throw e;
      var o = { complete: false, invalid: e.message, missing: ITEMS.slice(), not_administered: [], unscored: [], items: [], start_total: null, partial_total: null,
        target_met: null, auto_level: null, level_reason: null, level_override: null, start_level: null, needs_teacher_level: false, flags: [], teacher_flags: [],
        scored: 0, independent: 0, receptive: 0 };
      var e2 = emptyRecheck(); for(var k in e2) o[k] = e2[k];
      return o;
    }
  }
  // One student on their own. Recheck selection needs the whole class: classSummary() fills recheck_selected and the
  // second-screen compatibility fields (rescreen_needed = selected with tasks, flagged_items = items with tasks…).
  function studentStrict(rec){
    // Level is automatic once every item is marked: the placement rule (Dec 10), with its reason. The teacher can still set it.
    var complete = isComplete(rec), st = total(rec), pl = complete ? placement(rec) : null, auto = pl ? pl.level : null, ov = overrideOf(rec), L = ov || auto;
    var na = notAdministered(rec), un = unscored(rec), rs = rowSummary(rec);
    var o = {
      complete: complete,
      missing: missingItems(rec),
      not_administered: na, unscored: un,
      items: itemsOf(rec),
      start_total: st, partial_total: partialTotal(rec), target_met: targetMet(st),
      auto_level: auto, level_reason: pl ? pl.reason : null, level_override: ov, start_level: complete ? L : null,
      needs_teacher_level: false,
      flags: complete ? flags(rec) : [],
      teacher_flags: complete ? teacherFlags(rec) : [],
      scored: rs.scored, independent: rs.independent, receptive: rs.receptive
    };
    var e2 = emptyRecheck(); for(var k in e2) o[k] = e2[k];
    // the recheck: the same five items, read from the r-fields
    // Dec 12: never below the first screen, item by item (also for older records whose recheck was stored without rows)
    var ai = itemsOf(rec, 'a'), ri = itemsOf(rec, 'r').map(function(i, k){ var a = ai[k];
      return i.done && a.done && a.score !== null && (i.score === null || i.score < a.score) ? { n: i.n, score: a.score, status: a.status, done: true, kept: true } : i; });
    var rrs = rowSummary(rec, true);
    o.re_items = ri;
    o.rescreened = ri.some(function(i){ return i.done; });
    o.re_complete = ri.every(function(i){ return i.done; });
    var reUnscored = ri.some(function(i){ return i.status === 'not_administered' || i.status === 'no_response'; });
    o.re_total = o.re_complete && !reUnscored ? ri.reduce(function(t, i){ return t + i.score; }, 0) : null;
    o.re_partial_total = ri.reduce(function(t, i){ return t + (i.score || 0); }, 0);
    var rpl = o.re_complete ? placement(rec, 'r') : null;
    o.re_level = rpl ? rpl.level : null; o.re_level_reason = rpl ? rpl.reason : null;
    o.re_change = o.re_total !== null && st !== null ? o.re_total - st : null;
    o.re_scored = rrs.scored; o.re_independent = rrs.independent;
    return o;
  }
  function markSelected(r, sel){
    r.recheck_selected = sel.selected; r.recheck_auto = sel.auto; r.recheck_rank = sel.rank; r.recheck_tie = sel.tie;
    r.rescreen_needed = sel.selected;
    r.flagged_items = r.rescreen_needed ? ITEMS.slice() : [];
    r.rescreen_done = r.rescreen_needed && r.re_complete;
  }

  // Whole-class summary. recs: array of student records (only complete screens count toward class numbers).
  function classSummary(recs){
    recs = recs || [];
    var res = recs.map(student), done = res.filter(function(r){ return r.complete; });
    var sel = recheckSelection(recs);
    res.forEach(function(r, k){ if(!r.invalid) markSelected(r, sel.students[k]); });
    var yes = 0, no = 0, flagCount = {preteach_words:0, sound_game:0, needs_model:0}, tflag = {zero_total:0, set_level:0};
    recs.forEach(function(r){ yes += +r.stop_yes || 0; no += +r.stop_no || 0; });
    done.forEach(function(r){ r.flags.forEach(function(f){ flagCount[f]++; }); r.teacher_flags.forEach(function(f){ tflag[f]++; }); });
    var pct = stopPercent(yes, no), cl = classLevel(done.map(function(r){ return r.start_level; }));
    var rescreenList = [];
    res.forEach(function(r, k){ if(r.rescreen_needed) rescreenList.push(k); });
    var recos = Object.keys(flagCount).filter(function(f){ return flagCount[f] > 0; });
    stopFlags(pct).forEach(function(f){ recos.push(f); });
    var withTotal = done.filter(function(r){ return r.start_total !== null; });
    return {
      students: res,
      screened: done.length, not_screened: res.length - done.length,
      target_met: withTotal.filter(function(r){ return r.target_met; }).length, with_total: withTotal.length,
      level_counts: [1, 2, 3].reduce(function(o, L){ o[L] = done.filter(function(r){ return r.start_level === L; }).length; return o; }, {}),
      needs_teacher_level: done.filter(function(r){ return r.needs_teacher_level; }).length,
      class_level: cl,
      flag_counts: flagCount, teacher_flag_counts: tflag,
      rescreen_list: rescreenList,       // indexes into recs: selected for recheck
      recheck_count: sel.count, recheck_complete: sel.complete,
      rechecked: res.filter(function(r){ return r.rescreen_done; }).length,
      stop_yes: yes, stop_no: no, stop_percent: pct,
      recommendations: recos.map(function(f){ return { flag: f, text: FLAGS[f], students: f === 'repeat_stop_go' ? null : flagCount[f] }; })
    };
  }

  // Order for the sequencing student picker: recheck students first (not random), then everyone else.
  function pickerOrder(recs){
    var res = classSummary(recs).students, first = [], rest = [];
    res.forEach(function(r, k){ (r.rescreen_needed ? first : rest).push(k); });
    return first.concat(rest);
  }

  // ---------- Board 8 comprehension check (Dec 1 Assessment Center, tool 4 · Dec 1 2026) ----------
  // Stored per student as b8: { level: 1|2|3 (reader), sequence: 'Two pictures'|'Three pictures'|'NS',
  //   items: { C0…C4: { score: '1'|'0'|'NS', mode, support, note } }, at, observer }.
  // 1 = correct · 0 = incorrect · NS = not scored (no attempt or not administered); NS is never counted as 0.
  // Speech, pointing, eye gaze, gesture, sign and AAC all count. Mode and support are recorded, not scored.
  var COMP_ITEMS = [
    { id: 'C0', label: 'Identifies a story character' },
    { id: 'C1', label: 'Identifies who or what is missing' },
    { id: 'C2', label: 'Recalls a story event' },
    { id: 'C3', label: 'Sequences story pictures' },
    { id: 'C4', label: 'Communicates how someone helped' }
  ];
  var COMP_MODES = ['Speech', 'Pointing', 'Eye gaze', 'Gesture', 'Sign', 'AAC', 'Other', 'Not applicable'];
  var COMP_SUPPORTS = ['Independent', 'Verbal prompt', 'Visual prompt', 'Modeling', 'Physical assistance', 'Other', 'Not applicable'];
  var COMP_SEQUENCE = ['Two pictures', 'Three pictures', 'NS'];
  var COMP_LEVELS = { 1: 'Ready', 2: 'Achieve', 3: 'Soar' };
  function compScored(x){ return !!x && (x.score === '1' || x.score === '0'); }
  /** One comprehension item as evidence: ✓ correct on their own (Independent, Not applicable or not recorded),
   * ◐ correct with a prompt, model or assistance, ○ incorrect, null not scored. */
  function compMark(x){ if(!compScored(x)) return null; if(x.score === '0') return 'no';
    return !x.support || x.support === 'Independent' || x.support === 'Not applicable' ? 'ok' : 'sup'; }
  function comprehension(rec){
    var b = (isRec(rec) && rec.b8) || {}, items = b.items || {};
    var marked = COMP_ITEMS.filter(function(c){ return items[c.id] && items[c.id].score; });
    var scoredI = COMP_ITEMS.filter(function(c){ return compScored(items[c.id]); });
    var correct = scoredI.filter(function(c){ return items[c.id].score === '1'; });
    var ind = correct.filter(function(c){ return items[c.id].support === 'Independent'; });
    // Box 8 class-panel mark ("Did they put the story pictures in order?") = the sequencing item.
    var obs = compMark(items.C3);
    return { recorded: marked.length > 0 || given(b.level) || !!b.sequence, level: given(b.level) ? +b.level : null, sequence: b.sequence || null,
      items: items, marked: marked.length, complete: marked.length === COMP_ITEMS.length,
      scored: scoredI.length, correct: correct.length, independent: ind.length, not_scored: marked.length - scoredI.length, obs: obs };
  }

  // ---------- CSV export (no names) ----------
  // A not-administered item has a blank score and the status "Not administered".
  var CSV_COLUMNS = ['student_no', 'session_date',
    'item3_score', 'item3_status', 'item3_words_correct',
    'item4_score', 'item4_status', 'item4_words_count', 'item4_mode', 'item4_support',
    'item5_score', 'item5_status', 'item5_steps', 'item5_in_order', 'item5_assistance',
    'item6_score', 'item6_status',
    'item7_score', 'item7_status', 'item7_words', 'item7_mode', 'item7_support',
    'item8_bonus',
    'total', 'auto_level', 'level_reason', 'level_override', 'level_override_reason', 'start_level', 'target_met', 'teacher_flags',
    'notes', 'response_mode', 'engaged', 'engagement_note', 'collected', 'screener', 'responses_scored', 'independent_correct', 'receptive_vocab',
    'recheck_selected', 'recheck_reason', 're_item3', 're_item4', 're_item5', 're_item6', 're_item7', 're_total', 're_level', 're_change',
    'stop_yes', 'stop_no',
    'b8_reader_level', 'b8_sequence', 'b8_character', 'b8_lost_object', 'b8_story_event', 'b8_sequences_pictures', 'b8_how_helped',
    'b8_correct', 'b8_scored'];
  function csvCell(v){
    if(v === null || v === undefined) return '';
    if(typeof v === 'boolean') return v ? 'yes' : 'no';
    var s = String(v);
    return /[",\n\r]/.test(s) ? '"'+s.replace(/"/g, '""')+'"' : s;
  }
  function notesText(rec){
    var z = rec.zero_notes, out = [];
    if(typeof z === 'string' && z) out.push(z);
    else if(z) Object.keys(z).filter(function(k){ return z[k]; }).sort().forEach(function(k){
      var m = /^([ar])(\d)$/.exec(k), lbl = m ? (m[1] === 'r' ? '2nd screen item ' : 'item ')+ITEMS[+m[2]-1] : k;
      out.push(lbl+': '+z[k]); });
    if(rec.screen_notes) out.push(rec.screen_notes);
    return out.join('; ');
  }
  function toCSV(recs, sessionDate){
    var lines = [CSV_COLUMNS.join(',')], all = classSummary(recs || []).students;
    (recs || []).forEach(function(rec, ix){
      var r = all[ix], it = r.items, b8 = comprehension(rec), row = {
        student_no: rec.student_no, session_date: sessionDate || rec.session_date,
        item8_bonus: rec.bonus,
        total: r.start_total, auto_level: r.auto_level, level_reason: r.level_reason, level_override: r.level_override, level_override_reason: rec.level_override_reason,
        start_level: r.start_level, target_met: r.target_met, teacher_flags: r.invalid ? 'invalid_scores' : r.teacher_flags.join(';'),
        notes: notesText(rec), response_mode: rec.response_mode,
        engaged: typeof rec.engaged === 'boolean' ? rec.engaged : null, engagement_note: rec.engagement_note,
        collected: rec.collected, screener: rec.screened_by,
        responses_scored: r.invalid ? null : r.scored, independent_correct: r.invalid ? null : r.independent, receptive_vocab: r.invalid ? null : r.receptive,
        recheck_selected: r.complete ? r.recheck_selected : null, recheck_reason: rec.recheck_reason,
        re_total: r.rescreened ? r.re_total : null, re_level: r.rescreened ? r.re_level : null, re_change: r.rescreened ? r.re_change : null,
        stop_yes: rec.stop_yes, stop_no: rec.stop_no,
        item3_words_correct: it[0] && it[0].done && it[0].status !== 'not_administered' ? (rec.a1_words || []).join(';') : null,
        item4_words_count: rec.a2_count, item4_mode: rec.a2_mode, item4_support: SUPPORT[rec.a2_support] || rec.a2_support,
        item5_steps: rec.a3_steps, item5_in_order: typeof rec.a3_in_order === 'boolean' ? rec.a3_in_order : null, item5_assistance: SUPPORT[rec.a3_support] || rec.a3_support,
        item7_words: rec.a5_anchor, item7_mode: rec.a5_mode, item7_support: SUPPORT[rec.a5_support] || rec.a5_support
      };
      // Details recorded before the screener chose No response / Not administered are left out.
      var RAW = { 3: ['item3_words_correct'], 4: ['item4_words_count', 'item4_mode', 'item4_support'], 5: ['item5_steps', 'item5_in_order', 'item5_assistance'], 6: [], 7: ['item7_words', 'item7_mode', 'item7_support'] };
      it.forEach(function(i){ if(i.status !== 'correct' && i.status !== 'attempted') RAW[i.n].forEach(function(c){ row[c] = null; }); });
      it.forEach(function(i){ row['item'+i.n+'_score'] = i.score; row['item'+i.n+'_status'] = i.status ? STATUS[i.status] : null;
        row['re_item'+i.n] = r.rescreened ? itemOf(rec, i.n, 'r').score : null; });
      if(b8.recorded){
        var B8COL = { C0: 'b8_character', C1: 'b8_lost_object', C2: 'b8_story_event', C3: 'b8_sequences_pictures', C4: 'b8_how_helped' };
        row.b8_reader_level = b8.level; row.b8_sequence = b8.sequence;
        COMP_ITEMS.forEach(function(c){ var x = b8.items[c.id]; row[B8COL[c.id]] = x && x.score ? x.score : null; });
        row.b8_correct = b8.correct; row.b8_scored = b8.scored;
      }
      lines.push(CSV_COLUMNS.map(function(c){ return csvCell(row[c]); }).join(','));
    });
    return lines.join('\r\n') + '\r\n';
  }
  function csvFileName(sessionDate){ return 'DREAMS_WeHelpQuickCheck_Results_'+(sessionDate || '2026-12-01')+'_v05.csv'; }   // v05 (Dec 10): 13-point total, item 4 per word, level_reason column

  return {
    ITEMS: ITEMS, KEY: KEY, MAX: MAX, TARGET: TARGET, MAX_TOTAL: MAX_TOTAL, PLACEMENT: PLACEMENT, ITEM4_EVIDENCE: ITEM4_EVIDENCE, placement: placement, BIG5: BIG5, RESPONSE_MODES: RESPONSE_MODES,
    SUPPORT: SUPPORT, STATUS: STATUS, BONUS: BONUS, ITEM_INFO: ITEM_INFO, FLAGS: FLAGS, TEACHER_FLAGS: TEACHER_FLAGS, CSV_COLUMNS: CSV_COLUMNS,
    scoreItem: scoreItem, itemOf: itemOf, missingItems: missingItems, notAdministered: notAdministered, isComplete: isComplete,
    total: total, partialTotal: partialTotal, targetMet: targetMet, level: level, startLevel: startLevel,
    flags: flags, teacherFlags: teacherFlags,
    BONUS_LABEL: BONUS_LABEL, MARKS: MARKS, COLLECTED: COLLECTED, ROWS: ROWS, RECHECK_SHARE: RECHECK_SHARE, RECHECK_WHO: RECHECK_WHO,
    COMP_ITEMS: COMP_ITEMS, COMP_MODES: COMP_MODES, COMP_SUPPORTS: COMP_SUPPORTS, COMP_SEQUENCE: COMP_SEQUENCE, COMP_LEVELS: COMP_LEVELS, compMark: compMark, comprehension: comprehension,
    unscored: unscored, rowsOf: rowsOf, rowState: rowState, scoreRows: scoreRows, applyRows: applyRows, rowSummary: rowSummary,
    recheckRows: recheckRows, keptRow: keptRow, askRows: askRows, rowRank: rowRank,
    recheckCount: recheckCount, recheckSelection: recheckSelection,
    classLevel: classLevel, stopPercent: stopPercent, stopFlags: stopFlags,
    student: student, classSummary: classSummary, pickerOrder: pickerOrder,
    toCSV: toCSV, csvFileName: csvFileName
  };
});
