import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build, current, champion, roundName, roundProgress, beaten, pick, seedOrder, type Entry, type Pick } from '../src/lib/bracket';
import { deal, tally, canCall, makeCall, type Item } from '../src/lib/keep4';

const entries = (n: number): Entry[] => Array.from({ length: n }, (_, i) => ({ id: `e${i + 1}`, name: `T${i + 1}` }));
const names = (r: ReturnType<typeof build>, round: number) =>
  r[round].map((m) => [m.a === null ? 'bye' : m.a?.entry.name, m.b === null ? 'bye' : m.b?.entry.name]);

test('standard seeding pairs top against bottom', () => {
  assert.deepEqual(seedOrder(4), [1, 4, 2, 3]);
  assert.deepEqual(seedOrder(8), [1, 8, 4, 5, 2, 7, 3, 6]);
  assert.deepEqual(names(build(entries(4), []), 0), [['T1', 'T4'], ['T2', 'T3']]);
});

test('byes go to the top seeds and advance on their own', () => {
  const r = build(entries(6), []);
  assert.deepEqual(names(r, 0), [['T1', 'bye'], ['T4', 'T5'], ['T2', 'bye'], ['T3', 'T6']]);
  assert.equal(r[1][0].a?.entry.name, 'T1');
  assert.equal(r[1][1].a?.entry.name, 'T2');
  assert.equal(current(r)?.key, '0-1');
  assert.deepEqual(roundProgress(r, 0), { total: 2, done: 0 });
});

test('a full 8-team bracket plays to a champion', () => {
  const list = entries(8);
  let picks: Pick[] = [];
  for (let guard = 0; guard < 20; guard++) {
    const m = current(build(list, picks));
    if (!m) break;
    picks = pick(list, picks, m.key, 'a'); // top side always wins
  }
  const r = build(list, picks);
  assert.equal(picks.length, 7);
  assert.equal(champion(r)?.entry.name, 'T1');
  assert.deepEqual(beaten(r, champion(r)!).map((s) => s.entry.name), ['T8', 'T4', 'T2']);
  assert.equal(roundName(r, 0), 'Quarters');
  assert.equal(roundName(r, 1), 'Semis');
  assert.equal(roundName(r, 2), 'Final');
});

test('later rounds open once both feeders are decided, and picks cannot repeat', () => {
  const list = entries(4);
  let picks = pick(list, [], '0-0', 'b');
  assert.equal(build(list, picks)[1][0].open, false);
  assert.equal(pick(list, picks, '0-0', 'a'), picks); // already decided
  picks = pick(list, picks, '0-1', 'a');
  const r = build(list, picks);
  assert.equal(r[1][0].open, true);
  assert.equal(r[1][0].a?.entry.name, 'T4');
  assert.equal(r[1][0].b?.entry.name, 'T2');
  // Undo is dropping the last pick.
  assert.equal(build(list, picks.slice(0, -1))[1][0].open, false);
});

test('16 entries name the rounds right', () => {
  const r = build(entries(16), []);
  assert.deepEqual(r.map((_, i) => roundName(r, i)), ['Round of 16', 'Quarters', 'Semis', 'Final']);
});

const items: Item[] = Array.from({ length: 8 }, (_, i) => ({ id: `i${i}`, name: `I${i}` }));

test('keep 4: every item comes up once, four each side', () => {
  let g = deal(items, () => 0.3);
  assert.equal(new Set(g.order).size, 8);
  for (let i = 0; i < 4; i++) g = makeCall(items, g, 'keep');
  assert.equal(canCall(items, g, 'keep'), false);
  assert.equal(makeCall(items, g, 'keep'), g);
  for (let i = 0; i < 4; i++) g = makeCall(items, g, 'cut');
  const t = tally(items, g);
  assert.equal(t.done, true);
  assert.equal(t.kept.length, 4);
  assert.equal(t.cut.length, 4);
  assert.equal(canCall(items, g, 'cut'), false);
});
