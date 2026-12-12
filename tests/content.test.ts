// Board content checks (Dec 12): every place, reader page and sentence card has its picture, in both grades. Run: npm test
// (A comment placed mid-line once cut the school stop's photo and colour off the Move together game.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

function load(grade: string) {
  const store: Record<string, string> = { 'dreams-grade': grade };
  const window: any = {};
  const ctx = vm.createContext({ window, localStorage: { getItem: (k: string) => store[k] ?? null, setItem: () => {} }, location: { reload() {} }, JSON });
  for (const f of ['board-content.js', 'content-k.js']) vm.runInContext(readFileSync(new URL('../public/board/js/' + f, import.meta.url), 'utf8'), ctx);
  return window.WEHELP;
}
const exists = (img: string) => existsSync(new URL('../public/board/' + img, import.meta.url));

test('the Move together places each have a name, colour and photo', () => {
  const W = load('k');
  for (const p of W.places) { assert.ok(p.landmark, p.id); assert.ok(p.color, p.id + ' colour'); assert.ok(p.img && exists(p.img), p.id + ' photo'); }
  assert.equal(W.places.find((p: any) => p.id === 'school').landmark, 'San Agustín');
});

for (const grade of ['k', '8']) {
  test(`grade ${grade}: every reader page, comprehension card and sentence card has its picture`, () => {
    const W = load(grade);
    assert.equal(W.grade, grade);
    for (const L of [1, 2, 3]) for (const pg of W.readers[L].pages) assert.ok(pg.img && exists(pg.img), `Level ${L} ${pg.no || 'end'}`);
    for (const c of W.comp.cards) assert.ok(exists(c.img), c.id);
    for (const k of ['words', 'bank']) for (const w of W.sentences[k]) assert.ok(w.img && exists(w.img), w.id);
  });
}

test('kindergarten: the Today note has no 8th grade line and a live date', () => {
  const W = load('k');
  assert.doesNotMatch(W.notes.intro[1], /teenagers|December 1, 2026/);
  assert.match(W.notes.intro[1], /\{date\}/);
  assert.doesNotMatch(W.notes.comp[1], /Lily|phone/);
});

test('kindergarten: the comprehension check questions are about the mall story, not the lost phone', () => {
  const W = load('k');
  for (const k of ['C0', 'C1', 'C2', 'C3', 'C4']) {
    assert.doesNotMatch(W.comp.asks[k] + ' ' + W.comp.itemLabels[k], /lost|phone|Lily/i, k);
  }
  assert.match(W.comp.asks.C1, /looking for/);
});

test('Box 8: "Next" is Después on the board in both grades (Dec 12)', () => {
  for (const g of ['k', '8']) {
    const W = load(g);
    assert.equal(W.comp.slots.find((s: any) => s.en === 'Next').es, 'Después', g);
    assert.equal(W.comp.placeSlots.find((s: any) => s.en === 'Next').es, 'Después', g);
  }
});
