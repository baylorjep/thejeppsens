// Keep 4 / Cut 4: eight things come up one at a time in a random order. Each one is kept
// or cut on the spot, and each side only holds four, so the late calls get hard.

export interface Item { id: string; name: string }
export type Call = 'keep' | 'cut';
export interface Keep4Game { order: string[]; calls: Call[] }

export const TOTAL = 8;
export const HALF = TOTAL / 2;

export function shuffle<T>(list: T[], random = Math.random): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function deal(items: Item[], random = Math.random): Keep4Game {
  return { order: shuffle(items.map((i) => i.id), random), calls: [] };
}

export function tally(items: Item[], game: Keep4Game) {
  const byId = new Map(items.map((i) => [i.id, i]));
  const kept: Item[] = [];
  const cut: Item[] = [];
  game.calls.forEach((c, i) => {
    const item = byId.get(game.order[i]);
    if (item) (c === 'keep' ? kept : cut).push(item);
  });
  const next = game.calls.length < game.order.length ? byId.get(game.order[game.calls.length]) ?? null : null;
  return { kept, cut, next, done: next === null };
}

export function canCall(items: Item[], game: Keep4Game, call: Call): boolean {
  const t = tally(items, game);
  if (t.done) return false;
  return (call === 'keep' ? t.kept : t.cut).length < HALF;
}

export function makeCall(items: Item[], game: Keep4Game, call: Call): Keep4Game {
  return canCall(items, game, call) ? { ...game, calls: [...game.calls, call] } : game;
}
