/* Kindergarten / 8th grade content (Dec 14 readers, added Dec 11).
 * Loads right after board-content.js on the board and the iPad. board-content.js holds the 8th grade content
 * ("The Lost Phone" reader, its comprehension packet, the teen photos); this file keeps a copy of it as grade '8' and
 * adds grade 'k': the final leveled readers "We Help! / ¡Ayudamos!" (Mon-Dec14-We_Help_Bilingual_Readers_Levels_1-3_vfinal,
 * three levels of 16 pages with the same illustrations), a comprehension activity built on that story, and the reader's
 * illustrations for Make Sentences and the Power Words.
 *
 * The grade is kept per device in localStorage ('dreams-grade', 'k' by default) and applied before anything reads the
 * content, so the board and the iPad pages see one consistent set. Switching (WEHELP.setGrade) saves it and reloads.
 * Reader text is as printed in the readers; `time` is the label on the picture (the helper and the place). */
(function(W){
  'use strict';
  var KEYS = ['book', 'readers', 'comp', 'words', 'letters', 'sentences', 'notes'];
  function copy(x){ return JSON.parse(JSON.stringify(x)); }
  var EIGHT = { book: copy(W.book), readers: copy(W.readers), comp: copy(W.comp), words: copy(W.words), letters: copy(W.letters),
    sentences: copy(W.sentences), notes: { intro: W.notes.intro.slice(), read: W.notes.read.slice(), comp: W.notes.comp.slice() } };
  // the 8th grade comprehension: what each check item asks (the "who to call" card), and the follow-up sentence
  EIGHT.comp.asks = { C0: 'Who is in the story?', C1: 'What did Lily lose?', C2: 'What happened?', C3: 'What happened first, next, last?', C4: 'How did someone help?' };
  EIGHT.comp.frame = { en: ['The', 'found it by the', '.'] };
  EIGHT.comp.followShort = 'who found the phone';

  var I = 'img/k/';
  // picture labels: the helper and the place, as on each reader page
  var PR = ['Puerto Rico', 'Puerto Rico'], FF = ['Firefighter · Parque de Bombas, Ponce', 'Bombero · Parque de Bombas, Ponce'],
      TE = ['Teacher · San Agustín', 'Maestra · San Agustín'], RA = ['Park ranger · El Morro', 'Guardaparques · El Morro'],
      PO = ['Police officer · Plaza Las Américas', 'Agente de policía · Plaza Las Américas'], PL = ['Plaza Las Américas', 'Plaza Las Américas'];
  var LABEL = [PR, PR, FF, FF, FF, TE, TE, TE, RA, RA, RA, PO, PL, PO, PO, PR];
  var LVL = { 1: ['Level 1 · Ready', 'Nivel 1 · Listo'], 2: ['Level 2 · Achieve', 'Nivel 2 · Logra'], 3: ['Level 3 · Soar', 'Nivel 3 · Vuela'] };
  function img(n){ return n === 16 ? I + 'cover.jpg' : I + 'p' + (n < 10 ? '0' : '') + n + '.jpg'; }
  function level(L, text){
    var pages = text.map(function(t, k){ var n = k + 1, lab = LABEL[k];
      var p = { no: L + '-' + (n < 10 ? '0' : '') + n + '/' + text.length, time: lab[0], timeEs: lab[1], img: img(n), en: t[0], es: t[1] };
      if(t[2]) { p.q = t[2]; p.qEs = t[3]; }   // Level 3: "Talk about it / Hablemos"
      return p; });
    pages.push({ end: true, img: I + 'cover.jpg', en: 'The End', es: 'Fin' });
    // the title page, as printed at the front of each level (Dec 11)
    pages.unshift({ cover: true, img: I + 'cover.jpg', en: 'We Help!', es: '¡Ayudamos!', sub: 'A story about community helpers',
      subEs: 'Un cuento sobre las personas que nos ayudan en la comunidad', names: 'Pep · Lily · Bella', lvl: LVL[L][0], lvlEs: LVL[L][1] });
    return pages;
  }
  var K = {
    book: { title: 'We Help!', titleEs: '¡Ayudamos!', by: 'A story about community helpers. With Pep, Lily and Bella.',
      byEs: 'Un cuento sobre las personas que nos ayudan en la comunidad. Con Pep, Lily y Bella.', cover: I + 'cover.jpg' },
    readers: {
      1: { label: 'Level 1', labelEs: 'Nivel 1', kind: 'Ready', kindEs: 'Listo', pages: level(1, [
        ['See us?', '¿Nos ves?'], ['We go.', 'Vamos.'], ['I see!', '¡Veo!'], ['We stop.', 'Paramos.'], ['We help!', '¡Ayudamos!'],
        ['I see her!', '¡La veo!'], ['We stop.', 'Paramos.'], ['We help!', '¡Ayudamos!'],
        ['I see him!', '¡Lo veo!'], ['We stop.', 'Paramos.'], ['We help!', '¡Ayudamos!'],
        ['I see her!', '¡La veo!'], ['Who helps?', '¿Quién ayuda?'], ['We do!', '¡Nosotros!'], ['We help!', '¡Ayudamos!'],
        ['We help!', '¡Ayudamos!']]) },
      2: { label: 'Level 2', labelEs: 'Nivel 2', kind: 'Achieve', kindEs: 'Logra', pages: level(2, [
        ['We see three friends.', 'Vemos a tres amigos.'], ['Where do we go?', '¿Adónde vamos?'],
        ['I see a firefighter.', 'Veo a un bombero.'], ['We stop by the hose.', 'Paramos al lado de la manguera.'],
        ['We help roll up the hose.', 'Ayudamos a enrollar la manguera.'],
        ['I see a teacher.', 'Veo a una maestra.'], ['We stop at the red sign.', 'Paramos al ver la señal roja.'],
        ['We help put the books away.', 'Ayudamos a guardar los libros.'],
        ['I see a park ranger.', 'Veo a un guardaparques.'], ['We stop on the grass.', 'Paramos en la grama.'],
        ['We help put trash in the bin.', 'Ayudamos a echar la basura en el zafacón.'],
        ['I see a police officer.', 'Veo a una agente de policía.'], ['The boy can’t see his mom.', 'El niño no ve a su mamá.'],
        ['What can the officer do?', '¿Qué puede hacer la agente de policía?'],
        ['The officer helps him find his mom.', 'La agente de policía lo ayuda a encontrar a su mamá.'],
        ['We help!', '¡Ayudamos!']]) },
      3: { label: 'Level 3', labelEs: 'Nivel 3', kind: 'Soar', kindEs: 'Vuela', pages: level(3, [
        ['I am Pep. I am Lily. I am Bella.', 'Soy Pep. Soy Lily. Soy Bella.', 'Who is between Pep and Bella?', '¿Quién está entre Pep y Bella?'],
        ['We go together. We walk hand in hand past a map of Puerto Rico.', 'Vamos juntos. Caminamos de la mano frente a un mapa de Puerto Rico.',
          'What do you see on the map?', '¿Qué ves en el mapa?'],
        ['We go to Parque de Bombas in Ponce. “I see a firefighter!” says Pep.', 'Vamos al Parque de Bombas en Ponce. «¡Veo a un bombero!», dice Pep.',
          'What is the firefighter wearing on his head?', '¿Qué lleva el bombero en la cabeza?'],
        ['“Stop!” says the firefighter. He points to the hose. We stop.', '«¡Para!», dice el bombero. Señala la manguera. Paramos.',
          'Why do we stop?', '¿Por qué paramos?'],
        ['The firefighter shows us how to roll up the hose. We help!', 'El bombero nos enseña a enrollar la manguera. ¡Ayudamos!',
          'Who rolls up the hose?', '¿Quiénes enrollan la manguera?'],
        ['“I see a teacher!” says Bella. The teacher welcomes us at the school gate.', '«¡Veo a una maestra!», dice Bella. La maestra nos recibe en el portón de la escuela.',
          'How does the teacher say hello?', '¿Cómo saluda la maestra?'],
        ['The teacher holds up a red sign. We stop in the hall.', 'La maestra levanta una señal roja. Paramos en el pasillo.',
          'What are the children doing with their hands?', '¿Qué hacen los niños con las manos?'],
        ['The teacher reads. We put the books back on the shelf. We help!', 'La maestra lee. Guardamos los libros en el estante. ¡Ayudamos!',
          'Where does Bella put the red book?', '¿Dónde guarda Bella el libro rojo?'],
        ['We go to El Morro. “I see a park ranger!” says Lily.', 'Vamos a El Morro. «¡Veo a un guardaparques!», dice Lily.',
          'Who is Lily pointing to?', '¿A quién señala Lily?'],
        ['We stop on the grass. The park ranger shows us the stone wall.', 'Paramos en la grama. El guardaparques nos muestra el muro de piedra.',
          'Where are the children standing?', '¿Dónde están parados los niños?'],
        ['We put trash in the bin. The park ranger gives us a thumbs-up. We help!', 'Echamos la basura en el zafacón. El guardaparques levanta el pulgar. ¡Ayudamos!',
          'What does Pep put in the bin?', '¿Qué echa Pep en el zafacón?'],
        ['We go to Plaza Las Américas. Pep sees a police officer by the fountain.', 'Vamos a Plaza Las Américas. Pep ve a una agente de policía junto a la fuente.',
          'Where is her badge?', '¿Dónde está su placa?'],
        ['A boy hugs his teddy bear. He can’t see his mom.', 'Un niño abraza a su osito. No ve a su mamá.',
          'How do you think the boy feels?', '¿Cómo crees que se siente el niño?'],
        ['“Stop!” says Lily. She points to the police officer. “Let’s ask her for help!”', '«¡Para!», dice Lily. Señala a la agente de policía. «¡Vamos a pedirle ayuda!»',
          'What could we say to the officer?', '¿Qué le podemos decir a la agente de policía?'],
        ['The police officer helps the boy find his mom. He gives her a big hug. We help!', 'La agente ayuda al niño a encontrar a su mamá. El niño le da un abrazo fuerte. ¡Ayudamos!',
          'How do you think he feels now?', '¿Cómo crees que se siente ahora?'],
        ['We go, we see, and we stop. We help!', 'Vamos, vemos y paramos. ¡Ayudamos!',
          'What can you do to help at school?', '¿Qué puedes hacer para ayudar en la escuela?']]) }
    },
    // Box 8: retell the mall scenes in order (the readers' guide: K.LS.7.1a), then who helped and where (K.R.3.1L)
    comp: {
      title: 'Put the story in order.', titleEs: 'Pon el cuento en orden.', story: 'We Help!',
      // Dec 12: Next is Después on the board (was Luego)
      slots: [{ en: 'First', es: 'Primero' }, { en: 'Next', es: 'Después' }, { en: 'Last', es: 'Al final' }],
      // in story order (the right answer); the board lays them out A, B, C
      cards: [
        { id: 'B', en: 'The boy can’t see his mom.', es: 'El niño no ve a su mamá.', img: I + 'p13.jpg' },
        { id: 'C', en: 'We ask the police officer for help.', es: 'Le pedimos ayuda a la agente de policía.', img: I + 'p14.jpg', help: true },
        { id: 'A', en: 'The boy finds his mom!', es: '¡El niño encuentra a su mamá!', img: I + 'p15.jpg' }
      ],
      pool: ['A', 'B', 'C'],
      helpers: [
        { id: 'firefighter', key: 'A', en: 'firefighter', es: 'bombero', img: I + 'helper-firefighter.jpg', did: 'showing us how to roll up the hose', didEs: 'enseñándonos a enrollar la manguera' },
        { id: 'police', key: 'B', en: 'police officer', es: 'agente de policía', img: I + 'helper-police.jpg', did: 'helping the boy find his mom', didEs: 'ayudando al niño a encontrar a su mamá' }
      ],
      found: 'police',
      places: [
        { id: 'bombas', en: 'Parque de Bombas', es: 'Parque de Bombas', img: I + 'place-bombas.jpg' },
        { id: 'escuela', en: 'school', es: 'escuela', img: I + 'place-escuela.jpg' },
        { id: 'morro', en: 'El Morro', es: 'El Morro', img: I + 'place-morro.jpg' },
        { id: 'plaza', en: 'Plaza Las Américas', es: 'Plaza Las Américas', img: I + 'place-plaza.jpg' }
      ],
      where: 'plaza',
      placeOrder: ['bombas', 'escuela', 'morro', 'plaza'],
      placeSlots: [{ en: 'First', es: 'Primero' }, { en: 'Next', es: 'Después' }, { en: 'Then', es: 'Luego' }, { en: 'Last', es: 'Al final' }],
      modes: 'Point · use AAC · speak · sign · use eye gaze',
      frame: { en: ['The', 'helped the boy at', '.'] },
      followShort: 'who helped the boy at the mall',
      // the comprehension check items, in this story's words (Assess → Comprehension check)
      itemLabels: { C0: 'Identifies a story character', C1: 'Identifies who the boy is looking for (his mom)', C2: 'Recalls a story event', C3: 'Sequences story pictures', C4: 'Communicates how someone helped' },
      asks: { C0: 'Who is in the story?', C1: 'Who is the boy looking for?', C2: 'What happened at the mall?', C3: 'What happened first, next, last?', C4: 'How did the police officer help?' },
      levels: {
        1: { tag: 'Level 1 · Ready', tagEs: 'Nivel 1', title: 'Who helped the boy at the mall?', titleEs: '¿Quién ayudó al niño en el centro comercial?' },
        2: { tag: 'Level 2 · Achieve', tagEs: 'Nivel 2', sub: 'Who helped and where', title: 'Who helped the boy? Where?', titleEs: '¿Quién ayudó al niño? ¿Dónde?',
             ext: 'Tell where the friends went, in order.', extEs: 'Di adónde fueron los amigos, en orden.' },
        3: { tag: 'Level 3 · Soar', tagEs: 'Nivel 3', sub: 'Explain how helpers helped', title: 'Who helped the boy? Where?', titleEs: '¿Quién ayudó al niño? ¿Dónde?',
             ext: 'How did two helpers help differently?', extEs: '¿Cómo ayudaron de manera distinta?', exts: ['order', 'helpers'],
             detail: 'Which detail helped you decide?', detailEs: '¿Qué detalle te ayudó?', detailHow: 'Point to or tell a detail in the picture or story.' }
      }
    },
    // Learn with Pep, Make Sentences Level 1 and the Closing: the reader's own pictures for the Power Words
    words: [
      { en: 'help', es: 'ayudar', img: I + 'p05.jpg' }, { en: 'do', es: 'hacer', img: I + 'p14.jpg' },
      { en: 'see', es: 'ver', img: I + 'p03.jpg' }, { en: 'go', es: 'ir', img: I + 'p02.jpg' }, { en: 'stop', es: 'parar', img: I + 'p07.jpg' }
    ],
    letters: [
      { L: 'H', word: 'help', es: 'ayudar', color: '#2E86D1', img: I + 'p05.jpg' }, { L: 'D', word: 'do', es: 'hacer', color: '#E63946', img: I + 'p14.jpg' },
      { L: 'S', word: 'see', es: 'ver', color: '#3FA35B', img: I + 'p03.jpg' }, { L: 'G', word: 'go', es: 'ir', color: '#7A4FBF', img: I + 'p02.jpg' }
    ],
    notes: {
      // Dec 12: no "Talk to students as teenagers" (an 8th grade note); the date is filled in from the board's calendar
      intro: ['Today · 0–4 min', 'Ask “Who is here?” and mark each student on the iPad as they answer (each first name is written onto the board’s list). Then the feelings check-in: “How do you feel?” Tap a face once for each answer (keys 1–5; counts only, no names). Then “What is the date?”: ask one piece at a time (weekday, month, day, year) and fill each in from the iPad as the class answers, then read it together: “Today is {date}.” Every response mode counts: speech, pointing, gesture, sign, AAC or Spanish.'],
      comp: ['Comprehension', 'Ask “What happened first, next and last?” about the mall: the boy can’t see his mom, we ask the police officer for help, the boy finds his mom. Students move the cards, point, use eye gaze, sign, speak or use AAC (5–8 minutes for the retell and follow-up). Then one follow-up for the level the group read: Level 1 who helped the boy at the mall (police officer or firefighter; answer: police officer); Level 2 who and where (optional: put the four places in order); Level 3 explain how two helpers helped. Close by thanking a helper. Record each student’s first attempt on the iPad (Assess → Comprehension check) before peer answers or feedback; call students on the recheck list first.'],
      read: ['Read together', '“We Help! / ¡Ayudamos!” at the class level from the quick check. Shared and echo reading, one page at a time. Level 3 pages end with a “Talk about it” question. Point to the blue words (go, see, help, do, stop) as you read. The Spanish is under each line.'] }
  };
  // Make Sentences: the same three frames; the helpers are the reader's helpers (Levels 2–3), Level 1 the Power Words
  K.sentences = copy(EIGHT.sentences);
  K.sentences.words.forEach(function(w){ var m = K.words.filter(function(x){ return x.en === w.id; })[0]; if(m) w.img = m.img; });
  K.sentences.bank = [
    { id: 'firefighter', en: 'firefighter', es: 'el bombero', esSee: 'a un bombero', img: I + 'helper-firefighter.jpg' },
    { id: 'teacher', en: 'teacher', es: 'la maestra', esSee: 'a una maestra', img: I + 'helper-teacher.jpg' },
    { id: 'ranger', en: 'park ranger', es: 'el guardaparques', esSee: 'a un guardaparques', img: I + 'helper-ranger.jpg' },
    { id: 'police', en: 'police officer', es: 'la agente de policía', esSee: 'a una agente de policía', img: I + 'helper-police.jpg' }
  ];

  var GRADES = { k: K, '8': EIGHT };
  var LABELS = { k: 'Kindergarten', '8': '8th grade' };
  function read(){ try{ var g = localStorage.getItem('dreams-grade'); return GRADES[g] ? g : 'k'; }catch(e){ return 'k'; } }
  function apply(g){ var S = GRADES[g];
    KEYS.forEach(function(k){ if(k === 'notes') Object.keys(S.notes).forEach(function(n){ W.notes[n] = S.notes[n].slice(); }); else W[k] = copy(S[k]); });
    W.grade = g; W.gradeLabel = LABELS[g]; }
  W.grades = LABELS;
  /** Switch this device to grade g ('k' or '8'): saved, then the page reloads so everything is drawn from the new set. */
  W.setGrade = function(g, noReload){ if(!GRADES[g]) return; try{ localStorage.setItem('dreams-grade', g); }catch(e){}
    if(!noReload) location.reload(); };
  apply(read());
})(window.WEHELP);
