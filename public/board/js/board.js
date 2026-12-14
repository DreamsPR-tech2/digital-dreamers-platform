/* We Help! classroom board.
 * Student-facing: never shows names, scores or teacher controls.
 * Content comes from board-content.js (window.WEHELP). State is kept in localStorage; the teacher portal drives it
 * through window.board / postMessage / the board link.
 * Language rule: English in bold, Spanish right below in italics. Use bi(en, es) for every student-facing pair.
 */
(function(){
  var C = window.WEHELP, BOXES = C.boxes, LAST = BOXES.length, NP = C.places.length;
  var KEY = 'dreams-platform:wehelp-board:v2';   // platform: own key and channel (see runtime/store.js)
  var $ = function(s, r){ return (r||document).querySelector(s); };
  var $$ = function(s, r){ return [].slice.call((r||document).querySelectorAll(s)); };
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  // The bilingual standard: English bold, Spanish italic underneath.
  function bi(en, es, cls){ return '<span class="bi'+(cls?' '+cls:'')+'"><b>'+esc(en)+'</b>'+(es?'<i>'+esc(es)+'</i>':'')+'</span>'; }
  function boxById(id){ for(var i=0;i<BOXES.length;i++) if(BOXES[i].id===id) return BOXES[i]; return null; }
  function boxAt(n){ return BOXES[n-1]; }

  // ---------- date (override with ?date=2026-12-01 for rehearsals) ----------
  var today = (function(){
    var m = /[?&]date=(\d{4})-(\d{2})-(\d{2})/.exec(location.search);
    return m ? new Date(+m[1], +m[2]-1, +m[3]) : new Date();
  })();
  function fmt(loc, o){ try{ return today.toLocaleDateString(loc, o); }catch(e){ return today.toDateString(); } }
  var D = {
    weekday: C.weekdays[today.getDay()].en,
    weekdayEs: C.weekdays[today.getDay()].es,
    long: fmt('en-US', {month:'long', day:'numeric', year:'numeric'}),
    longEs: fmt('es-PR', {day:'numeric', month:'long', year:'numeric'}),
    day: today.getDate()
  };
  D.label = D.weekday+', '+D.long;
  D.month = fmt('en-US', {month:'long'}); D.monthEs = fmt('es-PR', {month:'long'}); D.year = today.getFullYear();

  // ---------- state ----------
  function freshGame(){ return { phase:'intro', place:null, pending:null, signal:null, rot:0, spinning:false, round:[] }; }
  // Brain Break loop (Dec 11): grid → (pick animation) → chosen (the card frozen, highlighted, until the teacher taps
  // Start) → act → check → grid … → ready. rounds = activities done.
  function freshBbf(){ return { phase:'grid', mood:null, rounds:0, auto:false, feel:{happy:0, sad:0, mad:0, calm:0} }; }
  function freshFeel(){ var o = {}; C.feelings.forEach(function(f){ o[f.id] = 0; }); return o; }
  function fresh(){ return { cur:1, notes:false, flow:true, word:0, letter:0, pepPart:'words', sent:{level:1, pick:null, pick2:null}, feel:{start:freshFeel(), close:freshFeel()}, introPart:'all', dateShown:false, dateStep:0, here:0, total:0, names:[], bb:null, bbf:freshBbf(), game:freshGame(),
    level:null, levelLog:[], page:0, seq:{placed:[], checked:false, shuffle:[]}, comp:freshComp() }; }
  // Box 8 after the story order: the level's follow-up (packet p. 4–6). who/where = the class's picks,
  // ext = optional extension shown, places = Level 2 extension order, checked = answers revealed.
  function freshComp(){ return { part:'order', who:null, where:null, ext:false, places:[], checked:false }; }
  var state = fresh();
  try{ var s = JSON.parse(localStorage.getItem(KEY)||'null'); if(s && typeof s.cur==='number'){
    // saved before Dec 7 (8 boxes: 5 Word wall, 6 Letters): both are now box 5, Learn with Pep
    if(s.pepPart===undefined && (s.cur===5 || s.cur===6)){ s.pepPart = s.cur===6 ? 'letters' : 'words'; s.cur = 5; }
    for(var k in state) if(s[k]!==undefined) state[k]=s[k]; } }catch(e){}
  if(!state.feel || !state.feel.start || !state.feel.close) state.feel = {start:freshFeel(), close:freshFeel()};
  if(!state.bbf || typeof state.bbf!=='object' || !state.bbf.feel) state.bbf = freshBbf();
  if(state.bbf.phase==='pick') state.bbf.phase = state.bb ? 'chosen' : 'grid';   // reloaded mid-pick
  if(state.bb && !C.brainBreaks.some(function(b){ return b.id===state.bb; })) state.bb = null;   // a break that no longer exists (Calm Breathing, before Dec 11)
  if(!state.sent || typeof state.sent!=='object') state.sent = {level:1, pick:null, pick2:null};
  if(state.pepPart!=='letters') state.pepPart = 'words';
  (function(){ var g = freshGame(); for(var k in g) if(state.game[k]===undefined) state.game[k] = g[k]; })();
  if(state.cur>LAST+1) state.cur = 1;
  if(!state.comp || typeof state.comp!=='object') state.comp = freshComp();
  if(state.game.phase==='close') state.game.phase = 'intro';   // saved before “Who helps here?” was removed
  if(state.dateStep===undefined) state.dateStep = state.dateShown ? 4 : 0;   // saved before piece-by-piece dates
  if(state.game.spinning){ state.game.spinning = false; state.game.place = state.game.pending; state.game.pending = null; }   // reloaded mid-spin
  var chan = null; try{ chan = new BroadcastChannel('dreams-platform-board'); }catch(e){}
  // platform: ?mirror=1 is a view-only copy of the board (the Live view). It shows whatever the real board announces,
  // never saves, never announces, and ignores commands, keys and clicks.
  var MIRROR = /[?&]mirror=1/.test(location.search);
  if(MIRROR) document.documentElement.classList.add('mirror');
  function snapshot(){ var g = state.game;
    return {grade:C.grade, cur:state.cur, flow:state.flow!==false, word:state.word, letter:state.letter, pepPart:state.pepPart, sent:{level:state.sent.level, pick:state.sent.pick, pick2:state.sent.pick2}, feel:state.feel, open:typeof pres!=='undefined' && pres.mode!=='overview', going:typeof goingTo!=='undefined' ? goingTo : null, date:D.label, dateShown:state.dateShown, dateStep:state.dateStep|0, dateParts:{weekday:D.weekday, month:D.month, day:D.day, year:D.year}, introPart:state.introPart, names:(state.names||[]).slice(),
      here:state.here, total:state.total, readDone:!!state.readDone, bb:state.bb, bbf:state.bbf, phase:g.phase, place:g.place, signal:g.signal, spinning:g.spinning, round:g.round,
      level:state.level, page:state.page, seq:{placed:state.seq.placed, checked:state.seq.checked},
      comp:{part:state.comp.part, who:state.comp.who, where:state.comp.where, ext:state.comp.ext, places:state.comp.places, checked:state.comp.checked}}; }
  function announce(){ if(MIRROR) return; var snap = snapshot(); snap.full = fullState(); if(chan) chan.postMessage({type:'state', state:snap}); try{ window.dispatchEvent(new CustomEvent('wehelp-board-state', {detail:snap})); }catch(e){} }
  function save(){ if(MIRROR) return; try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){} announce(); }
  // everything a mirror needs to draw the same board (the level log and helper notes stay on the board)
  function fullState(){ var f = JSON.parse(JSON.stringify(state)); delete f.levelLog; delete f.notes; return f; }

  // ---------- icons ----------
  var PIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="9.5" r="2"/><path d="M21 16l-5.5-5.5L5 20"/></svg>';
  var SPEAKER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18.3 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
  var PERSON = '<svg viewBox="0 0 24 32" aria-hidden="true"><circle cx="12" cy="7.5" r="6"/><path d="M1.5 31.5c0-7.5 4.7-12.5 10.5-12.5s10.5 5 10.5 12.5z"/></svg>';
  var ICON = {
    breath:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 9h11a3 3 0 1 0-3-3"/><path d="M3 14h15a3 3 0 1 1-3 3"/><path d="M3 19h6"/></svg>',
    move:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="4" r="2"/><path d="M4 17l4-1 2-3 3 2v6M10 13l1-5 4 2 3 3M8 9l3-1"/></svg>',
    words:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="2.5" y="3.5" width="8" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="8" height="7" rx="1.5"/><rect x="2.5" y="13.5" width="8" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="8" height="7" rx="1.5"/></svg>',
    letters:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l4-12 4 12M4.5 15h5"/><path d="M14 7h4a3 3 0 0 1 0 6h-4zM14 13h5a3 3 0 0 1 0 6h-5z"/></svg>',
    book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2z"/><path d="M12 6v14"/></svg>',
    order:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="2" y="7" width="5.5" height="10" rx="1.5"/><rect x="9.25" y="7" width="5.5" height="10" rx="1.5"/><rect x="16.5" y="7" width="5.5" height="10" rx="1.5"/></svg>'
  };
  // media: real image when `img` is set, else a labelled placeholder tile
  function media(img, label, color){
    if(img) return '<img class="media" src="'+esc(img)+'" alt="'+esc(label)+'">';
    return '<div class="phd"'+(color?' style="--pc:'+color+'"':'')+'>'+PIC+'<span>'+esc(label)+'</span></div>';
  }
  var CHECK = function(c){ return '<div class="check"><svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="var(--'+c+')" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>'; };

  // ---------- box bodies ----------
  // Month calendar (weeks start on Sunday), weekdays written out in full. Today's square is marked once the date is filled in.
  function monthGrid(){
    var y = today.getFullYear(), m = today.getMonth(), first = new Date(y, m, 1).getDay(), days = new Date(y, m+1, 0).getDate();
    var cells = '', n = 0, i;
    for(i=0;i<first;i++,n++) cells += '<span class="d pad"></span>';
    for(i=1;i<=days;i++,n++) cells += '<span class="d'+(i===D.day?' is-today':'')+'">'+i+'</span>'; // not "today": that class is the Plan box
    for(;n%7;n++) cells += '<span class="d pad"></span>';
    return '<div class="mgrid'+(n>35?' rows6':'')+'"><div class="mhead">'+bi(D.month+' '+y, D.monthEs+' '+y)+'</div>'
      + '<div class="wk">'+C.weekdays.map(function(w, k){ return '<span'+(k===today.getDay()?' class="tdw"':'')+'>'+bi(w.en, w.es)+'</span>'; }).join('')+'</div>'
      + '<div class="days">'+cells+'</div></div>';
  }
  // The place's Spanish name only (Nov 30), on one or two lines, articles kept with their noun:
  // "El Morro", "Escuela / La Esperanza", "Parque / de Bombas", "Plaza / las Américas"
  function wheelName(name){
    var w = String(name).split(' '), cut = w.length < 3 ? w.length : 1, l1 = w.slice(0, cut).join(' '), l2 = w.slice(cut).join(' ');
    function t(x, y){ return '<text class="wl-nm'+(x.length>10 ? ' long' : '')+'" text-anchor="middle" y="'+y+'">'+esc(x)+'</text>'; }   // long lines a size smaller so they clear the rim when upright
    if(!l2) return t(l1, 14);
    return t(l1, 9)+t(l2, 20);
  }
  // White destination icons above each name on the wheel (Dec 1), drawn in a 24-unit box centred on 0,0
  var WICON = {
    firehouse: '<g fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M-11 4V-4h5l2-4h5v12M-1 -8h12v12H-11"/><path d="M1-4h9"/><circle cx="-6" cy="6" r="2.4" fill="#fff"/><circle cx="6" cy="6" r="2.4" fill="#fff"/><path d="M0 -11h11M2-11v3M6-11v3M10-11v3"/></g>',
    school: '<g fill="#fff"><path d="M-12 8V-1l12-6 12 6v9z"/><path d="M0-7V-13" stroke="#fff" stroke-width="1.6"/><path d="M0-13h6l-1.5 2 1.5 2H0z"/></g><g fill="#2E86D1"><rect x="-8" y="0" width="4" height="4"/><rect x="4" y="0" width="4" height="4"/><path d="M-2.5 8V2a2.5 2.5 0 0 1 5 0v6z"/><circle cx="0" cy="-3" r="1.6"/></g>',
    mall: '<g fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><path d="M0 4V-10"/><path d="M0-8c-4-3-8-2-9 2M0-8c4-3 8-2 9 2"/><path d="M-12 4h24"/><path d="M-9 8h18"/></g>',
    fort: '<g fill="#fff"><path d="M-12 9l10-6v6z"/><path d="M-1 9V-6h-1v-5h3v2h2v-2h2v2h2v-2h3v5h-1V9z"/></g>'
  };
  function wheelSVG(){
    var r = 92, out = '<svg viewBox="-100 -100 200 200" aria-hidden="true">';
    C.places.forEach(function(p, i){
      var a0 = (-90+i*360/NP)*Math.PI/180, a1 = (-90+(i+1)*360/NP)*Math.PI/180, c = (i+.5)*360/NP;
      out += '<path d="M0 0L'+(r*Math.cos(a0)).toFixed(2)+' '+(r*Math.sin(a0)).toFixed(2)+'A'+r+' '+r+' 0 0 1 '+(r*Math.cos(a1)).toFixed(2)+' '+(r*Math.sin(a1)).toFixed(2)+'Z" fill="'+p.color+'" stroke="#fff" stroke-width="3"/>'
        + '<g transform="rotate('+c.toFixed(1)+') translate(0 -62)"><g class="wl-up" data-c="'+c.toFixed(1)+'">'
        +   '<g transform="translate(0 -13) scale(.95)">'+(WICON[p.id]||'')+'</g>'+wheelName(p.landmark)+'</g></g>';
    });
    // Rim: thin white inner line, thick navy outer rim
    return out + '<circle r="91.6" fill="none" stroke="#fff" stroke-width="2"/><circle r="96" fill="none" stroke="#1B2A4E" stroke-width="8"/></svg>';
  }
  // Feelings faces (Nov 10 board): tap a face once per answer; the small − takes one away. Counts only, never names.
  // Feelings faces (Dec 10): round, cute emoji faces drawn here so they look the same on every computer
  var EMO = (function(){
    var ink = '#3A2A1E', cheeks = '<ellipse cx="25" cy="63" rx="8" ry="5" fill="#FF7F9A" opacity=".5"/><ellipse cx="75" cy="63" rx="8" ry="5" fill="#FF7F9A" opacity=".5"/>';
    function head(fill, rim){ return '<circle cx="50" cy="52" r="44" fill="'+fill+'" stroke="'+rim+'" stroke-width="3"/><ellipse cx="33" cy="27" rx="13" ry="6" fill="#fff" opacity=".45" transform="rotate(-28 33 27)"/>'; }
    function eyes(cy){ return '<ellipse cx="36" cy="'+cy+'" rx="5.5" ry="7.5" fill="'+ink+'"/><ellipse cx="64" cy="'+cy+'" rx="5.5" ry="7.5" fill="'+ink+'"/><circle cx="38" cy="'+(cy-3)+'" r="2.2" fill="#fff"/><circle cx="66" cy="'+(cy-3)+'" r="2.2" fill="#fff"/>'; }
    function line(d, w){ return '<path d="'+d+'" fill="none" stroke="'+ink+'" stroke-width="'+(w||4)+'" stroke-linecap="round" stroke-linejoin="round"/>'; }
    function svg(inner){ return '<svg class="fig emo" viewBox="0 0 100 100" aria-hidden="true">'+inner+'</svg>'; }
    return {
      happy: svg(head('#FFD84D', '#E8B400')+eyes(45)+cheeks+'<path d="M32 60 Q50 82 68 60 Z" fill="#8A2E2E" stroke="'+ink+'" stroke-width="3" stroke-linejoin="round"/><path d="M42 70 Q50 66 58 70 Q50 77 42 70Z" fill="#FF8C8C"/>'),
      calm: svg(head('#A6E3CC', '#4FB58F')+line('M28 47 Q36 53 44 47')+line('M56 47 Q64 53 72 47')+cheeks+line('M40 66 Q50 73 60 66')),
      sad: svg(head('#A3CFF5', '#4F93D1')+eyes(49)+line('M27 37 Q34 33 43 34', 3.5)+line('M73 37 Q66 33 57 34', 3.5)+cheeks+line('M38 73 Q50 63 62 73')+'<path d="M70 56 Q67 63 70 66 Q73 63 70 56Z" fill="#4FA8F0"/>'),
      mad: svg(head('#FF9483', '#E0503C')+line('M27 34 L43 41', 4.5)+line('M73 34 L57 41', 4.5)+'<ellipse cx="36" cy="49" rx="5" ry="6" fill="'+ink+'"/><ellipse cx="64" cy="49" rx="5" ry="6" fill="'+ink+'"/>'+cheeks+line('M37 71 Q50 63 63 71')),
      tired: svg(head('#C9B8F0', '#8C6FD1')+line('M28 49 Q36 45 44 49')+line('M56 49 Q64 45 72 49')+cheeks+'<ellipse cx="50" cy="69" rx="6" ry="7" fill="#5B3A3A"/>'
        + '<text x="74" y="28" font-family="Poppins,Arial,sans-serif" font-weight="800" font-size="18" fill="#6A4FB5">z</text><text x="85" y="16" font-family="Poppins,Arial,sans-serif" font-weight="800" font-size="13" fill="#6A4FB5">z</text>'),
      excited: svg(head('#FFB75E', '#F08A1C')+line('M28 47 Q36 37 44 47')+line('M56 47 Q64 37 72 47')+cheeks+'<path d="M30 57 H70 Q69 83 50 83 Q31 83 30 57Z" fill="#8A2E2E" stroke="'+ink+'" stroke-width="3" stroke-linejoin="round"/><path d="M40 75 Q50 69 60 75 Q50 82 40 75Z" fill="#FF8C8C"/>'
        + '<path d="M86 14 L88 21 L95 23 L88 25 L86 32 L84 25 L77 23 L84 21Z" fill="#FFE04D" stroke="#F0B400" stroke-width="1.2"/><path d="M12 20 L13.5 24 L18 25.5 L13.5 27 L12 31 L10.5 27 L6 25.5 L10.5 24Z" fill="#FFE04D" stroke="#F0B400" stroke-width="1"/>')
    };
  })();
  // the friends' feelings picture for a feeling (Today's check-in art, Dec 11); the emoji face if a feeling has none
  function feelArt(id){ var f = C.feelings.filter(function(x){ return x.id===id; })[0];
    return f && f.art ? '<img class="fig art" src="'+esc(f.art)+'" alt="">' : (EMO[id] || ''); }
  function feelFaces(set){
    return '<div class="faces" data-set="'+set+'">'+C.feelings.map(function(f, i){
      return '<button type="button" class="face" data-act="feel" data-set="'+set+'" data-f="'+f.id+'"><span class="minus" data-act="feelminus" data-set="'+set+'" data-f="'+f.id+'" aria-label="One less">−</span><span class="cnt"></span>'
        + (f.art ? '<img class="fig art" src="'+esc(f.art)+'" alt="">' : EMO[f.id] || '<img class="fig" src="'+esc(f.img)+'" alt="">')+bi(f.en, f.es)+'<span class="k">'+(i+1)+'</span></button>'; }).join('')
      + '<div class="ftotal"><b data-total="'+set+'">0</b>'+bi('answered', 'respondieron')+'</div></div>';
  }
  var BODY = {
    // Two cards: who is here · calendar. On the board overview they sit side by side. When the box is open,
    // the part chosen on the iPad (attend, date) fills the box, or 'all' shows both.
    intro: function(){
      return '<div class="intro" id="intro">'
        + '<section class="isec iatt"><h4 class="ititle">'+bi(C.attendance.en, C.attendance.es)+'</h4><ol class="alist" id="alist"></ol><div class="att" id="att"></div><div class="attn" id="attN"></div></section>'
        + '<section class="isec ifeel"><div class="feel-q"><img class="feel-ray" src="img/rays-left-yellow.svg" alt=""><h4 class="ititle">'+bi(C.feelAsk.en, C.feelAsk.es)+'</h4><img class="feel-ray" src="img/rays-right-yellow.svg" alt=""></div>'+feelFaces('start')+'</section>'
        + '<section class="isec ical" id="iDate" data-act="date"><div class="qrow"><div class="date-ask"><img class="date-girl" src="img/illo-date-girl.png" alt=""><span class="date-bub">'+bi('What is the date?', '¿Cuál es la fecha de hoy?')+'</span></div><h4 class="ititle date-txt">'+bi('What is the date?', '¿Cuál es la fecha de hoy?')+'</h4>'
        +   '<div class="dval"><b><span class="f f1" data-s="1">'+esc(D.weekday)+',</span><span class="f2"><span class="f" data-s="2">'+esc(D.month)+'</span> <span class="f" data-s="3">'+D.day+',</span> <span class="f" data-s="4">'+D.year+'</span></span></b>'
        +   '<i><span class="f" data-s="1">'+esc(D.weekdayEs)+',</span> <span class="f" data-s="3">'+D.day+'</span> <span class="f" data-s="2">de '+esc(D.monthEs)+'</span> <span class="f" data-s="4">de '+D.year+'</span></i></div></div>' + monthGrid() + '</section>'
        + '</div>';
    },
    // Today we will (Dec 10): parts 1–5 and 6–9 side by side; each row is the number, the title on the left and its
    // picture on the right. Number circles are filled for parts already reached (1 and 2 always), empty for the parts
    // still to come, and the part on the board right now has a yellow ring.
    today: function(){
      function row(p){ var b = boxById(p.box); return '<div class="prow" data-box="'+p.box+'" style="--pc:var(--c2);--pcl:var(--c2l)"><span class="pn">'+b.n+'</span>'
        + bi(b.title, b.es)+(p.art ? '<img class="p-art" src="'+esc(p.art)+'" alt="">' : ICON[p.icon])+'</div>'; }
      var a = C.plan.filter(function(p){ return boxById(p.box).n <= 5; }), z = C.plan.filter(function(p){ return boxById(p.box).n > 5; });
      return '<div class="today"><div class="td-plan td-cols"><div class="td-col">'+a.map(row).join('')+'</div><div class="td-col">'+z.map(row).join('')+'</div></div></div>';
    },
    // Brain Break (Dec 11): one view at a time (data-phase): the grid of three moods (grid, and pick while the
    // highlight hops), the activity (act), "How do you feel now?" (check), "You are ready to learn!" (ready).
    ready: function(){
      return '<div class="bb" id="bb" data-phase="grid"><div class="bb-grid">'
        + C.bbMoods.map(function(m, i){ var b = bbById(m.bb); return '<button class="bbt bbm" type="button" data-act="bbmood" data-m="'+m.id+'"><span class="k">'+(i+1)+'</span>'
            + '<span class="bbm-face">'+(m.img ? '<img src="'+esc(m.img)+'" alt="">' : (EMO[m.id] || ''))+'</span>'+bi(m.en, m.es, 'bbm-mood')+'<span class="bbm-arrow">↓</span>'+bi(b.en, b.es, 'bbm-act')+'</button>'; }).join('')
        + '</div><div class="bb-one" id="bbOne"></div>'
        + '<div class="bb-check"><h4 class="ititle">'+bi(C.feelAskClose.en, C.feelAskClose.es)+'</h4><div class="faces">'
        +   C.bbCheck.map(function(f, i){ return '<button type="button" class="face" data-act="bbfeel" data-f="'+f.id+'"><span class="minus" data-act="bbfeelminus" data-f="'+f.id+'" aria-label="One less">−</span><span class="cnt"></span>'
              + feelArt(f.id)+bi(f.en, f.es)+'<span class="k">'+(i+1)+'</span></button>'; }).join('')
        +   '<div class="ftotal"><b id="bbFeelN">0</b>'+bi('answered', 'respondieron')+'</div></div></div>'
        + '<div class="bb-ready"><img src="'+esc(C.bbReady.img)+'" alt="">'+bi(C.bbReady.en, C.bbReady.es, 'bb-ready-t')+'</div>'
        + '</div>';
    },
    move: function(){
      return '<div class="mv" id="mv" data-phase="intro">'
        + '<div class="mv-list"><div class="mv-h" id="mvH"></div><div class="mv-places">'
        + C.places.map(function(p, i){ return '<div class="mvp" data-i="'+i+'" style="--pc:'+p.color+'">'+media(p.img, p.landmark, p.color)
            + '<div class="mvp-t"><b class="lm">'+esc(p.landmark)+'</b><span class="hlp">'+bi(p.helper, p.helperEs)+'</span></div></div>'; }).join('')
        + '</div></div>'
        + '<div class="mv-game"><div class="mv-wheel"><div class="wheel-box"><img class="mv-ray mv-ray-w" src="img/rays-left-yellow.svg" alt=""><div class="wheel" id="wheel">'+wheelSVG()+'</div><div class="pointer"></div>'
        + '<button class="hub" type="button" data-act="spin">'+bi('SPIN', 'GIRA')+'</button></div></div>'
        // Whole board (Dec 1): the three friends moving under a "Let's move!" bubble, with accent rays, above the place's move.
        // In the open card this wrapper drops out of the layout and the friends are hidden (photo card + Pep there).
        + '<div class="mv-side"><div class="mv-kids" aria-hidden="true">'
        +   '<div class="mv-say"><img class="mv-ray mv-ray-sl" src="img/rays-left-yellow.svg" alt="">'+bi("Let\u2019s move!", '\u00a1Vamos a movernos!')+'<img class="mv-ray mv-ray-sr" src="img/rays-right-yellow.svg" alt=""></div>'
        +   '<div class="mv-trio"><img class="mv-grass" src="img/grass-strip.svg" alt=""><img class="mv-trio-img" src="img/move-trio.png" alt=""><img class="mv-ray mv-ray-k1" src="img/rays-left-yellow.svg" alt=""><img class="mv-ray mv-ray-k2" src="img/rays-right-yellow.svg" alt=""></div>'
        + '</div><div class="mv-now" id="mvNow"></div></div></div>'
        + '<div class="mv-bella mv-pep" id="mvBella" data-s=""><span class="cheer-b"></span><img src="img/move-pep.png" alt=""></div>'
        + '</div>';
    },
    // Learn with Pep (Dec 7: the Word wall and Letters boxes in one step): part 1 the Power Words, part 2 the letters.
    // Each part is a vertical list on the left and the highlighted item as a big card on the right; one part shows at a time.
    pep: function(){
      return '<div class="lwp" id="lwp" data-part="words"><div class="lwp-tabs">'
        +   '<button type="button" class="lwp-tab" data-act="peppart" data-part="words"><span class="n">1</span>'+bi('Power Words', 'Palabras clave')+'</button>'
        +   '<span class="lwp-arrow">→</span>'
        +   '<button type="button" class="lwp-tab" data-act="peppart" data-part="letters"><span class="n">2</span>'+bi('Letters', 'Letras')+'</button></div>'
        + '<div class="lwp-parts">'
        + '<div class="wl lwp-words" id="wall"><ol class="wl-list">'
        + C.words.map(function(w, i){ return '<li data-act="word" data-i="'+i+'"><span class="n">'+(i+1)+'</span>'+bi(w.en, w.es)+'</li>'; }).join('')
        + '</ol><div class="wl-card" id="wallCard"></div></div>'
        + '<div class="wl ltr-wl lwp-letters" id="ltrs"><ol class="wl-list">'
        + C.letters.map(function(l, i){ return '<li data-act="letter" data-i="'+i+'" style="--lc:'+l.color+'"><b class="L">'+l.L+'<span>'+l.L.toLowerCase()+'</span></b></li>'; }).join('')   // letters only (no words) on the letter cards
        + '</ol><div class="wl-card" id="ltrCard"></div></div>'
        + '</div></div>';
    },
    // Make Sentences (Dec 7, from the Nov 10 board): the level's frame on top, the helper word bank below
    sent: function(){
      return '<div class="snt" id="snt" data-bank="words"><div class="snt-lvls">'
        + [1,2,3].map(function(n){ var L = C.sentences.levels[n]; return '<button type="button" class="snt-lvl" data-act="sentlevel" data-l="'+n+'">'+bi(L.tag, L.tagEs)+'</button>'; }).join('')
        + '</div><div class="snt-frame" id="sntFrame"></div>'
        // one word bank per list (Dec 11: Power Words for Level 1, helpers for Levels 2–3); only the level's bank shows
        // the bank is the measured box; the grid inside it holds the squares (Dec 11: 2 × 2 for four, 2 over 3 for five)
        + ['words', 'bank'].map(function(k){ return '<div class="snt-bank" data-bank="'+k+'"><div class="snt-grid" data-n="'+C.sentences[k].length+'">'
            + C.sentences[k].map(function(w){ return '<button type="button" class="snt-w" data-act="sentpick" data-id="'+w.id+'">'+media(w.img, w.en)+bi(w.en, w.es)+'</button>'; }).join('')
            + '</div></div>'; }).join('')
        + '<div class="snt-modes">'+esc(C.sentences.modes)+'</div></div>';
    },
    // Closing (Dec 11): a review of the day's content. The title under the board's yellow rays; the Power Words on the left
    // half (English | Spanish rows), the letter sounds on the right half (a tile per letter in its fixed colour, the
    // sound below); a "Lesson complete!" banner. No pictures. (Exit ticket, feelings check-out and angel moment are off.)
    close: function(){
      var K = C.closing;
      var speaker = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
      var check = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12.5l4 4 8-9"/></svg>';
      function rays(inner, cls){ return '<div class="'+cls+'"><img class="rv-ray" src="img/rays-left-yellow.svg" alt="">'+inner+'<img class="rv-ray" src="img/rays-right-yellow.svg" alt=""></div>'; }
      return '<div class="rv" id="cls">'
        + rays('<h4 class="rv-h">'+bi(K.learned, K.learnedEs)+'</h4>', 'rv-top')
        + '<div class="rv-cols">'
        +   '<section class="rv-col rv-words"><div class="rv-band">'+ICON.book+bi('Power Words', 'Palabras clave')+'</div><ol class="rv-list">'
        +     C.words.map(function(w){ return '<li><b class="rv-en">'+esc(w.en)+'</b><span class="rv-bar" aria-hidden="true"></span><i class="rv-es">'+esc(w.es)+'</i></li>'; }).join('')
        +   '</ol></section>'
        +   '<section class="rv-col rv-snd"><div class="rv-band">'+speaker+bi('Sounds', 'Sonidos')+'</div><div class="rv-tiles">'
        +     C.letters.map(function(l){ return '<div class="rv-tile" style="--lc:'+l.color+'"><b class="L">'+l.L+l.L.toLowerCase()+'</b><span class="rv-s">/'+l.L.toLowerCase()+'/</span></div>'; }).join('')
        +   '</div></section>'
        + '</div>'
        + rays('<div class="rv-pill"><span class="rv-check">'+check+'</span>'+bi('Lesson complete!', '¡Lección completa!')+'</div>', 'rv-done')
        + '</div>';
    },
    read: function(){
      return '<div class="rd"><div class="cover-ph" id="rdCover"></div><div class="rd-side"><div class="start" id="rdStart"></div><div class="lvls">'
        + [1,2,3].map(function(n){ return '<button class="lvl" type="button" data-act="level" data-l="'+n+'">'+bi(C.readers[n].label, C.readers[n].labelEs)+'</button>'; }).join('')
        + '</div></div></div><div class="rd-big"><div class="spread" id="spread"></div><div class="rd-bar"><span class="pill" id="rdLvl"></span><span id="rdPage"></span><span class="pill">'+bi('← → turn the page', '← → pasa la página')+'</span></div></div>';
    },
    comp: function(){ return '<div class="cp" id="cp"></div>'; }
  };

  // ---------- build the board ----------
  var boardEl = $('#board');
  boardEl.innerHTML = BOXES.map(function(b){
    return '<article class="panel'+(b.span>1?' span'+b.span:'')+'" data-step="'+b.n+'" data-box="'+b.id+'" style="--c:var(--'+b.color+');--cl:var(--'+b.color+'l)">'
      + CHECK(b.color) + '<div class="head"><div class="num">'+b.n+'</div><div class="ttl"><b>'+esc(b.title)+'</b><i>'+esc(b.es)+'</i></div></div>'
      + '<div class="body">'+BODY[b.id]()+'</div></article>';
  }).join('');
  $('#list').innerHTML = BOXES.map(function(b){
    return '<li data-step="'+b.n+'"><span class="box"><span>'+b.n+'</span><svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="lbl"><b>'+esc(b.title)+'</b><i>'+esc(b.es)+'</i></span></li>';
  }).join('');
  // Lesson bar (Dec 8): replaces the Lesson flow column on the right. One track in the boxes' colours across the top of
  // the board, a labeled stop per part; tapping a stop does what the Lesson page's bar does (goPart).
  $('#lbStops').innerHTML = BOXES.map(function(b){
    return '<li data-step="'+b.n+'" style="--c:var(--'+b.color+')"><button type="button" aria-label="Go to part '+b.n+', '+esc(b.title)+'"><span class="lb-pt"></span><span class="lb-l"><b><em>'+b.n+'</em>'+esc(b.title)+'</b><i>'+esc(b.es)+'</i></span></button></li>';
  }).join('');
  var stops = $$('#lbStops li');
  // stops are as wide as their labels need, so place the colours and the big dot at each stop's real centre
  function lbCentres(){ var W = $('#lbStops').offsetWidth || 1; return stops.map(function(li){ return (li.offsetLeft + li.offsetWidth/2)/W*100; }); }
  function placeBar(){ var c = lbCentres(), fin = state.cur > LAST, at = fin ? 100 : c[state.cur-1], cb = boxAt(Math.min(state.cur, LAST));
    $('.lb-track').style.backgroundImage = 'linear-gradient(90deg, '+BOXES.map(function(b, i){ return 'var(--'+b.color+') '+c[i].toFixed(1)+'%'; }).join(', ')+')';
    $('#lbRest').style.left = at+'%'; $('#lbDot').style.left = at+'%'; $('#lbDot').style.setProperty('--c', 'var(--'+(cb ? cb.color : 'c2')+')'); }
  addEventListener('resize', function(){ placeBar(); }); if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ placeBar(); });
  $('#eyebrow').innerHTML = '<b>'+esc(C.unit.eyebrow.split(' · ')[0])+'</b> · '+esc(C.unit.eyebrow.split(' · ')[1]||'');
  $('#title').innerHTML = bi(C.unit.title, C.unit.titleEs);
  $('#asideSub').textContent = C.unit.title+' · '+C.site;
  $('#footL').innerHTML = '<b>'+esc(C.site)+'</b> &nbsp;•&nbsp; '+esc(C.unit.eyebrow)+' &nbsp;•&nbsp; DREAMS';
  $('#footR').textContent = D.weekday+', '+D.long;
  var panels = $$('.panel', boardEl), items = $$('#list li');
  // Board overview art (Dec 1, illustrated overview): decorative characters on the small cards only. One pattern
  // (.ov-art: absolutely placed, contain, no pointer events, alt=""); each card's CSS reserves real space for it.
  // Hidden while a box is open.
  (function(){
    function art(sel, cls, src, first){ var host = $(sel, boardEl); if(!host) return; var im = document.createElement('img');
      im.className = 'ov-art '+cls; im.src = src; im.alt = ''; im.setAttribute('aria-hidden', 'true'); im.draggable = false;
      if(first) host.insertBefore(im, host.firstChild); else host.appendChild(im); }
    // Today: Pep, Lily and Bella saying hi over the top of the card, hands resting on the edge, with accent rays
    art('.panel[data-box="intro"] .head', 'ov-hi-ray ov-hi-r1', 'img/rays-left-white.svg');
    art('.panel[data-box="intro"] .head', 'ov-hi ov-hi-pep', 'img/hi-pep.png');
    art('.panel[data-box="intro"] .head', 'ov-hi ov-hi-lily', 'img/hi-lily.png');
    art('.panel[data-box="intro"] .head', 'ov-hi ov-hi-bella', 'img/hi-bella.png');
    art('.panel[data-box="intro"] .head', 'ov-hi-ray ov-hi-r2', 'img/rays-right-white.svg');

    art('#wall', 'ov-wall-pep', 'img/ov-pep-turn.png');   // no speech bubble on the whole board; the open card has it
    art('.panel[data-box="read"] .body', 'ov-read-cloud', 'img/ov-trio-cloud.png');   // the friends reading on a cloud
    art('.panel[data-box="comp"] .body', 'ov-comp-pep', 'img/ov-pep-think.png');   // beside #cp, which is redrawn on every change
  })();
  var finale = $('#finale'), notes = $('#notes');

  // ---------- render ----------
  // Date: filled in piece by piece (1 weekday · 2 month · 3 day · 4 year). Pieces that appear together come in one after another.
  function renderDate(){
    var st = state.dateStep|0, el = $('#iDate'), prev = +(el.dataset.step||0);
    el.classList.toggle('wk-on', st>=1); el.classList.toggle('mo-on', st>=2); el.classList.toggle('day-on', st>=3); el.classList.toggle('shown', st>=4);
    $$('.f[data-s]', el).forEach(function(f){ var k = +f.dataset.s, on = k<=st;
      f.style.transitionDelay = on && !f.classList.contains('on') ? Math.max(0, k-prev-1)*0.35+'s' : '0s'; f.classList.toggle('on', on); });
    el.dataset.step = st;
  }
  var lastAtt = '', lastNames = [];
  function renderIntro(){
    renderDate();
    $('#intro').dataset.part = state.introPart || 'attend';
    var names = Array.isArray(state.names) ? state.names : [];
    var here = Math.max(0, state.here|0), total = Math.max(here, state.total|0), key = here+'/'+total+'|'+names.join('\u0001');
    if(key===lastAtt) return;
    var grew = lastAtt && here > +lastAtt.split('/')[0];
    // Names (sent by the iPad as each child is marked here) are written onto the list; with no names, person icons.
    $('#intro').classList.toggle('named', names.length > 0);
    // Dec 14: every name is drawn in a box only as wide as the longest name, and fitNames picks the number of columns
    // that makes the names biggest in the space the list has (22 children: 4 columns on the open box).
    var list = $('#alist'), vw = Math.min(300, 10 + 21*names.reduce(function(m, n){ return Math.max(m, n.length); }, 3));
    list.dataset.n = names.length; list.dataset.vw = vw;
    list.innerHTML = names.map(function(n){
      var isNew = lastAtt !== '' && lastNames.indexOf(n) < 0, long = n.length > 13;
      return '<li'+(isNew?' class="draw"':'')+'><svg viewBox="0 0 '+vw+' 46" preserveAspectRatio="xMinYMid meet" aria-label="'+esc(n)+'"><text x="4" y="35"'+(long?' textLength="'+(vw-10)+'" lengthAdjust="spacingAndGlyphs"':'')+'>'+esc(n)+'</text></svg></li>';
    }).join('');
    lastNames = names.slice();
    fitNames();
    $('#att').innerHTML = '';   // Dec 14: no person icons (22 grey figures crowded the box before anyone was marked)
    $('#attN').innerHTML = '<span class="big'+(grew?' pop':'')+'">'+here+'</span>'+bi(here===1?'student is here':'students are here', here===1?'el estudiante que está aquí':'los estudiantes que están aquí');
    lastAtt = key;
  }
  function fitNames(){ var list = $('#alist'); if(!list) return;
    if(!list._ro && window.ResizeObserver){ list._ro = new ResizeObserver(fitNames); list._ro.observe(list); }   // refit when the box opens or closes
    var n = +list.dataset.n || 0, vw = +list.dataset.vw || 300;
    if(!n){ list.style.gridTemplateRows = ''; return; }
    var W = list.clientWidth, H = list.clientHeight, gap = 14, best = 1, bs = 0;
    if(!W || !H) return;
    for(var c = 1; c <= 6; c++){ var rows = Math.ceil(n/c), sc = Math.min((W - gap*(c-1))/c/vw, H/rows/46); if(sc > bs*1.02){ bs = sc; best = c; } }
    list.style.gridTemplateRows = 'repeat('+Math.ceil(n/best)+', minmax(0, 1fr))'; }
  function renderToday(){
    $$('.prow').forEach(function(r){ var n = boxById(r.dataset.box).n; r.classList.toggle('done', n<=2 || n<=state.cur); r.classList.toggle('now', n===state.cur); });
  }
  var lastBB = null;
  function bbById(id){ return C.brainBreaks.filter(function(x){ return x.id===id; })[0] || null; }
  function renderReady(){
    var f = state.bbf, b = bbById(state.bb), el = $('#bb');
    el.dataset.phase = (f.phase === 'act' || f.phase === 'chosen') && !b ? 'grid' : f.phase;
    $$('.bbm').forEach(function(x){ x.classList.toggle('on', f.phase!=='pick' && x.dataset.m===f.mood); x.classList.toggle('off', f.phase==='chosen' && x.dataset.m!==f.mood); });
    $$('.bb-check .face').forEach(function(x){ var n = f.feel[x.dataset.f]|0, c = x.querySelector('.cnt'); c.textContent = n; c.classList.toggle('show', n>0); });
    var tot = 0; for(var k in f.feel) tot += f.feel[k]|0; $('#bbFeelN').textContent = tot;
    if(lastBB===(b&&b.id)) return; lastBB = b && b.id;
    $('#bbOne').innerHTML = b ? bbScene(b)+'<div class="bb-side">'+bi(b.en, b.es, 'bb-ttl')
      + (b.how ? '<span class="pill bb-how">'+bi(b.how, b.howEs)+'</span>' : '')
      + '<span class="pill">'+bi(b.time, b.timeEs)+'</span>'+bi('Seated or standing', 'Sentado o de pie', 'bb-seat')+'</div>' : '';
  }
  // The first pick (Dec 11): the same rule as lib/brainbreak.ts firstPick. Excited = excited + mad, Tired = sad,
  // Calm = calm + happy; the biggest wins, ties go Excited, then Tired, then Calm; no answers: Calm.
  function bbFirst(){ var s = state.feel.start || {}, n = function(k){ return Math.max(0, +(s[k]||0)); };
    var c = {excited:n('excited')+n('mad'), tired:n('sad'), calm:n('calm')+n('happy')}, best = 'excited';
    if(!(c.excited + c.tired + c.calm)) return 'calm';
    ['tired', 'calm'].forEach(function(m){ if(c[m] > c[best]) best = m; }); return best; }
  var bbTimer = null;
  function bbStart(mood, auto){ var m = C.bbMoods.filter(function(x){ return x.id===mood; })[0]; if(!m) return;
    var f = state.bbf; f.mood = m.id; f.auto = !!auto; f.feel = {happy:0, sad:0, mad:0, calm:0}; state.bb = m.bb; f.phase = 'chosen'; renderReady(); save(); }
  // Start (Dec 11): the teacher moves from the frozen, highlighted card to the activity's screen
  function bbGo(){ if(state.bbf.phase!=='chosen' || !state.bb) return; state.bbf.phase = 'act'; renderReady(); save(); }
  function bbUnhot(){ $$('.bbm').forEach(function(x){ x.classList.toggle('hot', false); }); }
  // The pick animation: the highlight hops around the three tiles, slowing down, and lands on the data's pick.
  function bbAuto(){ if(bbTimer) return; var target = bbFirst(), tiles = $$('.bbm'), ids = tiles.map(function(x){ return x.dataset.m; });
    var end = ids.indexOf(target), hops = 9 + end, i = 0, delay = 90;
    state.bbf.phase = 'pick'; state.bbf.mood = null; state.bb = null; renderReady(); save();
    (function hop(){ tiles.forEach(function(x, k){ x.classList.toggle('hot', k === i % 3); });
      if(i >= hops){ bbTimer = setTimeout(function(){ bbTimer = null; bbUnhot(); bbStart(target, true); }, 900); return; }
      i++; delay = Math.round(delay * 1.18); bbTimer = setTimeout(hop, delay); })(); }
  function bbChoose(mood){ if(bbTimer){ clearTimeout(bbTimer); bbTimer = null; bbUnhot(); } bbStart(mood, false); }
  function bbDone(){ if(state.bbf.phase!=='act') return; state.bbf.rounds++; state.bbf.phase = 'check'; renderReady(); save(); }
  function bbFeel(id, d){ var f = state.bbf.feel; if(!(id in f)) return; f[id] = Math.max(0, (f[id]|0) + (d||1)); renderReady(); save(); }
  function bbAgain(){ state.bbf.phase = 'grid'; state.bbf.mood = null; state.bb = null; renderReady(); save(); }
  function bbFinish(){ state.bbf.phase = 'ready'; renderReady(); save(); }
  function bbReset(){ if(bbTimer){ clearTimeout(bbTimer); bbTimer = null; } state.bbf = freshBbf(); state.bb = null; renderReady(); save(); }
  // Brain Break scene: the Nov 10 illustrated kids, still. Steps shown as numbered cards 1 → 2 (one row standing, one
  // seated), like the Nov 10 exercise cards; Calm Breathing is one picture. Without art, the photo card as before.
  function bbScene(b){
    if(b.frames) return '<div class="bb-scene steps">'+b.frames.map(function(set){ return '<div class="bb-steps">'+set.slice(0, 2).map(function(f, i){
      return '<div class="bb-step"><span class="bb-n">'+(i+1)+'</span><img src="'+esc(f)+'" alt=""></div>'; }).join('<span class="bb-arrow">→</span>')+'</div>'; }).join('')+'</div>';
    if(b.placeholder) return '<div class="bb-scene"><div class="bb-ph">'+bi(b.en, b.es)+'<small>Art coming soon</small></div></div>';   // Dec 11: media to come
    if(b.arts) return '<div class="bb-scene">'+b.arts.map(function(a){ return '<img class="bb-art" src="'+esc(a)+'" alt="">'; }).join('')+'</div>';
    if(b.art) return '<div class="bb-scene'+(b.wide ? ' wide' : '')+'"><img class="bb-art" src="'+esc(b.art)+'" alt="'+esc(b.en)+'"></div>';
    return '<img class="bb-card" src="'+esc(b.img)+'" alt="'+esc(b.en)+'">';
  }
  var lastNow = null, wheelRot = null;
  function renderMove(){
    var g = state.game, mv = $('#mv'), wheel = $('#wheel');
    mv.dataset.phase = g.phase;
    $('#mvH').innerHTML = bi(C.game.title, C.game.titleEs);
    $$('.mvp').forEach(function(el){ el.classList.toggle('on', g.phase==='play' && +el.dataset.i===g.place); });
    if(wheelRot!==g.rot){
      if(wheelRot===null){ wheel.style.transition = 'none'; }
      else wheel.style.transition = g.spinning ? 'transform '+SPIN_MS+'ms cubic-bezier(.12,.75,.2,1)' : 'transform .9s cubic-bezier(.3,.9,.3,1)';
      wheel.style.transform = 'rotate('+g.rot+'deg)';
      if(wheelRot===null){ void wheel.offsetWidth; wheel.style.transition = ''; }
      wheelRot = g.rot;
    }
    // Keep each place's icon and name upright while the wheel is still (they turn with it while it spins)
    if(!g.spinning) $$('#wheel .wl-up').forEach(function(el){
      var want = -(+el.dataset.c + g.rot), prev = el.dataset.a!=null ? +el.dataset.a : want;
      want = prev + ((((want - prev) % 360) + 540) % 360 - 180);
      el.dataset.a = want; el.style.transform = 'rotate('+want.toFixed(1)+'deg)';
    });
    mv.classList.toggle('spinning', !!g.spinning);
    var bel = $('#mvBella'), bs = g.phase==='play' && !g.spinning && g.place!=null && g.signal==='go' ? 'go' : '';
    if(bel.dataset.s!==bs){ bel.dataset.s = bs; bel.querySelector('.cheer-b').innerHTML = bs==='go' ? bi('GO!', '¡VAMOS!') : ''; }
    bel.dataset.phase = g.phase;   // Pep (Dec 1) stays in the corner through the game; the GO bubble shows on GO
    var key = [g.spinning, g.place, g.signal].join('|');
    if(key===lastNow) return; lastNow = key;
    var now = $('#mvNow'), p = g.place!=null ? C.places[g.place] : null;
    if(g.spinning){ now.innerHTML = '<div class="now-wait spin">'+bi('Where will we go?', '¿Adónde vamos?')+'</div>'; return; }
    if(!p){ now.innerHTML = '<div class="now-wait">'+bi('Spin the wheel!', '¡Gira la rueda!')+'</div>'; return; }
    now.innerHTML = '<div class="now" style="--pc:'+p.color+'">'
      + '<div class="now-pic">'+media(p.img, p.landmark, p.color)+'</div>'
      + '<div class="now-txt"><div class="now-lm"><b>'+esc(p.landmark)+'</b></div>'
      +   bi(p.goEn, '', 'now-go')
      +   '<div class="now-move">'+bi(p.move, '', 'mv-m')+bi(p.how, '', 'mv-how')+'</div></div>'
      + '<div class="cuebar">'+C.cues.map(function(c){ return '<span class="cue '+c.id+(g.signal===c.id?' on':'')+'"><i></i>'+bi(c.en, '')+'</span>'; }).join('')+'</div>'
      + (g.signal==='stop' ? '<div class="stopov"><img class="stop-bella" src="img/illo-bella-stopsign.png" alt="Stop!"><div class="freeze">'+bi('Freeze!', '')+'<span class="cd"><em>3</em><em>2</em><em>1</em></span></div></div>' : '')
      + '</div>';
  }
  var lastWall = null, lastLtr = null;
  function speakBtn(text){ return '<button class="speak" type="button" data-act="say" data-say="'+esc(text)+'" aria-label="Say '+esc(text)+'">'+SPEAKER+bi('Listen', 'Escucha')+'</button>'; }
  function renderWall(){
    var i = clampI(state.word, C.words.length), w = C.words[i];
    $$('#wall .wl-list li').forEach(function(li){ var k = +li.dataset.i; li.classList.toggle('on', k===i); li.classList.toggle('seen', k<i); });
    if(lastWall===i) return; lastWall = i;
    $('#wallCard').innerHTML = '<div class="wc">'+media(w.img, w.en)+bi(w.en, w.es, 'wc-w')+'<img class="wc-pep" src="img/illo-pep-turn.png" alt="Your turn! ¡Tu turno!"></div>';   // Pep leads (Dec 1)
  }
  function renderLetters(){
    var i = clampI(state.letter, C.letters.length), l = C.letters[i];
    $$('#ltrs .wl-list li').forEach(function(li){ var k = +li.dataset.i; li.classList.toggle('on', k===i); li.classList.toggle('seen', k<i); });
    if(lastLtr===i) return; lastLtr = i;
    $('#ltrCard').innerHTML = '<div class="wc" style="--lc:'+l.color+'"><b class="L">'+l.L+'<span>'+l.L.toLowerCase()+'</span></b>'+media(l.img, l.word, l.color)+'<img class="wc-bella" src="img/illo-bella-say.png" alt="Say it with me! ¡Dilo conmigo!"></div>';   // no word on the card; no Listen button; Bella leads (Dec 1)
  }
  function renderPep(){ var part = state.pepPart==='letters' ? 'letters' : 'words';
    $('#lwp').dataset.part = part;
    $$('.lwp-tab').forEach(function(t){ t.classList.toggle('on', t.dataset.part===part); t.classList.toggle('seen', part==='letters' && t.dataset.part==='words'); });
    renderWall(); renderLetters(); }
  function feelSum(o){ return C.feelings.reduce(function(a, f){ return a + (o[f.id]|0); }, 0); }
  var lastFeel = {};
  function renderFeel(){
    ['start', 'close'].forEach(function(set){ var t = state.feel[set], was = lastFeel[set] || {};
      $$('.face[data-set="'+set+'"]').forEach(function(b){ var f = b.dataset.f, n = t[f]|0, c = b.querySelector('.cnt');
        c.textContent = n; c.classList.toggle('show', n>0);
        if(was[f]!==undefined && n>was[f]){ c.classList.toggle('bump', false); void c.offsetWidth; c.classList.add('bump'); } });
      $$('[data-total="'+set+'"]').forEach(function(el){ el.textContent = feelSum(t); });
      lastFeel[set] = JSON.parse(JSON.stringify(t)); });
  }
  function sentWord(id, L){ var B = sentBank(L || state.sent.level); for(var i=0;i<B.length;i++) if(B[i].id===id) return B[i]; return null; }
  function sentBank(L){ var lv = C.sentences.levels[L] || C.sentences.levels[1]; return C.sentences[lv.bank || 'bank']; }
  function renderSent(){
    var st = state.sent, L = C.sentences.levels[st.level] ? st.level : 1, lv = C.sentences.levels[L], w = sentWord(st.pick, L);
    $('#snt').dataset.bank = lv.bank || 'bank';
    $$('.snt-lvl').forEach(function(b){ b.classList.toggle('on', +b.dataset.l===L); });
    $$('.snt-w').forEach(function(b){ b.classList.toggle('on', b.dataset.id===st.pick); });
    function cap(s, on){ return on && s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
    function gap(x, es, first){ return x ? '<u class="fill">'+esc(cap(es ? (x[lv.esKey] || x.es) : x.en, first))+'</u>' : '<u class="gap"></u>'; }
    // the frame: the pieces with the chosen word in the blank; a frame that starts with the blank capitalizes the word
    // ("La maestra nos ayuda."). A three-piece frame ends with an open blank the class finishes aloud.
    function line(parts, es){ var out = esc(parts[0]); if(out) out += ' '; out += gap(w, es, !parts[0]);
      for(var i=1;i<parts.length;i++){ var p = parts[i]; out += (p==='.' ? '' : ' ')+esc(p); if(i===1 && parts.length===3) out += ' <u class="gap"></u>'; }
      return out; }
    $('#sntFrame').innerHTML = '<div class="snt-ask">'+bi(C.sentences.ask, C.sentences.askEs)+'</div>'
      + '<div class="snt-line"><b>'+line(lv.en)+'</b><i>'+line(lv.es, true)+'</i></div>';
  }
  function clampI(i, n){ i = +i||0; return Math.max(0, Math.min(n-1, i)); }
  function reader(){ return C.readers[state.level||1]; }
  function renderRead(){
    var L = state.level, r = reader();
    var bk = C.book;
    $('#rdCover').innerHTML = '<img src="'+esc(bk.cover)+'" alt="">'+bi(bk.title, bk.titleEs)+(L?'<span class="lv">'+bi('Level '+L, 'Nivel '+L)+'</span>':'');
    var st = $('#rdStart'), was = st.dataset.l;
    st.className = 'start'+(L?'':' wait');
    st.innerHTML = L ? bi('Start at Level '+L, 'Empezamos en el nivel '+L) : bi('Level set after the quick check', 'El nivel sale de la evaluación');
    if(L && String(L)!==was){ st.classList.add('pop'); }
    st.dataset.l = L||'';
    $$('.lvl').forEach(function(b){ b.classList.toggle('on', +b.dataset.l===L); });
    var pages = r.pages, i = Math.max(0, Math.min(state.page, pages.length-1)); state.page = i;
    if(state.readDone) closedBook(); else showSpread(pages, i, L);
    $('#rdLvl').innerHTML = L ? bi(r.label+' · '+r.kind, r.labelEs+' · '+r.kindEs) : bi('Level 1 (preview) · '+r.kind, 'Nivel 1 (vista previa) · '+r.kindEs);
    $('#rdPage').innerHTML = state.readDone ? bi('Book closed · we finished', 'Libro cerrado · terminamos')
      : pages[i].cover ? bi('Title page', 'Portada')
      : pages[i].end ? bi('The End · '+(i+1)+' of '+pages.length, 'Fin · '+(i+1)+' de '+pages.length)
      : bi('Page '+pages[i].no+' · '+(i+1)+' of '+pages.length, 'Página '+pages[i].no+' · '+(i+1)+' de '+pages.length);
  }
  // One story page per spread: the picture on the left page, the words on the right page.
  function picPage(p){ return '<div class="pg pg-pic">'+media(p.img, p.end || p.cover ? C.book.title : 'Page '+p.no)+(p.time ? '<span class="pg-t">'+bi(p.time, p.time===p.timeEs?'':p.timeEs)+'</span>' : '')+'</div>'; }
  // The last page of every level: "The End" in English, "Fin" in Spanish underneath
  function txtPage(p){ if(p.end) return '<div class="pg pg-text pg-end"><b>'+esc(p.en)+'</b><i>'+esc(p.es)+'</i></div>';
    if(p.cover) return '<div class="pg pg-text pg-end pg-cover"><b>'+esc(p.en)+'</b><i>'+esc(p.es)+'</i>'   // the title page (Dec 11)
      + '<span class="pg-sub">'+bi(p.sub, p.subEs)+'</span><span class="pg-names">'+esc(p.names)+'</span><span class="pill pg-lvl">'+bi(p.lvl, p.lvlEs)+'</span></div>';
    return '<div class="pg pg-text"><div class="pg-txt"><b>'+bigWords(p.en)+'</b><i>'+esc(p.es)+'</i></div>'
      + (p.q ? '<div class="pg-q"><small>'+bi('Talk about it', 'Hablemos')+'</small><b>'+esc(p.q)+'</b><i>'+esc(p.qEs)+'</i></div>' : '')   // kindergarten Level 3 (Dec 11)
      + '<em>'+esc(p.no)+'</em></div>'; }
  // Page turn: going forward, the right page lifts and turns over to the left (its back is the next picture);
  // going back, the left page turns over to the right. The pages underneath are already the new ones.
  var shown = null, flipT = null;
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Finish (Dec 11): the book closes: its cover, alone and centred, with the level, until the teacher opens it again
  function closedBook(){ var sp = $('#spread'); shown = null; clearTimeout(flipT);
    sp.innerHTML = '<div class="closed-book"><img src="'+esc(C.book.cover)+'" alt=""><div class="cb-t">'+bi(C.book.title, C.book.titleEs)+bi('We finished the story!', '¡Terminamos el cuento!', 'cb-done')+'</div></div>'; }
  function readFinish(on){ state.readDone = on !== false; renderRead(); save(); }
  function showSpread(pages, i, L){
    var sp = $('#spread'), key = (L||1)+':'+i, prev = shown; shown = {key:key, L:L||1, i:i};
    if(prev && prev.key===key && sp.children.length) return;
    clearTimeout(flipT); var old = sp.querySelector('.leaf'); if(old) old.remove();
    var p = pages[i], q = prev && prev.L===(L||1) ? pages[prev.i] : null, d = q ? i - prev.i : 0;
    var open = sp.closest('.panel.big');
    if(true){   // Dec 11: always the fade; the 3D page turn below shrank the left page mid-turn, then it popped back
      sp.innerHTML = '<div class="half l in">'+picPage(p)+'</div><div class="half r in">'+txtPage(p)+'</div>';
      fitPages(); return;
    }
    var fwd = d > 0;
    // underneath: the side the leaf will land on keeps the old page until it is covered
    sp.innerHTML = '<div class="half l">'+picPage(fwd ? q : p)+'</div><div class="half r">'+txtPage(fwd ? p : q)+'</div>'
      + '<div class="leaf '+(fwd?'fwd':'back')+'"><div class="face f">'+(fwd ? txtPage(q) : picPage(q))+'</div><div class="face b">'+(fwd ? picPage(p) : txtPage(p))+'</div></div>';
    fitNow();
    var leaf = sp.querySelector('.leaf');
    void leaf.offsetWidth; leaf.classList.add('go');
    flipT = setTimeout(function(){
      sp.innerHTML = '<div class="half l">'+picPage(p)+'</div><div class="half r">'+txtPage(p)+'</div>'; fitNow();
    }, 760);
  }
  // Shrink a page's text until the page fits (long Level 3 pages), never below 55%.
  // Runs again after the box finishes opening, since a closed box has no height to measure.
  var fitTimer = null;
  function fitPages(){
    clearTimeout(fitTimer); fitTimer = setTimeout(fitNow, 700); fitNow();
  }
  function fitNow(){
    $$('#spread .pg').forEach(function(p){ if(!p.clientHeight) return; var f = 1; p.style.setProperty('--fs', f);
      while(f > .55 && p.scrollHeight > p.clientHeight + 1){ f -= .05; p.style.setProperty('--fs', f.toFixed(2)); } });
  }
  window.addEventListener('resize', fitPages);
  // English story text with the five unit words in bold blue, as in the printed reader
  var BIG_RE = new RegExp('\\b('+C.bigWords.join('|')+')\\b', 'gi');
  function bigWords(t){ return esc(t).replace(BIG_RE, '<span class="b5">$1</span>'); }
  // ---------- Box 8: comprehension (Dec 1 class packet) ----------
  // Primary activity at every level: put the three story cards in order (First B, Next C, Last A).
  // The cards sit in the pool as A, B, C (the packet's letters; keys 1–3).
  var CP = C.comp, NCLS = {2:'two', 3:'three', 4:'four', 5:'five'};
  function seqCards(){ return CP.cards.map(function(c, k){ return {k:k, id:c.id, en:c.en, es:c.es, img:c.img, help:c.help}; }); }
  function ensureShuffle(){
    var want = CP.pool.map(function(id){ for(var k=0;k<CP.cards.length;k++) if(CP.cards[k].id===id) return k; return 0; });
    if(state.seq.shuffle.join()!==want.join()) state.seq = {placed:[], checked:false, shuffle:want};
    return want;
  }
  function slotName(k){ var sl = CP.slots[k] || CP.slots[CP.slots.length-1]; return bi(sl.en, sl.es); }
  function cardText(c){ return c.help ? '<span class="bi"><b>'+esc(c.en).replace('help', '<span class="b5">help</span>')+'</b><i>'+esc(c.es)+'</i></span>' : bi(c.en, c.es); }
  function compLevel(){ return state.level || 1; }
  function compHead(title, titleEs, right){
    return '<div class="cp-head">'+bi(title, titleEs, 'cp-q')+'<span class="cp-tag">'+(right||'')+'</span></div>';
  }
  function renderComp(){ if(state.comp.part==='follow') renderFollow(); else renderOrder(); }
  function renderOrder(){
    var cards = seqCards(), n = cards.length, sh = ensureShuffle(), placed = state.seq.placed, chk = state.seq.checked;
    function card(c, pos){ return '<div class="scard" data-act="seq" data-k="'+c.k+'"><span class="k">'+c.id+'</span>'+media(c.img, 'Picture')+cardText(c)+'</div>'; }
    var right = 0;
    var slots = cards.map(function(_, s){ var pk = placed[s], cls = '';
      if(chk && pk!=null){ cls = pk===s ? ' ok' : ' no'; if(pk===s) right++; }
      return '<div class="slot'+cls+'">'+slotName(s)+'<div class="well" data-act="unplace" data-s="'+s+'">'+(pk!=null?card(cards[pk]):'')+'</div></div>'; }).join('<span class="cp-arrow">→</span>');
    var pool = sh.map(function(k){ var c = cards[k]; return card(c).replace('class="scard"', 'class="scard'+(placed.indexOf(k)>=0?' used':'')+'"'); }).join('');
    var L = state.level, tag = L ? bi(CP.levels[L].tag, CP.levels[L].tagEs) : '';
    $('#cp').innerHTML = compHead(CP.title, CP.titleEs, '<b class="cp-story">'+esc(CP.story)+'</b>'+tag)
      + '<div class="slots" style="--n:'+n+'">'+slots+'</div><div class="pool" style="--n:'+n+'">'+pool+'</div>'
      + '<div class="cp-foot">'+(chk ? '<span class="res">'+bi(right+' of '+n+' in order', right+' de '+n+' en orden')+'</span>' : bi('What happened first, next and last?', '¿Qué pasó primero, después y al final?'))+'</div>';
  }
  function byId(list, id){ for(var i=0;i<list.length;i++) if(list[i].id===id) return list[i]; return null; }
  function blank(x, es){ return x ? '<u class="fill">'+esc(es ? x.es : x.en)+'</u>' : '<u class="gap"></u>'; }
  function pickCard(kind, x, chosen, right){
    var cls = 'pk'+(chosen?' on':'')+(state.comp.checked && chosen ? (right ? ' ok' : ' no') : '');
    return '<button type="button" class="'+cls+'" data-act="'+kind+'" data-id="'+x.id+'">'+(x.key?'<span class="k">'+x.key+'</span>':'')+placeImg(x)+bi(x.en, x.es)+'</button>';
  }
  // Level 1 only: “Thank you, ___ / Gracias, ___” filled with the helper the class chose
  function thanks(){
    var who = byId(CP.helpers, state.comp.who);
    return '<div class="cp-thanks">'+'<span class="bi"><b>Thank you, '+blank(who)+'.</b><i>Gracias, '+blank(who, true)+'.</i></span></div>';
  }
  // one numbered, labelled step of the follow-up (its own panel on the board)
  function step(n, en, es, body, kind, tag){
    return '<section class="cp-step '+kind+'"><div class="cp-sh"><span class="n">'+n+'</span>'+bi(en, es)+(tag ? '<span class="cp-opt">'+esc(tag)+'</span>' : '')+'</div>'+body+'</section>';
  }
  // places reuse the reader's photos; `pos` frames the part that shows the place (the bus stop shares the street sweeper's photo)
  function placeImg(p){ return '<img class="media" src="'+esc(p.img)+'" alt="'+esc(p.en)+'"'+(p.pos ? ' style="object-position:'+esc(p.pos)+'"' : '')+'>'; }
  // Which optional extension shows: Level 2 has the place order only; Level 3 has the place order and how two helpers
  // helped differently (the teacher picks one; `ext: true` from older iPads means the helpers one).
  function extKind(){ var c = state.comp, L = compLevel(); if(!c.ext || L===1) return null;
    if(L===2) return 'order'; return c.ext==='order' ? 'order' : 'helpers'; }
  function renderFollow(){
    var L = compLevel(), lv = CP.levels[L], c = state.comp, out = '', kind = extKind(), lv2 = CP.levels[2];
    var whoCards = CP.helpers.map(function(h){ return pickCard('who', h, c.who===h.id, h.id===CP.found); }).join('');
    out += compHead(lv.title, lv.titleEs, bi(lv.tag, lv.tagEs)+(lv.sub ? '<b class="cp-sub">'+esc(lv.sub)+'</b>' : ''));
    if(L===1){
      out += '<div class="cp-picks two">'+whoCards+'</div>' + thanks() + '<div class="cp-modes">'+esc(CP.modes)+'</div>';
    } else {
      var who = byId(CP.helpers, c.who), where = byId(CP.places, c.where);
      var whereCards = CP.places.map(function(p){ return pickCard('where', p, c.where===p.id, p.id===CP.where); }).join('');
      // The funnel (Nov 30 review): 1 Who? and 2 Where? side by side, each in its own labelled panel, then the sentence
      // they fill, then (only when switched on) the optional extension as a separate step 3, then the thank-you.
      if(!kind) out += '<div class="cp-steps">'
        + step(1, 'Who?', '¿Quién?', '<div class="cp-picks two">'+whoCards+'</div>', 'who')
        + step(2, 'Where?', '¿Dónde?', '<div class="cp-picks '+NCLS[CP.places.length]+'">'+whereCards+'</div>', 'where') + '</div>';
      var fr = (CP.frame && CP.frame.en) || ['The', 'found it by the', '.'];
      out += '<div class="cp-frame'+(kind ? ' done' : '')+'"><span class="bi"><b>'+esc(fr[0])+' '+blank(who)+' '+esc(fr[1])+' '+blank(where)+esc(fr[2])+'</b></span></div>';
      if(!kind){}
      else if(kind==='order'){
        var slots = CP.placeSlots.map(function(sl, i){ var id = c.places[i], p = id ? byId(CP.places, id) : null, cls = '';
          if(c.checked && id) cls = id===CP.placeOrder[i] ? ' ok' : ' no';
          return '<div class="slot'+cls+'">'+bi(sl.en, sl.es)+'<div class="well" data-act="unplace2" data-s="'+i+'">'+(p ? bi(p.en, p.es) : '')+'</div></div>'; }).join('<span class="cp-arrow">→</span>');
        out += step(3, lv2.ext, lv2.extEs, '<div class="cp-picks '+NCLS[CP.places.length]+'">'+CP.places.map(function(p){ return '<button type="button" class="pk row'+(c.places.indexOf(p.id)>=0?' used':'')+'" data-act="place" data-id="'+p.id+'">'+placeImg(p)+bi(p.en, p.es)+'</button>'; }).join('')+'</div>'
          + '<div class="slots" style="--n:'+CP.placeSlots.length+'">'+slots+'</div>', 'ext', 'Optional extension');
      } else {
        out += step(3, lv.ext, lv.extEs, '<div class="cp-picks two">'+CP.helpers.map(function(h){ return '<div class="pk static">'+(h.key?'<span class="k">'+h.key+'</span>':'')+media(h.img, h.en)+bi(h.en, h.es)
              +'<div class="cp-did"><b>The '+esc(h.en)+' helped by '+(c.checked ? '<u class="fill">'+esc(h.did)+'</u>' : '<u class="gap"></u>')+'.</b></div></div>'; }).join('')+'</div>'
          + '<div class="cp-detail">'+bi(lv.detail, lv.detailEs)+'<span>'+esc(lv.detailHow)+' <u class="gap"></u></span></div>', 'ext', 'Optional extension');
      }
      // no thank-you line at Levels 2 and 3 (Nov 30 review); Level 1 keeps “Thank you, ___ / Gracias, ___”
    }
    $('#cp').innerHTML = out;
  }
  function render(){
    var finished = state.cur > LAST;
    panels.forEach(function(p){ var n = +p.dataset.step; p.classList.remove('active','done','upcoming');
      p.classList.add(finished || n<state.cur ? 'done' : n===state.cur ? 'active' : 'upcoming'); });
    items.forEach(function(li){ var n = +li.dataset.step; li.classList.remove('active','done');
      if(finished || n<state.cur) li.classList.add('done'); else if(n===state.cur) li.classList.add('active'); });
    stops.forEach(function(li){ var n = +li.dataset.step; li.classList.remove('active','done');
      if(finished || n<state.cur) li.classList.add('done'); else if(n===state.cur) li.classList.add('active'); });
    placeBar();
    var done = finished ? LAST : state.cur-1;
    $('#pbar').style.width = (done/LAST*100)+'%';
    $('#ptext').textContent = finished ? 'All done ✓' : 'Step '+state.cur+' of '+LAST;
    $('#next').innerHTML = finished ? '↺&nbsp; Start again' : state.cur===LAST ? '✓&nbsp; Finish' : '✓&nbsp; Done — next';
    finale.classList.toggle('show', finished);
    if(finished && !finale.dataset.conf){ confetti(); finale.dataset.conf = '1'; }
    if(!finished) finale.dataset.conf = '';
    var b = boxAt(state.cur), nd = b && C.notes[b.id] && [C.notes[b.id][0], C.notes[b.id][1].replace('{date}', D.label)];
    if(nd){ $('#nt').textContent = nd[0]; $('#nb').textContent = nd[1]; }
    notes.classList.toggle('show', state.notes && !!nd && !finished);
    renderIntro(); renderFeel(); renderToday(); renderReady(); renderMove(); renderPep(); renderSent(); renderRead(); renderComp(); renderFlow();
    save();
  }

  // ---------- actions (also the API the teacher portal calls) ----------
  function next(){ cancelGo(); if(state.cur>LAST){ state.cur = 1; } else state.cur++; render(); }
  function back(){ cancelGo(); if(state.cur>1){ state.cur = Math.min(state.cur-1, LAST); render(); } }
  function jump(n){ cancelGo(); if(n>=1 && n<=LAST){ state.cur = n; render(); } }
  function reset(){ if(pres.mode!=='overview') return; clearTimeout(spinT); state = fresh(); render(); }
  // Today: attendance from the iPad (count, plus the first names of the children marked here, in the order they were
  // marked; the platform sends names, the pilot portal sends only the count), the date, and which part fills the open box
  function setAttendance(here, total, names){ state.here = Math.max(0, +here||0); state.total = Math.max(state.here, +total||0);
    if(Array.isArray(names)) state.names = names.filter(function(n){ return typeof n==='string' && n.trim(); }).slice(0, 40).map(function(n){ return n.trim().slice(0, 24); });
    renderIntro(); save(); }
  var PARTS = ['attend', 'feel', 'date', 'all'];
  function setIntroPart(p){ if(PARTS.indexOf(p)<0) return; state.introPart = p; renderIntro(); save(); }
  function stepIntroPart(d){ var i = PARTS.indexOf(state.introPart); setIntroPart(PARTS[(Math.max(0,i)+d+PARTS.length)%PARTS.length]); }
  function setDateStep(n){ state.dateStep = Math.max(0, Math.min(4, n|0)); state.dateShown = state.dateStep===4; renderIntro(); save(); }
  function nextDatePiece(){ setDateStep(state.dateStep>=4 ? 0 : (state.dateStep|0)+1); }   // D key and tapping the calendar
  function showDate(on){ setDateStep((on===undefined ? state.dateStep!==4 : !!on) ? 4 : 0); }  // all at once (the pilot portal uses this)
  // Brain Break: the teacher picks one; null goes back to the four choices
  // An older iPad (or Tomorrow's preset) names a break directly: show that activity; no id: back to the grid
  function setBrainBreak(id){ var m = C.bbMoods.filter(function(x){ return x.bb===id; })[0]; if(m) bbStart(m.id, false); else bbAgain(); }
  // Move together game: intro (the four places) → play (wheel left, current place right)
  var spinT = null, SPIN_MS = 4200;
  // No closing “Who helps here?” part any more (Nov 30): an older iPad asking for 'close' gets the places again
  function gamePhase(p){ if(p==='close') p = 'intro'; if(['intro','play'].indexOf(p)<0) return; var g = state.game; g.phase = p; if(p!=='play') g.signal = null; renderMove(); save(); }
  function pickPlace(){ var g = state.game, left = [], i;
    for(i=0;i<NP;i++) if(g.round.indexOf(i)<0 && i!==g.place) left.push(i);
    if(!left.length) for(i=0;i<NP;i++) if(i!==g.place) left.push(i);
    return left[Math.floor(Math.random()*left.length)]; }
  function turnTo(i, extra){ var g = state.game, c = (i+.5)*360/NP, target = ((-c)%360+360)%360, cur = ((g.rot%360)+360)%360;
    g.rot = g.rot + 360*extra + ((target-cur+360)%360); }
  function spin(i){
    var g = state.game; if(g.spinning) return;
    i = (i==null || i==='' || isNaN(i)) ? pickPlace() : ((+i)%NP+NP)%NP;
    g.phase = 'play'; turnTo(i, 5); g.spinning = true; g.pending = i; g.place = null; g.signal = null;
    renderMove(); save();
    clearTimeout(spinT); spinT = setTimeout(land, SPIN_MS+100);
  }
  function land(){ var g = state.game; if(!g.spinning) return;
    g.spinning = false; g.place = g.pending; g.pending = null; g.signal = 'go';
    if(g.round.indexOf(g.place)<0) g.round.push(g.place); if(g.round.length>=NP) g.round = [];
    renderMove(); save(); }
  // show a place directly (e.g. a student drew a paper card)
  function setPlace(i){ var g = state.game; if(g.spinning) return; i = ((+i)%NP+NP)%NP;
    g.phase = 'play'; turnTo(i, 0); g.place = i; g.signal = 'go';
    if(g.round.indexOf(i)<0) g.round.push(i); if(g.round.length>=NP) g.round = [];
    renderMove(); save(); }
  function signal(s){ var g = state.game; if(g.spinning || g.place==null) return; g.signal = ['go','stop'].indexOf(s)>=0 ? s : null; renderMove(); save(); }
  // Learn with Pep: one Power Word or one letter at a time
  // Learn with Pep: setting a word shows the Power Words part, setting a letter the letters part (so older iPads still work)
  function setWord(i){ state.word = clampI(i, C.words.length); state.pepPart = 'words'; renderPep(); save(); }
  function setLetter(i){ state.letter = clampI(i, C.letters.length); state.pepPart = 'letters'; renderPep(); save(); }
  function setPepPart(p){ state.pepPart = p==='letters' ? 'letters' : 'words'; renderPep(); save(); }
  // down past the last word goes on to the first letter; up before the first letter goes back to the last word
  function pepStep(d){
    if(state.pepPart==='letters'){ var l = (state.letter|0)+d; if(l<0){ setWord(C.words.length-1); return; } setLetter(l); return; }
    var w = (state.word|0)+d; if(w>=C.words.length){ setLetter(0); return; } setWord(w); }
  // Feelings check-in (set 'start' in Today, 'close' in Closing): add or take away one answer, or set a count
  function feel(set, f, d){ if(!state.feel[set] || state.feel[set][f]===undefined) return; state.feel[set][f] = Math.max(0, (state.feel[set][f]|0)+(d===undefined?1:+d||0)); renderFeel(); save(); }
  function setFeel(set, f, n){ if(!state.feel[set] || state.feel[set][f]===undefined) return; state.feel[set][f] = Math.max(0, +n||0); renderFeel(); save(); }
  function clearFeel(set){ if(!state.feel[set]) return; state.feel[set] = freshFeel(); renderFeel(); save(); }
  // Make Sentences: the level (1-3) and the helper filling the blank (null clears it)
  function setSentLevel(L){ L = +L; if(!C.sentences.levels[L]) return; state.sent.level = L; if(!sentWord(state.sent.pick, L)) state.sent.pick = null; renderSent(); save(); }   // a word from the other bank is cleared
  function setSentPick(id){ state.sent.pick = (id && sentWord(id) && state.sent.pick!==id) ? id : null; renderSent(); save(); }
  function stepSentPick(d){ var B = sentBank(state.sent.level), i = -1; for(var k=0;k<B.length;k++) if(B[k].id===state.sent.pick) i = k;
    i = i<0 ? (d>0 ? 0 : B.length-1) : (i+d+B.length)%B.length; state.sent.pick = B[i].id; renderSent(); save(); }
  // Say a word aloud in English on the board computer. The Power Words and the letter cards play recorded clips
  // (audio/*.m4a, one clear voice on every computer; built-in voices drop the final p, so "help" sounded like "hell").
  // Anything else, or a clip that can't play, uses the speech built into the browser.
  // help-p / h-help-p (Nov 30): the final p is cut from “help us”, so it is released and clearly heard (the first clip still sounded like “hell”)
  var CLIPS = { 'help':'help-p', 'do':'do', 'see':'see', 'go':'go', 'stop':'stop', 'h. help':'h-help-p', 'd. do':'d-do', 's. see':'s-see', 'g. go':'g-go' }, clipAudio = null;
  function talking(on){ $$('.speak').forEach(function(b){ b.classList.toggle('talking', on); }); }
  function say(text){
    var clip = CLIPS[String(text || '').trim().toLowerCase()];
    if(clip){ try{
      if(window.speechSynthesis) speechSynthesis.cancel(); if(clipAudio) clipAudio.pause();
      var a = clipAudio = new Audio('audio/' + clip + '.m4a'); talking(true);
      a.onended = function(){ talking(false); }; a.onerror = function(){ talking(false); speak(text); };
      var pr = a.play(); if(pr && pr.catch) pr.catch(function(){ talking(false); speak(text); });
      return; }catch(e){} }
    speak(text);
  }
  function speak(text){
    try{ var sp = window.speechSynthesis; if(!sp || !text) return;
      sp.cancel(); var u = new SpeechSynthesisUtterance(String(text)); u.lang = 'en-US'; u.rate = .8;
      var vs = sp.getVoices().filter(function(v){ return /^en[-_]US/i.test(v.lang); });
      var pick = vs.filter(function(v){ return /Samantha|Google US English|Aria|Jenny/i.test(v.name); })[0] || vs[0]; if(pick) u.voice = pick;
      $$('.speak').forEach(function(b){ b.classList.add('talking'); });
      u.onend = u.onerror = function(){ $$('.speak').forEach(function(b){ b.classList.remove('talking'); }); };
      sp.speak(u);
    }catch(e){} }
  try{ if(window.speechSynthesis){ speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = function(){ speechSynthesis.getVoices(); }; } }catch(e){}   // Chrome loads voices late
  function sayCurrent(){ var b = boxAt(state.cur), id = b && b.id;
    if(id==='pep' && state.pepPart==='letters'){ var l = C.letters[clampI(state.letter, C.letters.length)]; say(l.L+'. '+l.word); }
    else { say(C.words[clampI(state.word, C.words.length)].en); } }
  // Lesson flow sidebar on/off (off = the boxes use the full width while presenting)
  function setFlow(on){ state.flow = on===undefined ? state.flow===false : !!on; renderFlow(); save(); }
  function renderFlow(){
    var off = state.flow===false, st = $('#stage'), fb = $('#flowBtn'); if(fb) fb.setAttribute('aria-pressed', String(!off));   // the switch left the header Dec 8; L and the iPad still toggle the bar
    if(st.classList.contains('noflow')===off) return;
    st.classList.toggle('noflow', off);
    if(pres.mode==='expanded' && pres.el){ var el = pres.el; el.style.transition = 'none'; setBox(el, stageInner()); expandedBody(el); void el.offsetWidth; el.style.transition = ''; }
  }
  function setLevel(L, source){ L = L ? Math.max(1, Math.min(3, +L)) : null; if(L===state.level) return;
    state.levelLog.push({at:new Date().toISOString(), from:state.level, to:L, source:source||'board'});
    state.level = L; state.page = 0; state.seq = {placed:[], checked:false, shuffle:[]}; state.comp = freshComp(); render(); }
  function turn(d){ if(state.readDone){ state.readDone = false; renderRead(); save(); return; } var n = reader().pages.length, p = state.page + (d>0 ? 1 : -1); if(p<0 || p>=n) return; state.page = p; renderRead(); save(); }
  function seqPlace(k){ var pl = state.seq.placed; if(pl.indexOf(k)>=0) return; var s = 0; while(pl[s]!=null) s++;
    if(s>=seqCards().length) return; pl[s] = k; state.seq.checked = false; renderComp(); save(); }
  function seqUnplace(s){ if(state.seq.placed[s]==null) return; state.seq.placed[s] = null; state.seq.checked = false; renderComp(); save(); }
  function seqUndo(){ var pl = state.seq.placed; for(var s=pl.length-1;s>=0;s--){ if(pl[s]!=null){ seqUnplace(s); return; } } }
  function seqCheck(){ if(state.comp.part==='follow'){ state.comp.checked = true; } else state.seq.checked = true; renderComp(); save(); }
  function seqNew(){ if(state.comp.part==='follow') state.comp = freshComp(), state.comp.part = 'follow'; else state.seq = {placed:[], checked:false, shuffle:[]}; renderComp(); save(); }
  // Box 8 follow-up commands (iPad and board clicks)
  function compPart(part){ part = part==='follow' ? 'follow' : 'order'; if(state.comp.part===part) return; state.comp.part = part; renderComp(); save(); }
  function compPick(field, id){ if(field!=='who' && field!=='where') return; state.comp[field] = state.comp[field]===id ? null : id; state.comp.checked = false; renderComp(); save(); }
  // compExt(true|false) turns the extension on or off; compExt('order'|'helpers') picks the Level 3 one
  function compExt(on){ state.comp.ext = on===undefined ? !state.comp.ext : (on==='order' || on==='helpers') ? on : !!on; state.comp.checked = false; renderComp(); save(); }
  function compPlace(id){ var pl = state.comp.places; if(pl.indexOf(id)>=0 || !byId(CP.places, id)) return; var s = 0; while(pl[s]) s++; if(s>=CP.placeSlots.length) return; pl[s] = id; state.comp.checked = false; renderComp(); save(); }
  function compUnplace(i){ if(!state.comp.places[i]) return; state.comp.places[i] = null; state.comp.checked = false; renderComp(); save(); }
  // Drag from the iPad: put an item into one slot. If it already sits in another slot it moves there (swapping with what
  // was in the target slot); slot null takes it off the board. Story cards by index k (story order), places by id.
  function putAt(list, n, slot, item){
    var from = list.indexOf(item), cur;
    if(slot===null || slot===undefined){ if(from>=0) list[from] = null; return true; }
    slot = +slot; if(!(slot>=0 && slot<n)) return false;
    cur = list[slot]; if(cur===item) return false;
    list[slot] = item; if(from>=0) list[from] = (cur==null ? null : cur);
    for(var i=0;i<n;i++) if(list[i]===undefined) list[i] = null;
    return true;
  }
  function seqSet(slot, k){ k = +k; if(!(k>=0 && k<seqCards().length)) return; ensureShuffle();
    if(putAt(state.seq.placed, seqCards().length, slot, k)){ state.seq.checked = false; renderComp(); save(); } }
  function compPlaceAt(slot, id){ if(!byId(CP.places, id)) return;
    if(putAt(state.comp.places, CP.placeSlots.length, slot, id)){ state.comp.checked = false; renderComp(); save(); } }
  function compClear(){ var p = state.comp.part; state.comp = freshComp(); state.comp.part = p; renderComp(); save(); }

  // ---------- clicks ----------
  boardEl.addEventListener('click', function(e){
    var a = e.target.closest('[data-act]');
    if(a){
      e.stopPropagation();
      var act = a.dataset.act;
      if(act==='date'){ nextDatePiece(); return; }
      if(act==='bbmood'){ bbChoose(a.dataset.m); return; }
      if(act==='bbfeelminus'){ bbFeel(a.dataset.f, -1); return; }
      if(act==='bbfeel'){ bbFeel(a.dataset.f, 1); return; }
      if(act==='spin'){ spin(); return; }
      if(act==='word'){ setWord(+a.dataset.i); return; }
      if(act==='peppart'){ setPepPart(a.dataset.part); return; }
      if(act==='feelminus'){ feel(a.dataset.set, a.dataset.f, -1); return; }
      if(act==='feel'){ feel(a.dataset.set, a.dataset.f, 1); return; }
      if(act==='sentlevel'){ setSentLevel(+a.dataset.l); return; }
      if(act==='sentpick'){ setSentPick(a.dataset.id); return; }
      if(act==='letter'){ setLetter(+a.dataset.i); return; }
      if(act==='say'){ say(a.dataset.say); return; }
      if(act==='level'){ setLevel(+a.dataset.l===state.level?null:+a.dataset.l, 'board'); return; }
      if(act==='seq'){ seqPlace(+a.dataset.k); return; }
      if(act==='unplace'){ seqUnplace(+a.dataset.s); return; }
      if(act==='who' || act==='where'){ compPick(act, a.dataset.id); return; }
      if(act==='place'){ compPlace(a.dataset.id); return; }
      if(act==='unplace2'){ compUnplace(+a.dataset.s); return; }
    }
    var p = e.target.closest('.panel'); if(p && pres.mode==='overview') jump(+p.dataset.step);
  });
  $('#next').onclick = function(){ if(pres.mode==='overview') next(); };
  $('#back').onclick = function(){ if(pres.mode==='overview') back(); };
  $('#reset').onclick = reset;
  stops.forEach(function(li){ li.querySelector('button').onclick = function(){ if(!MIRROR) goPart(+li.dataset.step); }; });
  items.forEach(function(li){ li.onclick = function(){ if(pres.mode==='overview') jump(+li.dataset.step); }; });

  // ---------- present mode: Enter opens the current box full size, B puts it back ----------
  var pres = {mode:'overview', el:null, ph:null, timer:null}, asideEl = $('aside'), PD = 1300;
  function stageInner(){ var cs = getComputedStyle(boardEl); return {l:parseFloat(cs.paddingLeft), t:parseFloat(cs.paddingTop), w:boardEl.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight), h:boardEl.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)}; }
  function setBox(el, r){ el.style.left = r.l+'px'; el.style.top = r.t+'px'; el.style.width = r.w+'px'; el.style.height = r.h+'px'; }
  function expandedBody(el){
    var inner = stageInner(), body = el.querySelector('.body'), Wt = inner.w-10, Ht = inner.h-10-88;
    // openW (Dec 7): the boxes that were two columns wide before the 3 × 3 board open on their old, wider canvas
    var bx = BOXES[+el.dataset.step-1], w0 = el._bw0 * ((bx && bx.openW) || 1);
    var Z = Math.max(1, Math.min(Wt/w0, Ht/el._bh0, 2.4));
    body.style.width = (Wt/Z)+'px'; body.style.height = (Ht/Z)+'px'; body.style.transform = 'scale('+Z+')';
  }
  function expand(){
    if(pres.mode!=='overview' || state.cur>LAST) return;
    if(BOXES[state.cur-1].id==='intro' && state.introPart!=='all'){ state.introPart = 'all'; renderIntro(); save(); } // open with who is here + calendar
    var el = panels[state.cur-1], body = el.querySelector('.body');
    var r = {l:el.offsetLeft, t:el.offsetTop, w:el.offsetWidth, h:el.offsetHeight};
    el._bw0 = body.offsetWidth; el._bh0 = body.offsetHeight;
    body.style.width = el._bw0+'px'; body.style.height = el._bh0+'px'; body.style.transform = 'scale(1)';
    var ph = document.createElement('div'); ph.className = 'ph'+(el.classList.contains('span2')?' span2':el.classList.contains('span3')?' span3':''); boardEl.insertBefore(ph, el);
    el.classList.add('presenting'); setBox(el, r); boardEl.classList.add('presenting'); asideEl.classList.add('locked');
    pres.el = el; pres.ph = ph; pres.mode = 'expanding';
    void el.offsetWidth;
    setTimeout(function(){ setBox(el, stageInner()); el.classList.add('big','bighead'); expandedBody(el); }, 20); // setTimeout, not rAF: keeps working in a background tab
    clearTimeout(pres.timer); pres.timer = setTimeout(function(){ pres.mode = 'expanded'; announce(); }, PD+60);
  }
  function collapse(advance){
    if(pres.mode!=='expanded') return;
    var el = pres.el, ph = pres.ph, body = el.querySelector('.body');
    pres.mode = 'collapsing'; el.classList.add('leaving');
    var r = {l:ph.offsetLeft, t:ph.offsetTop, w:ph.offsetWidth, h:ph.offsetHeight}, EASE = 'cubic-bezier(.7,0,.25,1)';
    var WL = parseFloat(body.style.width)||body.offsetWidth, HL = parseFloat(body.style.height)||body.offsetHeight;
    var sEnd = Math.min(el._bw0/WL, el._bh0/HL), dx = Math.max(0,(el._bw0-WL*sEnd)/2), dy = Math.max(0,(el._bh0-HL*sEnd)/2);
    body.style.transition = 'transform '+PD+'ms '+EASE+', opacity 220ms ease';
    el.classList.remove('bighead'); setBox(el, r); boardEl.classList.remove('presenting');
    body.style.transform = 'translate('+dx+'px,'+dy+'px) scale('+sEnd+')';
    var FADE = Math.round(PD*0.62);
    setTimeout(function(){ body.style.opacity = '0'; }, FADE);
    setTimeout(function(){ body.style.transition = 'none'; el.classList.remove('big','leaving');
      body.style.width = el._bw0+'px'; body.style.height = el._bh0+'px'; body.style.transform = 'none';
      void body.offsetWidth; body.style.transition = 'opacity 260ms ease'; body.style.opacity = '1'; }, FADE+230);
    clearTimeout(pres.timer); pres.timer = setTimeout(function(){
      el.classList.remove('presenting','leaving'); el.style.left = el.style.top = el.style.width = el.style.height = '';
      body.style.width = body.style.height = body.style.transform = body.style.transition = body.style.opacity = '';
      if(ph.parentNode) ph.parentNode.removeChild(ph);
      asideEl.classList.remove('locked'); pres.el = null; pres.ph = null; pres.mode = 'overview';
      if(BOXES[+el.dataset.step-1] && BOXES[+el.dataset.step-1].id==='ready') state.bb = null;   // Brain Break: back to choosing between the two next time (Dec 1)
      if(advance!==false && state.cur<LAST) state.cur++;
      render();
    }, Math.max(PD+80, FADE+510));
  }
  // goPart (Dec 8): the Lesson page's labeled stops. Close the open box if there is one, walk the highlight back or
  // forward one square at a time to part n, then open it full size. A new tap while walking takes over from there.
  // While it moves, the snapshot carries `going` (the part it is heading to) so the Lesson page can grey out its controls.
  var hopT = null, HOP = 260, goingTo = null;
  function cancelGo(){ if(goingTo===null) return; clearTimeout(hopT); goingTo = null; announce(); }
  function goPart(n){ n = +n; if(!(n>=1 && n<=LAST)) return;
    if(pres.mode==='expanded' && state.cur===n && goingTo===null) return;  // already open on that part
    clearTimeout(hopT); goingTo = n; announce();
    (function walk(){
      if(pres.mode==='expanded'){ collapse(false); }
      if(pres.mode!=='overview'){ hopT = setTimeout(walk, 120); return; } // wait out an open or close in progress
      if(state.cur>LAST){ state.cur = n; render(); }
      if(state.cur!==n){ state.cur += state.cur<n ? 1 : -1; render(); hopT = setTimeout(walk, HOP); return; }
      hopT = setTimeout(function(){ if(state.cur===n) expand(); hopT = setTimeout(function(){ goingTo = null; announce(); }, PD+120); }, HOP);
    })();
  }
  window.addEventListener('resize', function(){ if(pres.mode==='expanded' && pres.el){ var el = pres.el; el.style.transition = 'none'; setBox(el, stageInner()); expandedBody(el); void el.offsetWidth; el.style.transition = ''; } });

  // ---------- keys (inside an open box; see README) ----------
  function boxKey(e){
    var id = boxAt(state.cur).id, k = e.key, kl = k.toLowerCase(), num = (k>='1' && k<='9') ? +k : 0;
    if(id==='intro'){   // Dec 10: the Closing has no feelings check-out for now
      if(num && num<=C.feelings.length){ feel('start', C.feelings[num-1].id, 1); return true; } }
    if(id==='intro'){
      if(kl==='d'){ nextDatePiece(); return true; }
      if(k==='ArrowRight'){ stepIntroPart(1); return true; } if(k==='ArrowLeft'){ stepIntroPart(-1); return true; } }
    if(id==='ready'){   // Dec 11: grid 1-3 picks a mood (P = the data's pick; S, Space or Enter starts it); in the activity F finishes; in the check 1-4 counts a face
      var ph = state.bbf.phase;
      if(ph==='check'){ if(num && num<=C.bbCheck.length){ bbFeel(C.bbCheck[num-1].id, 1); return true; } if(kl==='a'){ bbAgain(); return true; } if(kl==='f'){ bbFinish(); return true; } }
      else if(ph==='act'){ if(kl==='f'){ bbDone(); return true; } }
      else if(ph==='grid' || ph==='chosen'){ if(num && num<=C.bbMoods.length){ bbChoose(C.bbMoods[num-1].id); return true; } if(ph==='grid' && kl==='p'){ bbAuto(); return true; } if(ph==='chosen' && (kl==='s' || k===' ')){ bbGo(); return true; } }
      if(k==='0'){ bbReset(); return true; } }
    if(id==='move'){
      if(num && num<=NP){ setPlace(num-1); return true; }
      if(kl==='w' || k===' '){ spin(); return true; }
      if(kl==='g'){ signal('go'); return true; } if(kl==='s'){ signal('stop'); return true; }
      if(kl==='i'){ gamePhase('intro'); return true; } if(kl==='p'){ gamePhase('play'); return true; }
    }
    if(id==='pep'){
      var isW = state.pepPart!=='letters', n = isW ? C.words.length : C.letters.length, set = isW ? setWord : setLetter;
      if(num && num<=n){ set(num-1); return true; }
      if(k==='ArrowDown'||k==='ArrowRight'||k===' '){ pepStep(1); return true; } if(k==='ArrowUp'||k==='ArrowLeft'){ pepStep(-1); return true; }
      if(kl==='t'){ setPepPart(isW ? 'letters' : 'words'); return true; }
      if(kl==='s'){ sayCurrent(); return true; }
    }
    if(id==='sent'){
      if(num && num<=3){ setSentLevel(num); return true; }
      if(k==='ArrowRight'||k==='ArrowDown'||k===' '){ stepSentPick(1); return true; } if(k==='ArrowLeft'||k==='ArrowUp'){ stepSentPick(-1); return true; }
      if(kl==='x'){ setSentPick(null); return true; }
    }
    if(id==='read'){
      if(num && num<=3){ setLevel(num, 'board-key'); return true; }
      if(k==='ArrowRight'||k===' '||k==='PageDown'){ turn(1); return true; } if(k==='ArrowLeft'||k==='PageUp'){ turn(-1); return true; }
    }
    if(id==='comp'){
      if(kl==='f'){ compPart(state.comp.part==='follow' ? 'order' : 'follow'); return true; }
      if(kl==='e' && state.comp.part==='follow'){ compExt(); return true; }
      if(num && state.comp.part!=='follow'){ var k2 = state.seq.shuffle[num-1]; if(k2!==undefined) seqPlace(k2); return true; }
      if(k==='Backspace' && state.comp.part!=='follow'){ seqUndo(); return true; } if(kl==='c'){ seqCheck(); return true; } if(kl==='x'){ seqNew(); return true; }
    }
    return false;
  }
  document.addEventListener('keydown', function(e){
    if(MIRROR) return;
    if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable || e.metaKey || e.ctrlKey) return;
    var k = e.key, kl = k.toLowerCase();
    if(k==='Enter'){ e.preventDefault(); if(e.repeat) return;
      // Brain Break (Dec 13): once the pick has landed on a mood, Enter opens that activity (as S / Space do)
      if(pres.mode==='expanded' && boxAt(state.cur).id==='ready' && state.bbf.phase==='chosen'){ bbGo(); return; }
      expand(); return; }
    if(kl==='b'){ e.preventDefault(); if(!e.repeat) collapse(); return; }
    if(kl==='n' && !e.repeat){ state.notes = !state.notes; render(); return; }
    if(kl==='l' && !e.shiftKey && !e.repeat){ setFlow(); return; }
    if(pres.mode==='expanded'){ if(!e.repeat && boxKey(e)) e.preventDefault(); return; }
    if(pres.mode!=='overview') return;
    if(k==='ArrowRight'||k===' '||k==='PageDown'){ e.preventDefault(); next(); }
    else if(k==='ArrowLeft'||k==='Backspace'||k==='PageUp'){ e.preventDefault(); back(); }
    else if(k>='1' && k<='9'){ jump(+k); }
    else if(kl==='r'){ reset(); }
    else if(kl==='f'){ try{ var d = document.documentElement; (d.requestFullscreen||d.webkitRequestFullscreen).call(d).catch(function(){}); }catch(err){} }
  });

  function confetti(){
    var cols = ['#2E86D1','#FFC20E','#E63946','#3FA35B','#7A4FBF','#1FA594'];
    for(var i=0;i<60;i++){ var d = document.createElement('i'); d.className = 'confetti'; d.style.left = (Math.random()*100)+'%'; d.style.background = cols[i%cols.length]; d.style.animationDuration = (4+Math.random()*4)+'s'; d.style.animationDelay = (Math.random()*2)+'s'; finale.appendChild(d); }
    setTimeout(function(){ $$('.confetti', finale).forEach(function(c){ c.remove(); }); }, 12000);
  }

  // ---------- fit the 1920×1080 stage to any screen ----------
  function fit(){ var vp = $('#viewport'), w = vp.clientWidth||innerWidth, h = vp.clientHeight||innerHeight; if(!w||!h) return;
    var s = Math.min(w/1920, h/1080), sw = Math.min(w/s, 2400), sh = Math.min(h/s, 1400), st = $('#stage');
    st.style.width = sw+'px'; st.style.height = sh+'px'; st.style.transform = 'translate('+((w-sw*s)/2)+'px,'+((h-sh*s)/2)+'px) scale('+s+')'; }
  addEventListener('resize', fit); addEventListener('load', fit);
  if(window.ResizeObserver) new ResizeObserver(fit).observe($('#viewport'));
  fit(); setTimeout(fit, 300);

  // ---------- control surface for the teacher portal ----------
  // Grade (Dec 11): kindergarten or 8th grade content (content-k.js). The reader page, comprehension and sentence word
  // belong to one set, so they start fresh; then the board reloads with the other set.
  function setGrade(g){ if(!C.grades || !C.grades[g] || g===C.grade) return;
    state.page = 0; state.comp = freshComp(); state.seq = {placed:[], checked:false, shuffle:[]}; state.sent.pick = null; save(); C.setGrade(g); }
  var API = { setGrade:setGrade, goto:jump, goPart:goPart, next:next, back:back, open:expand, close:function(){ collapse(false); },
    setAttendance:setAttendance, showDate:showDate, setDateStep:setDateStep, nextDatePiece:nextDatePiece, setIntroPart:setIntroPart, setBrainBreak:setBrainBreak, bbAuto:bbAuto, bbChoose:bbChoose, bbGo:bbGo, bbDone:bbDone, bbFeel:bbFeel, bbAgain:bbAgain, bbFinish:bbFinish, bbReset:bbReset,
    gamePhase:gamePhase, spin:spin, setPlace:setPlace, signal:signal,
    setWord:setWord, setLetter:setLetter, setPepPart:setPepPart, feel:feel, setFeel:setFeel, clearFeel:clearFeel, setSentLevel:setSentLevel, setSentPick:setSentPick, say:say, sayCurrent:sayCurrent, setFlow:setFlow,
    setLevel:setLevel, turn:turn, readFinish:readFinish, reset:reset, seqCheck:seqCheck, seqUndo:seqUndo, seqNew:seqNew,
    compPart:compPart, compPick:compPick, compExt:compExt, compPlace:compPlace, compUnplace:compUnplace, compClear:compClear, seqSet:seqSet, compPlaceAt:compPlaceAt,
    announce:function(){ announce(); }, mirror:function(s){ if(MIRROR) mirror(s); }, getState:function(){ return JSON.parse(JSON.stringify(state)); } };
  window.board = API;
  // mirror: take the real board's state, draw it, and open or close the full-size box to match
  var mirrorT = null;
  function mirror(s){
    if(!s || !s.full) return;
    var f = s.full; for(var k in f) state[k] = f[k]; state.notes = false;
    render();
    var want = !!s.open, el = panels[state.cur-1];
    clearTimeout(mirrorT);
    if(want && pres.mode==='overview') expand();
    else if(!want && pres.mode==='expanded') collapse(false);
    else if(want && pres.mode==='expanded' && pres.el!==el){ collapse(false); mirrorT = setTimeout(function(){ if(pres.mode==='overview') expand(); }, PD+500); }
  }
  addEventListener('message', function(e){ var d = e.data||{}; if(MIRROR) return; if(d.type==='wehelp' && typeof API[d.cmd]==='function' && d.cmd!=='getState') API[d.cmd].apply(null, d.args||[]); });
  // teacher portal link (same device, other tab); board-link.js adds Supabase realtime across devices
  var DEMO_SITE = !!(window.WEHELP_CONFIG||{}).demo;   // live demo: rooms talk over their own channel (board-link.js), never the tab link
  if(chan && MIRROR){ if(!DEMO_SITE){ chan.onmessage = function(e){ var d = e.data||{}; if(d.type==='state') mirror(d.state); }; chan.postMessage({type:'hello'}); } }
  else if(chan && !DEMO_SITE){ chan.onmessage = function(e){ var d = e.data||{};
    if(d.type==='cmd' && typeof API[d.cmd]==='function' && d.cmd!=='getState') API[d.cmd].apply(null, d.args||[]);
    if(d.type==='hello') announce(); };
    setInterval(announce, 5000); }
  if(DEMO_SITE && !MIRROR) setInterval(announce, 5000);   // the room's channel still hears the board every 5 s

  render();
})();
