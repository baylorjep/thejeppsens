// Rules for the dice game Bank. The whole game is a list of events, so undo is
// just dropping the last event and replaying.

export interface BankPlayer { id: string; name: string; color: string }

// A roll is the sum of both dice (2-12), or 'x2' for any doubles.
export type Roll = number | 'x2';

export type BankEvent =
  | { t: 'roll'; v: Roll }
  | { t: 'bank'; ids: string[] }
  | { t: 'next' };

export interface BankGame { players: BankPlayer[]; rounds: number; events: BankEvent[] }

export interface BankState {
  phase: 'play' | 'between' | 'done';
  round: number;
  pot: number;
  rolls: number;
  /** Seat whose turn it is. Between rounds, the seat that starts the next one. */
  turn: number;
  scores: Record<string, number>;
  /** What each player banked this round. Missing means still in (or busted). */
  banked: Record<string, number>;
  busted: boolean;
}

export const SAFE_ROLLS = 3;

/**
 * Safe rolls count at face value, so Doubles is off. After that, 2 and 12 are off:
 * they can only be doubles, so they go through the Doubles key.
 */
export function canRoll(state: BankState, v: Roll) {
  if (state.phase !== 'play') return false;
  return state.rolls < SAFE_ROLLS ? v !== 'x2' : v !== 2 && v !== 12;
}

/** Highest first. Ties share a rank (1, 1, 3) and stay in seat order. */
export function standings(players: BankPlayer[], scores: Record<string, number>) {
  return [...players]
    .sort((a, b) => scores[b.id] - scores[a.id])
    .map((player) => ({ player, rank: 1 + players.filter((p) => scores[p.id] > scores[player.id]).length }));
}

export function canBank(state: BankState, id: string) {
  return state.phase === 'play' && state.pot > 0 && id in state.scores && !(id in state.banked);
}

function nextActive(players: BankPlayer[], banked: Record<string, number>, from: number) {
  for (let i = 0; i < players.length; i++) {
    const seat = (from + i) % players.length;
    if (!(players[seat].id in banked)) return seat;
  }
  return from % players.length;
}

export function applyEvent(players: BankPlayer[], rounds: number, s: BankState, e: BankEvent, lastRoller: number): BankState {
  // The last round goes straight to the results.
  const over = s.round >= rounds ? 'done' : 'between';

  if (e.t === 'next') {
    if (s.phase !== 'between') return s;
    return { ...s, phase: 'play', round: s.round + 1, pot: 0, rolls: 0, banked: {}, busted: false };
  }

  if (e.t === 'roll') {
    if (!canRoll(s, e.v)) return s;
    const after = (s.turn + 1) % players.length;
    const rolls = s.rolls + 1;
    if (s.rolls < SAFE_ROLLS) {
      const pot = s.pot + (e.v === 7 ? 70 : Number(e.v));
      return { ...s, pot, rolls, turn: nextActive(players, s.banked, after) };
    }
    if (e.v === 7) return { ...s, rolls, pot: 0, busted: true, phase: over, turn: after };
    const pot = e.v === 'x2' ? s.pot * 2 : s.pot + Number(e.v);
    return { ...s, pot, rolls, turn: nextActive(players, s.banked, after) };
  }

  const ids = [...new Set(e.ids)].filter((id) => canBank(s, id));
  if (!ids.length) return s;
  const scores = { ...s.scores };
  const banked = { ...s.banked };
  for (const id of ids) {
    scores[id] += s.pot;
    banked[id] = s.pot;
  }
  // Everyone is out: the dice go to the seat after whoever rolled last.
  if (players.every((p) => p.id in banked)) {
    return { ...s, scores, banked, phase: over, turn: (lastRoller + 1) % players.length };
  }
  return { ...s, scores, banked, turn: nextActive(players, banked, s.turn) };
}

/** Undo the last tap. A round start is automatic, so it never counts as a tap. */
export function undoTap(events: BankEvent[]) {
  let end = events.length;
  while (end > 0 && events[end - 1].t === 'next') end--;
  return events.slice(0, Math.max(0, end - 1));
}

export function replay({ players, rounds, events }: BankGame): BankState {
  let s: BankState = {
    phase: 'play', round: 1, pot: 0, rolls: 0, turn: 0, busted: false, banked: {},
    scores: Object.fromEntries(players.map((p) => [p.id, 0])),
  };
  let lastRoller = 0;
  for (const e of events) {
    const roller = s.turn;
    const next = applyEvent(players, rounds, s, e, lastRoller);
    if (e.t === 'roll' && next !== s) lastRoller = roller;
    s = next;
  }
  return s;
}
