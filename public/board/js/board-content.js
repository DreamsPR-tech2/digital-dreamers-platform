/* We Help! board content.
 * Everything the board shows lives here, so real media can be dropped in without touching the board code.
 * Any `img: null` draws a labelled placeholder tile. To add real art, put the file in site/img/ and set
 * `img: 'img/your-file.png'`.
 *
 * Language rule (everywhere): English in bold, the Spanish equivalent right below it in italics.
 * Give every student-facing string an `en` and an `es` so the board can follow it.
 */
window.WEHELP = {
  unit: { eyebrow: 'Unit 3 · Community Helpers', title: 'We Help!', titleEs: '¡Ayudamos!', anchor: 'We help.', anchorEs: 'Ayudamos.' },
  site: 'Escuela La Esperanza',

  // Box order on the board and in the sidebar (Dec 7: the unified lesson, Dec 1 board + Nov 10 parts). Nine boxes in a
  // 3 × 3 grid; `span` is how many grid columns a box takes (3 per row). `openW: 1.5`: a box that was two columns wide on
  // the 4-column board opens on that wider canvas, so its open layout is the same as before. Box colors are the board's own (Word wall red
  // carries over to Learn with Pep; Make Sentences and Closing keep their Nov 10 navy and gold).
  boxes: [
    { id: 'intro', n: 1, title: 'Today',          es: 'Hoy',                span: 1, color: 'c9', openW: 1.5 },
    { id: 'today', n: 2, title: 'Today we will',  es: 'Hoy vamos a',        span: 1, color: 'c2' },
    { id: 'ready', n: 3, title: 'Brain Break',    es: 'Pausa activa',       span: 1, color: 'c3' },
    { id: 'move',  n: 4, title: 'Move together',  es: 'Nos movemos',        span: 1, color: 'c8', openW: 1.5 },
    { id: 'pep',   n: 5, title: 'Learn with Pep', es: 'Aprende con Pep',    span: 1, color: 'c4' },
    { id: 'sent',  n: 6, title: 'Make Sentences', es: 'Hacemos oraciones',  span: 1, color: 'c6' },
    { id: 'read',  n: 7, title: 'Read together',  es: 'Leemos juntos',      span: 1, color: 'c5', openW: 1.5 },
    { id: 'comp',  n: 8, title: 'Comprehension',  es: 'Comprensión',        span: 1, color: 'c7', openW: 1.5 },
    { id: 'close', n: 9, title: 'Closing',        es: 'Cierre',             span: 1, color: 'c10' }   // cobalt blue (Dec 11; was c9 gold)
  ],

  // Box 1. Today: attendance, the feelings check-in (from the Nov 10 board), then the calendar. Weekdays are written out in full.
  attendance: { en: 'Who is here?', es: '¿Quién está aquí?' },
  // Feelings check-in: one tap per answer on the faces (Box 1 at the start, Box 9 at the close). Counts only, never names.
  feelAsk: { en: 'How do you feel?', es: '¿Cómo te sientes?' },
  feelAskClose: { en: 'How do you feel now?', es: '¿Cómo te sientes ahora?' },
  feelings: [
    // Dec 11: the friends' feelings pictures (art) for the Today check-in; img is the older full-body picture
    // order (Dec 11): happy, sad, calm, excited, mad, so the feelings are mixed up rather than grouped (keys 1–5 follow it)
    { id: 'happy',   en: 'Happy',   es: 'Feliz',      img: 'img/feel-happy.png', art: 'img/emo-happy.png' },
    { id: 'sad',     en: 'Sad',     es: 'Triste',     img: 'img/feel-sad.png', art: 'img/emo-sad.png' },
    { id: 'calm',    en: 'Calm',    es: 'Tranquila',  img: 'img/feel-calm.png', art: 'img/emo-calm.png' },
    { id: 'excited', en: 'Excited', es: 'Emocionada', img: 'img/feel-excited.png', art: 'img/emo-excited.png' },
    { id: 'mad',     en: 'Mad',     es: 'Enojado',    img: 'img/feel-mad.png', art: 'img/emo-mad.png' }
  ],
  weekdays: [
    { en: 'Sunday', es: 'domingo' }, { en: 'Monday', es: 'lunes' }, { en: 'Tuesday', es: 'martes' },
    { en: 'Wednesday', es: 'miércoles' }, { en: 'Thursday', es: 'jueves' }, { en: 'Friday', es: 'viernes' },
    { en: 'Saturday', es: 'sábado' }
  ],

  // Box 2. Today we will: every part of the lesson, 1–5 and 6–9 side by side (Dec 10). Parts 1 and 2 show as done.
  // Dec 1: green rows with the Nov 10 demo's illustrated kids (Pep for Learn with Pep), as on the Nov 10 board
  plan: [
    { box: 'intro', icon: 'breath', art: 'img/illo-ready-trio.png' },
    { box: 'today', icon: 'breath', art: 'img/ov-pep-curious.png' },
    { box: 'ready', icon: 'breath', art: 'img/illo-plan-ready.png' },
    { box: 'move',  icon: 'move',   art: 'img/illo-plan-move.png' },
    { box: 'pep',   icon: 'letters', art: 'img/ov-pep-turn.png' },   // the Learn with Pep box's own graphic (Dec 10)
    { box: 'sent',  icon: 'words',  art: 'img/plan-sentences.png' },
    { box: 'read',  icon: 'book',   art: 'img/illo-plan-read.png' },
    { box: 'comp',  icon: 'order',  art: 'img/ov-pep-think.png' },   // the Comprehension box's own graphic (Dec 10)
    { box: 'close', icon: 'breath', art: 'img/plan-close.png' }
  ],

  // Box 3. Brain Break. The teacher picks one from the iPad, based on how the class is doing.
  // `when` is a hint shown on the iPad only.
  // Brain Break (Dec 11): a loop. The class's feelings from Today's check-in pick the first activity: the board's
  // highlight hops around the grid of three as if at random and lands on the pick (bbFirst in board.js; the same rule
  // is lib/brainbreak.ts). Then the activity, then "How do you feel now?" (bbCheck), then the grid again or Finish,
  // which shows "You are ready to learn!". Each mood tile names its activity: Calm → Simon Says, Excited → finger
  // breathing, Tired → marching in place. `obs` is the one thing the teacher marks per child during that activity.
  // MEDIA: Simon Says uses the three friends listening; finger breathing uses Lily and Pep tracing their fingers.
  bbMoods: [
    { id: 'calm',    en: 'Calm',    es: 'Tranquila',  bb: 'simon',      img: 'img/bb-mood-calm.png' },      // Bella meditating
    { id: 'excited', en: 'Excited', es: 'Emocionados', bb: 'fivefinger', img: 'img/bb-mood-excited.png' },   // Lily jumping
    { id: 'tired',   en: 'Tired',   es: 'Cansados',   bb: 'march',      img: 'img/bb-mood-tired.png' }      // Pep yawning
  ],
  bbCheck: [
    { id: 'happy', en: 'Happy', es: 'Feliz' }, { id: 'sad', en: 'Sad', es: 'Triste' },
    { id: 'mad', en: 'Mad', es: 'Enojado' }, { id: 'calm', en: 'Calm', es: 'Tranquila' }
  ],
  bbReady: { en: 'Congratulations! You are ready to learn!', es: '¡Felicidades! ¡Están listos para aprender!', img: 'img/illo-ready-trio.png' },
  brainBreaks: [
    { id: 'simon',     en: 'Simon Says',          es: 'Simón dice',              art: 'img/bb-simon.png', wide: true,   // the three friends listening (Dec 11); a wide picture
      how: 'Move only when Simon says!', howEs: '¡Muévete sólo cuando Simón lo dice!',
      when: 'When the class is calm', time: 'Until the teacher taps Finish', timeEs: 'Hasta que la maestra termine' },
    { id: 'fivefinger', en: 'Finger Breathing',   es: 'Respiración con los dedos', art: 'img/bb-fivefinger.png',   // Lily and Pep tracing their fingers (Dec 11)
      how: 'Up: breathe in. Down: out.', howEs: 'Sube: inhala. Baja: exhala.',
      when: 'When the class is excited', time: '5 fingers', timeEs: '5 dedos' },
    { id: 'march',     en: 'Marching in Place',  es: 'Marchar en el lugar',     img: 'img/bb-march-v2.jpg', art: 'img/ov-bella-march.png',
      frames: [['img/illo-march-st-1.png', 'img/illo-march-st-2.png', 'img/illo-march-st-3.png'], ['img/illo-march-se-1.png', 'img/illo-march-se-2.png', 'img/illo-march-se-3.png']],
      how: 'Lift one knee, then lift the other knee.', howEs: 'Levanta una rodilla y después levanta la otra.',
      when: 'When the class is tired', time: '1 minute', timeEs: '1 minuto' }
  ],

  // Box 4. "Let's Explore Puerto Rico" (Dec 1 game guide v4, platform version: GO and STOP only). Spin, GO to the sign doing its action, freeze on STOP.
  // Place photos are from the game guide v4 "Choose a Place" board. The board names each place by its Spanish name only
  // (`landmark`, Nov 30 team review); `en`/`es` are for the iPad. After the wheel spins, the game directions are English only.
  game: {
    title: 'Let’s Explore Puerto Rico', titleEs: '¡Exploremos Puerto Rico!',
    closeQ: null, closeQEs: null   // the closing “Who helps here?” was removed (Nov 30)
  },
  places: [
    // Dec 12: the school is named as on printed Place Card 2 and in the readers (was Escuela La Esperanza); same photo and colour
    { id: 'school', landmark: 'San Agustín', city: 'San Juan', color: '#2E86D1', img: 'img/place-school.jpg',
      en: 'School', es: 'Escuela',
      goEn: 'Go to the school.', goEs: 'Ve a la escuela.',
      helper: 'teacher', helperEs: 'maestra',
      move: 'Open the book.', moveEs: 'Abre el libro.',
      how: 'Arms together, then open wide.', howEs: 'Junta los brazos y ábrelos.' },
    { id: 'mall', landmark: 'Plaza las Américas', city: 'San Juan', color: '#E2559A', img: 'img/place-mall.jpg',
      en: 'Mall', es: 'Centro comercial',
      goEn: 'Go to the mall.', goEs: 'Ve al centro comercial.',
      helper: 'cashier', helperEs: 'cajero',
      move: 'Scan the groceries.', moveEs: 'Escanea la compra.',
      how: 'Hold the item. Twist side to side.', howEs: 'Sostén el artículo. Gira de lado a lado.' },
    { id: 'fort', landmark: 'El Morro', city: 'San Juan', color: '#3FA35B', img: 'img/place-fort.jpg',
      en: 'Fort', es: 'Fuerte',
      goEn: 'Go to the fort.', goEs: 'Ve al fuerte.',
      helper: 'park ranger', helperEs: 'guardaparques',
      move: 'Look out.', moveEs: 'Mira a lo lejos.',
      how: 'Hand over eyes. Turn left, then right.', howEs: 'Mano sobre los ojos. Gira a la izquierda y a la derecha.' },
    { id: 'firehouse', landmark: 'Parque de Bombas', city: 'Ponce', color: '#E63946', img: 'img/place-firehouse.jpg',
      en: 'Firehouse', es: 'Estación de bomberos',
      goEn: 'Go to the firehouse.', goEs: 'Ve a la estación de bomberos.',
      helper: 'firefighter', helperEs: 'bombero',
      move: 'Pick up and carry.', moveEs: 'Levanta y carga.',
      how: 'Reach down, then lift up. Seated: lean forward.', howEs: 'Baja las manos y levanta. Sentado: inclínate hacia adelante.' }
  ],
  // The game cues, in order: GO starts the moving, STOP freezes, GO starts again
  cues: [
    { id: 'go',   en: 'GO',   es: '¡Ve!' },
    { id: 'stop', en: 'STOP', es: '¡Para!' }
  ],

  // Box 5. Learn with Pep, part 2: the letters (part 1 is the Power Words below). The letter cards show the letter and its
  // picture only, never the word.
  letters: [
    { L: 'H', word: 'help', es: 'ayudar', color: '#2E86D1', img: 'img/word-help.jpg' },
    { L: 'D', word: 'do',   es: 'hacer', color: '#E63946', img: 'img/word-do.jpg' },
    { L: 'S', word: 'see',  es: 'ver',   color: '#3FA35B', img: 'img/word-see.jpg' },
    { L: 'G', word: 'go',   es: 'ir',    color: '#7A4FBF', img: 'img/word-go.jpg' }
  ],
  // Box 5. Learn with Pep, part 1: the five Power Words, one at a time. The speaker button says the English word aloud.
  // Photos and Spanish (infinitives: ayudar, hacer, ver, ir, parar) from the Power Word cards (Nov 27). Letters reuse them.
  words: [
    { en: 'help', es: 'ayudar', img: 'img/word-help.jpg' },
    { en: 'do',   es: 'hacer', img: 'img/word-do.jpg' },
    { en: 'see',  es: 'ver',   img: 'img/word-see.jpg' },
    { en: 'go',   es: 'ir',    img: 'img/word-go.jpg' },
    { en: 'stop', es: 'parar', img: 'img/word-stop.jpg' }
  ],

  // Box 7. Read together: "The Lost Phone / El celular perdido" (final mini reader, Nov 30 2026), one version per level.
  // All three levels share the same 12 story pictures (img/reader/p03–p14, the final reader's own images) and end on
  // "The End / Fin" with the cover.
  // Story pages: book pages x-03 to x-14 (`no` is the page number printed in the paper book), text as in the final reader.
  // `seq` is no longer used by box 8 (it orders the class packet's three story cards); kept for older boards.
  book: { title: 'The Lost Phone', titleEs: 'El celular perdido', by: 'Lily tells the story with Pep and Bella.', byEs: 'Lily relata el cuento con Pep y Bella.', cover: 'img/reader/cover-final.jpg' },
  bigWords: ['go', 'see', 'help', 'do', 'stop'],
  readers: {
    1: { label: 'Level 1', labelEs: 'Nivel 1', kind: 'Short sentences', kindEs: 'Oraciones cortas', seq: { 2: [1, 9], 3: [1, 2, 9], 5: [1, 2, 5, 8, 9] }, pages: [
      { no: '1-03', time: '12:00 p.m.', timeEs: '12:00 p.m.', img: 'img/reader/p03.jpg',
        en: 'It is Tuesday. Class is over. Time to go!',
        es: 'Es martes. Terminó la clase. ¡Hora de irnos!' },
      { no: '1-04', time: '12:01 p.m.', timeEs: '12:01 p.m.', img: 'img/reader/p04.jpg',
        en: 'I look in my bag. No phone! What do I do?',
        es: 'Miro en mi mochila. ¡No hay celular! ¿Qué hago?' },
      { no: '1-05', time: '12:02 p.m.', timeEs: '12:02 p.m.', img: 'img/reader/p05.jpg',
        en: 'I need help. I go to my teacher.',
        es: 'Necesito ayuda. Voy a ver a mi maestra.' },
      { no: '1-06', time: '12:05 p.m.', timeEs: '12:05 p.m.', img: 'img/reader/p06.jpg',
        en: '“Stop and think,” she says. I stop. The clinic! I was there this morning.',
        es: '“Para y piensa”, ella dice. Paro. ¡La clínica! Estuve allí esta mañana.' },
      { no: '1-07', time: '12:07 p.m.', timeEs: '12:07 p.m.', img: 'img/reader/p07.jpg',
        en: 'Pep and Bella help. First, we go to the clinic.',
        es: 'Pep y Bella ayudan. Primero, vamos a la clínica.' },
      { no: '1-08', time: '12:20 p.m.', timeEs: '12:20 p.m.', img: 'img/reader/p08.jpg',
        en: 'I see the doctor. We look. No phone!',
        es: 'Veo a la doctora. Buscamos. ¡No hay celular!' },
      { no: '1-09', time: '12:30 p.m.', timeEs: '12:30 p.m.', img: 'img/reader/p09.jpg',
        en: 'Next, we go to the supermarket. I see a worker.',
        es: 'Luego, vamos al supermercado. Veo a un empleado.' },
      { no: '1-10', time: '12:33 p.m.', timeEs: '12:33 p.m.', img: 'img/reader/p10.jpg',
        en: '“No phone,” he says. “Go ask the street sweeper.”',
        es: '“No hay celular”, dice. “Pregúntele al barrendero”.' },
      { no: '1-11', time: '12:40 p.m.', timeEs: '12:40 p.m.', img: 'img/reader/p11.jpg',
        en: 'Last, we go to the bus stop. “I found a phone!” says the street sweeper.',
        es: 'Por último, vamos a la parada de autobús. “¡Encontré un celular!”, dice el barrendero.' },
      { no: '1-12', time: '12:43 p.m.', timeEs: '12:43 p.m.', img: 'img/reader/p12.jpg',
        en: 'I see my blue phone. “Thank you, street sweeper! You help us.”',
        es: '¡Veo mi celular azul! “¡Gracias, barrendero! Ud. nos ayuda”.' },
      { no: '1-13', time: 'Later', timeEs: 'Más tarde', img: 'img/reader/p13.jpg',
        en: 'First, we stop. Next, we go. Last, we got help.',
        es: 'Primero, paramos. Luego, vamos. Por último, nos ayudaron.' },
      { no: '1-14', time: '2:00 p.m.', timeEs: '2:00 p.m.', img: 'img/reader/p14.jpg',
        en: 'At home, I charge my phone. Twelve missed calls. All from Mom!',
        es: 'En casa, cargo mi celular. ¡Doce llamadas perdidas! ¡Todas de mamá!' },
      { end: true, img: 'img/reader/cover-final.jpg', en: 'The End', es: 'Fin' } ] },
    2: { label: 'Level 2', labelEs: 'Nivel 2', kind: 'Longer sentences', kindEs: 'Oraciones más largas', seq: { 2: [1, 9], 3: [1, 2, 9], 5: [1, 2, 5, 8, 9] }, pages: [
      { no: '2-03', time: '12:00 p.m.', timeEs: '12:00 p.m.', img: 'img/reader/p03.jpg',
        en: 'It is Tuesday at noon, and our class is over. Everyone packs up. It is time to go home!',
        es: 'Es martes al mediodía y nuestra clase terminó. Todos guardan sus cosas. ¡Es hora de irnos a casa!' },
      { no: '2-04', time: '12:01 p.m.', timeEs: '12:01 p.m.', img: 'img/reader/p04.jpg',
        en: 'I look inside my bag, but my blue phone is not there! I feel very worried. What do I do now?',
        es: 'Miro dentro de mi mochila, ¡pero mi celular azul no está ahí! Me preocupo mucho. ¿Qué hago ahora?' },
      { no: '2-05', time: '12:02 p.m.', timeEs: '12:02 p.m.', img: 'img/reader/p05.jpg',
        en: 'I need help to find my phone, and I go to my teacher and tell her the problem.',
        es: 'Necesito ayuda para encontrar mi celular, y voy a ver a mi maestra y le digo el problema.' },
      { no: '2-06', time: '12:03 p.m.', timeEs: '12:03 p.m.', img: 'img/reader/p06.jpg',
        en: '“Stop and think about your morning,” my teacher says. I stop and remember the clinic! I was there before school.',
        es: '«Para y piensa de tu mañana», dice mi maestra. Paro y recuerdo la clínica. ¡Estuve allí antes de la escuela!' },
      { no: '2-07', time: '12:05 p.m.', timeEs: '12:05 p.m.', img: 'img/reader/p07.jpg',
        en: 'My friends Pep and Bella want to help me look. First, we go together to the clinic down the street.',
        es: 'Mis amigos Pep y Bella quieren ayudarme a buscar. Primero, vamos juntos a la clínica cerca de la escuela.' },
      { no: '2-08', time: '12:10 p.m.', timeEs: '12:10 p.m.', img: 'img/reader/p08.jpg',
        en: 'Inside the clinic, I see a kind doctor. We look on the chairs and under the desk, but there is no phone!',
        es: 'Dentro de la clínica, veo a una doctora muy amable. Buscamos en las sillas y debajo del escritorio, ¡pero no hay ningún celular!' },
      { no: '2-09', time: '12:15 p.m.', timeEs: '12:15 p.m.', img: 'img/reader/p09.jpg',
        en: 'Next, we go to the supermarket where I bought fruit this morning. Near the door, I see a store worker.',
        es: 'Luego, vamos al supermercado donde compré fruta esta mañana. Cerca de la puerta, veo a un empleado de la tienda.' },
      { no: '2-10', time: '12:16 p.m.', timeEs: '12:16 p.m.', img: 'img/reader/p10.jpg',
        en: '“Sorry, there is no phone here,” the worker says. “Go outside and ask the street sweeper by the corner.”',
        es: '«Lo siento, aquí no hay ningún celular», dice el empleado. «Vayan afuera y pregúntenle al barrendero en la esquina».' },
      { no: '2-11', time: '12:17 p.m.', timeEs: '12:17 p.m.', img: 'img/reader/p11.jpg',
        en: 'Last, we go to the bus stop. “Good news! I found a phone on the bench!” says the street sweeper.',
        es: 'Por último, vamos a la parada de autobús en la esquina. «¡Buenas noticias! ¡Encontré un celular en el banco!», dice el barrendero.' },
      { no: '2-12', time: '12:18 p.m.', timeEs: '12:18 p.m.', img: 'img/reader/p12.jpg',
        en: 'I see my blue phone in his hand and smile! “Thank you, street sweeper! You help us so much.”',
        es: '¡Veo mi celular azul en su mano y sonrío! «¡Muchas gracias, barrendero! Usted nos ayuda mucho».' },
      { no: '2-13', time: '12:19 p.m.', timeEs: '12:19 p.m.', img: 'img/reader/p13.jpg',
        en: 'Our plan worked! First, we stop to think. Next, we go to look. Last, we got help from our community.',
        es: '¡Nuestro plan funcionó! Primero, paramos a pensar. Luego, vamos a buscar. Por último, nuestra comunidad nos ayudó.' },
      { no: '2-14', time: '1:00 p.m.', timeEs: '1:00 p.m.', img: 'img/reader/p14.jpg',
        en: 'At home, I plug in my phone to charge it. I have twelve missed calls from Mom, so I call her right back!',
        es: 'En casa, conecto mi celular para cargarlo. ¡Tengo doce llamadas perdidas de mamá, así que la llamo enseguida!' },
      { end: true, img: 'img/reader/cover-final.jpg', en: 'The End', es: 'Fin' } ] },
    3: { label: 'Level 3', labelEs: 'Nivel 3', kind: 'Story', kindEs: 'Cuento', seq: { 2: [1, 9], 3: [1, 2, 9], 5: [1, 2, 5, 8, 9] }, pages: [
      { no: '3-03', time: '12:00 p.m.', timeEs: '12:00 p.m.', img: 'img/reader/p03.jpg',
        en: 'It is Tuesday at noon, and our morning English class is finally over. As everyone packs up their notebooks and pencils, I grab my coat. Now it is time to go home for lunch!',
        es: 'Es martes al mediodía y nuestra clase de inglés de la mañana por fin terminó. Mientras todos guardan sus cuadernos y lápices, tomo mi abrigo. ¡Ahora es hora de irnos a casa a almorzar!' },
      { no: '3-04', time: '12:01 p.m.', timeEs: '12:01 p.m.', img: 'img/reader/p04.jpg',
        en: 'Before leaving the classroom, I look deep inside my bag, because I want to check my messages. My blue phone is missing! My heart beats fast. What do I do to find it?',
        es: 'Antes de salir del salón, miro en el fondo de mi mochila porque quiero revisar mis mensajes. ¡No encuentro mi celular azul! Mi corazón late muy rápido. ¿Qué hago para encontrarlo?' },
      { no: '3-05', time: '12:02 p.m.', timeEs: '12:02 p.m.', img: 'img/reader/p05.jpg',
        en: 'I know I cannot solve this problem all by myself, and I really need help right away. Instead of panicking, I go straight to my teacher’s desk and explain that my phone is gone.',
        es: 'Sé que no puedo resolver este problema por mi cuenta y de verdad necesito ayuda de inmediato. En lugar de entrar en pánico, voy directo a ver a mi maestra y le explico que perdí mi celular.' },
      { no: '3-06', time: '12:03 p.m.', timeEs: '12:03 p.m.', img: 'img/reader/p06.jpg',
        en: '“Stop and think carefully about where you went before school,” my teacher says. I stop, take a deep breath, and remember the health clinic! I was there with my bag this morning.',
        es: '“Para y piensa con calma adónde fuiste antes de la escuela”, me dice mi maestra. Paro, respiro profundo y recuerdo la clínica de salud. ¡Estuve allí con mi mochila esta mañana!' },
      { no: '3-07', time: '12:05 p.m.', timeEs: '12:05 p.m.', img: 'img/reader/p07.jpg',
        en: 'When my classmates Pep and Bella hear what happened, they offer to help me retrace my steps. First, we go down the street to the neighborhood clinic.',
        es: 'Cuando mis compañeros Pep y Bella escuchan lo que pasó, ofrecen ayudarme a volver sobre mis pasos. Primero, vamos por la calle hacia la clínica del vecindario.' },
      { no: '3-08', time: '12:10 p.m.', timeEs: '12:10 p.m.', img: 'img/reader/p08.jpg',
        en: 'As soon as we walk into the waiting room, I see the friendly doctor from earlier. Together, we check the chairs, the counter, and under the desk, but there is still no phone!',
        es: 'Tan pronto como entramos en la sala de espera veo a la doctora amable que estaba allí antes. Juntos revisamos las sillas, el mostrador y debajo del escritorio, ¡pero todavía no aparece ningún celular!' },
      { no: '3-09', time: '12:15 p.m.', timeEs: '12:15 p.m.', img: 'img/reader/p09.jpg',
        en: 'Next, we go two blocks to the supermarket where I bought fresh fruit before school. Right beside the entrance, I see a helpful store worker and I ask him if he found a phone.',
        es: 'Luego, vamos dos cuadras hasta el supermercado donde compré fruta fresca antes de ir a la escuela. Al lado de la entrada, veo a un empleado atento y le pregunto si encontró un celular.' },
      { no: '3-10', time: '12:16 p.m.', timeEs: '12:16 p.m.', img: 'img/reader/p10.jpg',
        en: '“Nobody turned in a lost phone inside the store today,” the worker replies. “Go check with the street sweeper near the corner, because he notices everything on the sidewalk.”',
        es: '“Nadie entregó un celular perdido dentro de la tienda hoy”, responde el empleado. “Vayan a hablar y pregúntenle al barrendero cerca de la esquina, porque él se fija en todo lo que hay en la acera”.' },
      { no: '3-11', time: '12:17 p.m.', timeEs: '12:17 p.m.', img: 'img/reader/p11.jpg',
        en: 'Last, we go quickly to the bus stop at the end of the block. Before I even finish my question, the street sweeper smiles and says, “I found a blue phone on that bench!”',
        es: 'Por último, vamos rápido a la parada de autobús al final de la cuadra. Antes de terminar mi pregunta, el barrendero sonríe y dice: «¡Encontré un celular azul sobre este banco!».' },
      { no: '3-12', time: '12:18 p.m.', timeEs: '12:18 p.m.', img: 'img/reader/p12.jpg',
        en: 'I see my blue phone in his hand and let out a huge sigh of relief! “Thank you, street sweeper! You help us and keep our whole neighborhood connected.”',
        es: '¡Veo mi celular azul en su mano y suelto un gran suspiro de alivio! «¡Muchísimas gracias, barrendero! Usted nos ayuda y cuida a todo nuestro vecindario».' },
      { no: '3-13', time: '12:19 p.m.', timeEs: '12:19 p.m.', img: 'img/reader/p13.jpg',
        en: 'Staying calm made all the difference today! First, we stop to think clearly. Next, we go step by step to each place. Last, we got help from caring people in our community.',
        es: '¡Mantener la calma hizo toda la diferencia hoy! Primero, paramos para pensar con claridad. Luego, vamos paso a paso a cada lugar. Por último, nos ayudaron personas atentas de nuestra comunidad.' },
      { no: '3-14', time: '1:00 p.m.', timeEs: '1:00 p.m.', img: 'img/reader/p14.jpg',
        en: 'When I finally arrive at home, I plug in my dead phone so the battery can charge. As the screen lights up with twelve missed calls from Mom, I call her right away!',
        es: 'Cuando por fin llego a casa, conecto mi celular apagado para que se cargue la batería. En cuanto la pantalla se ilumina con doce llamadas perdidas de mamá, ¡la llamo enseguida!' },
      { end: true, img: 'img/reader/cover-final.jpg', en: 'The End', es: 'Fin' } ] }
  },

  // Box 6. Make Sentences (ported from the Nov 10 board's three-level sentence frames, with this unit's words).
  // Dec 11: Level 1 "We ___." with the five Power Words (the anchor sentence "We help."), Level 2 "I see a ___." /
  // "Veo a ___." and Level 3 "The ___ helps us." with the helpers. Each level has its own word bank (`bank`: the key of
  // the list below). The class picks a word to fill the blank. Every mode counts.
  sentences: {
    ask: 'Make a sentence.', askEs: 'Haz una oración.',
    levels: {
      1: { tag: 'Level 1', tagEs: 'Nivel 1', en: ['We', '.'], es: ['Nosotros', '.'], bank: 'words' },
      2: { tag: 'Level 2', tagEs: 'Nivel 2', en: ['I see a', '.'], es: ['Veo', '.'], bank: 'bank', esKey: 'esSee' },   // "Veo a la maestra", "Veo al barrendero"
      3: { tag: 'Level 3', tagEs: 'Nivel 3', en: ['The', 'helps us.'], es: ['', 'nos ayuda.'], bank: 'bank' }
    },
    // Level 1: the Power Words, with the Spanish "we" form (Nosotros ayudamos)
    words: [
      { id: 'help', en: 'help', es: 'ayudamos', img: 'img/word-help.jpg' },
      { id: 'do',   en: 'do',   es: 'hacemos',  img: 'img/word-do.jpg' },
      { id: 'see',  en: 'see',  es: 'vemos',    img: 'img/word-see.jpg' },
      { id: 'go',   en: 'go',   es: 'vamos',    img: 'img/word-go.jpg' },
      { id: 'stop', en: 'stop', es: 'paramos',  img: 'img/word-stop.jpg' }
    ],
    // Levels 2 and 3: the community helpers
    bank: [
      { id: 'teacher',     en: 'teacher',        es: 'la maestra',    esSee: 'a la maestra',  img: 'img/place-school.jpg' },
      { id: 'doctor',      en: 'doctor',         es: 'la doctora',    esSee: 'a la doctora',  img: 'img/comp/helper-doctor.jpg' },
      { id: 'sweeper',     en: 'street sweeper', es: 'el barrendero', esSee: 'al barrendero', img: 'img/comp/helper-sweeper.jpg' },
      { id: 'cashier',     en: 'cashier',        es: 'el cajero',     esSee: 'al cajero',     img: 'img/place-mall.jpg' },
      { id: 'firefighter', en: 'firefighter',    es: 'el bombero',    esSee: 'al bombero',    img: 'img/place-firehouse.jpg' }
    ],
    modes: 'Say it · point · build it with cards · write · dictate · AAC'
  },

  // Box 9. Closing. Dec 11: a review, "What we learned today": the Power Words and the letter sounds (board.js). The exit
  // ticket, feelings check-out and angel moment are off the board for now (their text is kept so they can come back).
  closing: {
    learned: 'What we learned today', learnedEs: 'Lo que aprendimos hoy',
    title: 'Angel moment', titleEs: 'Momento de ángel', img: 'img/angel-moment.png',
    how: 'Make angel wings: thumbs crossed, fingers spread.', howEs: 'Haz alas de ángel: pulgares cruzados, dedos abiertos.',
    exit: 'One last question', exitEs: 'Una última pregunta'
  },

  // Box 8. Comprehension, from the Dec 1 Classroom Retell and Vocabulary Packet (Nov 30 2026).
  // Every level starts with the same primary activity: put the three story cards in order (packet p. 3/7). Then one
  // follow-up for the level the group read: Level 1 Ready (p. 4), Level 2 Achieve (p. 5), Level 3 Soar (p. 6).
  // Pictures are the packet's own (img/comp/). Answer key: First B, Next C, Last A; the street sweeper found the phone
  // by the bus stop; optional place order clinic → supermarket → bus stop.
  sequenceCount: { 1: 3, 2: 3, 3: 3 },
  comp: {
    title: 'Put the story in order.', titleEs: 'Pon el cuento en orden.', story: 'The Lost Phone',
    // Dec 12: Next is Después on the board (was Luego)
    slots: [{ en: 'First', es: 'Primero' }, { en: 'Next', es: 'Después' }, { en: 'Last', es: 'Al final' }],
    // in story order (the right answer); the board lays them out A, B, C
    cards: [
      { id: 'B', en: 'No phone.', es: 'No hay celular.', img: 'img/comp/card-b.jpg' },
      { id: 'C', en: 'I ask for help.', es: 'Pido ayuda.', img: 'img/comp/card-c.jpg', help: true },
      { id: 'A', en: 'My phone!', es: '¡Mi celular!', img: 'img/comp/card-a.jpg' }
    ],
    pool: ['A', 'B', 'C'],
    helpers: [
      { id: 'doctor',  key: 'A', en: 'doctor', es: 'doctora', img: 'img/comp/helper-doctor.jpg', did: 'checked the desk at the clinic', didEs: 'revisó el escritorio en la clínica' },
      { id: 'sweeper', key: 'B', en: 'street sweeper', es: 'barrendero', img: 'img/comp/helper-sweeper.jpg', did: 'found the phone and kept it safe', didEs: 'encontró el celular y lo cuidó' }
    ],
    found: 'sweeper',
    places: [
      { id: 'busstop', en: 'bus stop', es: 'parada de autobús', img: 'img/comp/place-busstop.jpg', pos: '30% 0%' },
      { id: 'clinic', en: 'clinic', es: 'clínica', img: 'img/comp/place-clinic.jpg' },
      { id: 'supermarket', en: 'supermarket', es: 'supermercado', img: 'img/comp/place-supermarket.jpg' }
    ],
    where: 'busstop',
    placeOrder: ['clinic', 'supermarket', 'busstop'],
    placeSlots: [{ en: 'First', es: 'Primero' }, { en: 'Next', es: 'Después' }, { en: 'Last', es: 'Por último' }],
    modes: 'Point · use AAC · speak · sign · use eye gaze',
    levels: {
      1: { tag: 'Level 1 · Ready', tagEs: 'Nivel 1', title: 'Who found Lily’s phone?', titleEs: '¿Quién encontró el celular de Lily?' },
      2: { tag: 'Level 2 · Achieve', tagEs: 'Nivel 2', sub: 'Who helped and where', title: 'Who found the phone? Where?', titleEs: '¿Quién encontró el celular? ¿Dónde?',
           ext: 'Tell where Lily looked in order.', extEs: 'Di dónde buscó Lily, en orden.' },
      3: { tag: 'Level 3 · Soar', tagEs: 'Nivel 3', sub: 'Explain how helpers helped', title: 'Who found the phone? Where?', titleEs: '¿Quién encontró el celular? ¿Dónde?',
           ext: 'How did two helpers help differently?', extEs: '¿Cómo ayudaron de manera distinta?',
           // Level 3 also has the Level 2 place order (Nov 30): the teacher picks which extension shows
           exts: ['order', 'helpers'],
           detail: 'Which detail helped you decide?', detailEs: '¿Qué detalle te ayudó?', detailHow: 'Point to or tell a detail in the picture or story.' }
    }
  },

  // Helper notes (N key). Never shown to students unless toggled.
  notes: {
    intro: ['Today · 0–4 min', 'Ask “Who is here?” and mark each student on the iPad as they answer (each first name is written onto the board’s list). Then the feelings check-in: “How do you feel?” Tap a face once for each answer (keys 1–5; counts only, no names). Then “What is the date?”: ask one piece at a time (weekday, month, day, year) and fill each in from the iPad as the class answers, then read it together: “Today is {date}.” Every response mode counts: speech, pointing, gesture, sign, AAC or Spanish. Talk to students as teenagers.'],
    today: ['Today we will · 4–5 min', 'Point to each part of the plan as you name it. The assistant starts pulling students for the initial screen.'],
    ready: ['Brain Break · 5–7 min', 'Tap “Pick the first Brain Break” on the iPad: the class check-in picks it. After each activity, tap Finish, ask “How do you feel now?”, then pick another or Finish Brain Break. Show, say one short direction at a time, wait at least 5 seconds. Seated and standing are equal. Never require eye contact or full range of motion. Stop for pain, dizziness, shortness of breath or loss of balance.'],
    move:  ['Move together · 7–22 min', 'Show the four places first. Then start the game: spin, “First, go to ___.” GO: everyone goes and does the place’s action, seated or standing. STOP: everyone freezes for 3 seconds. GO again to keep playing. The assistant marks each child for each STOP in Assess → Executive function. A new student spins each time. Close: “We did it! We help!”'],
    pep:   ['Learn with Pep', 'Part 1, the Power Words: go through the five words one at a time (↑/↓ or the iPad). Show the picture, press the speaker so everyone hears the English word, then the class says it. Part 2, the letters: keep going (↓ after the last word, or T) through H, D, S, G. Show the letter and picture, press S to hear the letter and its word, then the class says it. Whole-class responses; the scan is the picture-card answer.'],
    sent:  ['Make Sentences', 'Pick the level (1–3): Level 1 “We ___.” with the Power Words, Level 2 “I see a ___.” and Level 3 “The ___ helps us.” with the helpers. Show the frame, then the class picks a word from the bank (←/→ or tap) to fill the blank. Each focus child makes their own sentence: say it, point, build it with cards, write, dictate or AAC. Record each focus child on the iPad.'],
    read:  ['Read together', '“The Lost Phone” at the class level from the quick check. Shared and echo reading, two pages at a time; the page numbers match the paper books (1-03, 2-03, 3-03…). Point to the blue words (go, see, help, do, stop) as you read. The Spanish is under each line.'],
    close: ['Closing · 2 min', 'What we learned today: point to each Power Word (left) and each letter sound (right) and say it together. Celebrate participation.'],
    comp:  ['Comprehension', 'Ask “What happened first, next and last?” Students move the cards, point, use eye gaze, sign, speak or use AAC (5–8 minutes for the retell and follow-up). Then one follow-up for the level the group read: Level 1 who found the phone; Level 2 who and where (optional: order the three places); Level 3 explain how a detail shows who found it. Close by thanking a helper. Record each student’s first attempt on the iPad (Assess → Comprehension check) before peer answers or feedback; call students on the recheck list first.']
  }
};
