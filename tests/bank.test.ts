import assert from 'node:assert/strict';
import { test } from 'node:test';
import { replay, canBank, standings, undoTap, type BankEvent, type Roll } from '../src/lib/bank';

const players = ['a', 'b', 'c'].map((id) => ({ id, name: id, color: '#000' }));
const roll = (v: Roll): BankEvent => ({ t: 'roll', v });
const bank = (...ids: string[]): BankEvent => ({ t: 'bank', ids });
const next: BankEvent = { t: 'next' };
const play = (events: BankEvent[], rounds = 10) => replay({ players, rounds, events });

test('safe rolls: 7 is 70, and 2/12 are face value', () => {
  const s = play([roll(7), roll(2), roll(12)]);
  assert.equal(s.pot, 84);
  assert.equal(s.phase, 'play');
  assert.equal(play([roll(7), roll(7), roll(7)]).pot, 210);
});

test('the x2 key does nothing during safe rolls', () => {
  const s = play([roll(5), roll('x2')]);
  assert.deepEqual([s.pot, s.rolls, s.turn], [5, 1, 1]);
});

test('after the safe rolls Doubles doubles the pot and 2/12 are off', () => {
  const safe = [roll(5), roll(5), roll(10)];
  assert.equal(play([...safe, roll('x2')]).pot, 40);
  for (const v of [2, 12]) {
    const s = play([...safe, roll(v)]);
    assert.deepEqual([s.pot, s.rolls], [20, 3]); // ignored, use Doubles
  }
  assert.equal(play([...safe, roll(8)]).pot, 28);
});

test('a live 7 wipes the pot and keeps what was banked', () => {
  const s = play([roll(5), roll(5), roll(10), bank('b'), roll(7)]);
  assert.equal(s.phase, 'between');
  assert.equal(s.busted, true);
  assert.deepEqual(s.scores, { a: 0, b: 20, c: 0 });
});

test('banked players are skipped, including whoever is up', () => {
  assert.equal(play([roll(5), bank('b')]).turn, 2);
  assert.equal(play([roll(5), bank('b'), roll(5)]).turn, 0);
  assert.equal(play([roll(5), bank('b'), roll(5), roll(5)]).turn, 2);
  assert.equal(play([roll(5), bank('b', 'c')]).turn, 0);
});

test('one player left keeps rolling', () => {
  const s = play([roll(5), bank('b', 'c'), roll(5), roll(5), roll(5)]);
  assert.deepEqual([s.turn, s.pot], [0, 20]);
});

test('next round starts at the seat after the last roller with everyone back in', () => {
  const s = play([roll(5), roll(5), roll(5), roll(7), next]);
  assert.deepEqual([s.round, s.turn, s.pot, s.rolls, s.busted], [2, 1, 0, 0, false]);
  assert.deepEqual(s.banked, {});
  // b banked already; the seat after the buster (a) is still b
  assert.equal(play([roll(5), bank('b'), roll(5), roll(5), roll(7), next]).turn, 0);
});

test('everyone banking ends the round and passes the dice on', () => {
  const s = play([roll(5), bank('b'), roll(6), bank('a', 'c')]);
  assert.equal(s.phase, 'between');
  assert.equal(s.busted, false);
  assert.deepEqual(s.scores, { a: 11, b: 5, c: 11 });
  assert.equal(s.turn, 0);
});

test('no banking an empty pot or banking twice', () => {
  assert.equal(canBank(play([]), 'a'), false);
  assert.equal(play([roll(5), bank('a', 'a'), bank('a')]).scores.a, 5);
});

test('rolls are ignored between rounds and the game ends after the last one', () => {
  const s = play([roll(5), bank('a', 'b', 'c'), roll(9)], 1);
  assert.equal(s.phase, 'done');
  assert.equal(play([roll(5), bank('a', 'b', 'c'), roll(9)], 2).phase, 'between');
  assert.equal(play([roll(5), roll(5), roll(5), roll(7)], 1).phase, 'done');
  assert.equal(play([roll(5), bank('a', 'b', 'c'), next, next, roll(4)], 1).scores.a, 5);
});

test('standings sort by score and ties share a rank', () => {
  const rows = standings(players, { a: 10, b: 40, c: 40 });
  assert.deepEqual(rows.map((r) => [r.player.id, r.rank]), [['b', 1], ['c', 1], ['a', 3]]);
});

test('undo skips the automatic round start', () => {
  assert.deepEqual(undoTap([roll(5), roll(7), next]), [roll(5)]);
  assert.deepEqual(undoTap([roll(5), roll(7)]), [roll(5)]);
  assert.deepEqual(undoTap([]), []);
});
