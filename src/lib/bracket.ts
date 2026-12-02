// Bracket rules: entries are seeded in list order, padded with byes to a power of two,
// and paired the standard way (1 v 8, 4 v 5, 3 v 6, 2 v 7). Picks are kept in the order
// they were made, so undo is just dropping the last one.

export interface Entry { id: string; name: string }
export type Side = 'a' | 'b';
export interface Pick { key: string; side: Side }

export interface Seat { entry: Entry; seed: number }
export interface Match {
  key: string;
  round: number;
  index: number;
  /** undefined: not decided yet; null: a bye */
  a: Seat | null | undefined;
  b: Seat | null | undefined;
  winner: Seat | null | undefined;
  /** both sides are real entries and nobody has picked yet */
  open: boolean;
}

export const MIN_ENTRIES = 2;
export const MAX_ENTRIES = 32;

export function bracketSize(count: number): number {
  let size = 2;
  while (size < count) size *= 2;
  return size;
}

/** Seed numbers in bracket order, top to bottom: [1, 8, 4, 5, 2, 7, 3, 6] for 8. */
export function seedOrder(size: number): number[] {
  let order = [1];
  while (order.length < size) {
    const n = order.length * 2;
    order = order.flatMap((s) => [s, n + 1 - s]);
  }
  return order;
}

export const matchKey = (round: number, index: number) => `${round}-${index}`;

export function build(entries: Entry[], picks: Pick[]): Match[][] {
  const size = bracketSize(entries.length);
  const chosen = new Map(picks.map((p) => [p.key, p.side]));
  const seat = (seed: number): Seat | null => (seed <= entries.length ? { entry: entries[seed - 1], seed } : null);

  const rounds: Match[][] = [];
  let feed: (Seat | null | undefined)[] = seedOrder(size).map(seat);
  for (let round = 0; feed.length > 1; round++) {
    const matches: Match[] = [];
    for (let index = 0; index < feed.length / 2; index++) {
      const a = feed[index * 2];
      const b = feed[index * 2 + 1];
      const key = matchKey(round, index);
      let winner: Seat | null | undefined;
      if (a === undefined || b === undefined) winner = undefined;
      else if (a === null) winner = b;
      else if (b === null) winner = a;
      else if (chosen.has(key)) winner = chosen.get(key) === 'a' ? a : b;
      const open = !!a && !!b && winner === undefined;
      matches.push({ key, round, index, a, b, winner, open });
    }
    rounds.push(matches);
    feed = matches.map((m) => m.winner);
  }
  return rounds;
}

/** The next match to play: round by round, top to bottom. */
export function current(rounds: Match[][]): Match | null {
  for (const round of rounds) for (const m of round) if (m.open) return m;
  return null;
}

export function champion(rounds: Match[][]): Seat | null {
  return rounds[rounds.length - 1]?.[0]?.winner ?? null;
}

export function roundName(rounds: Match[][], round: number): string {
  const fromEnd = rounds.length - 1 - round;
  if (fromEnd === 0) return 'Final';
  if (fromEnd === 1) return 'Semis';
  if (fromEnd === 2) return 'Quarters';
  return `Round of ${rounds[round].length * 2}`;
}

/** Real matches in a round (byes don't count), and how many are done. */
export function roundProgress(rounds: Match[][], round: number) {
  const real = rounds[round].filter((m) => m.a !== null && m.b !== null);
  return { total: real.length, done: real.filter((m) => m.winner).length };
}

/** Everyone the champion beat, first round first. */
export function beaten(rounds: Match[][], seat: Seat): Seat[] {
  const out: Seat[] = [];
  for (const round of rounds) {
    for (const m of round) {
      if (m.winner?.entry.id !== seat.entry.id || !m.a || !m.b) continue;
      out.push(m.a.entry.id === seat.entry.id ? m.b : m.a);
    }
  }
  return out;
}

export function pick(entries: Entry[], picks: Pick[], key: string, side: Side): Pick[] {
  const m = build(entries, picks).flat().find((x) => x.key === key);
  return m?.open ? [...picks, { key, side }] : picks;
}
