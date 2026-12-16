/**
 * Tiny deterministic RNG so a puzzle can be replayed from a seed (useful for
 * "try that one again" and for tests that need stable puzzle output).
 */
export interface Rng {
  seed: number;
  next: () => number;
  int: (minInclusive: number, maxInclusive: number) => number;
  pick: <T>(items: readonly T[]) => T;
  shuffle: <T>(items: readonly T[]) => T[];
}

export function createRng(
  seed = Math.floor(Math.random() * 2_147_483_646) + 1,
): Rng {
  let state = seed % 2_147_483_647;
  if (state <= 0) state += 2_147_483_646;

  const next = () => {
    state = (state * 16_807) % 2_147_483_647;
    return (state - 1) / 2_147_483_646;
  };

  const int = (minInclusive: number, maxInclusive: number) =>
    minInclusive + Math.floor(next() * (maxInclusive - minInclusive + 1));

  const pick = <T>(items: readonly T[]) => items[int(0, items.length - 1)];

  const shuffle = <T>(items: readonly T[]) => {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const swap = int(0, index);
      [copy[index], copy[swap]] = [copy[swap], copy[index]];
    }
    return copy;
  };

  return { seed, next, int, pick, shuffle };
}
