import type { Player } from './list.ts';

/**
 * A split is a number whose bits say who is on the first side: bit 3 is the player at index 3.
 * Player 0 is always on the first side, because {A, B} against {C, D} and {C, D} against
 * {A, B} are the same split.
 */
export type Split = number;

/** Walks through every fair-sized split, always in the same order. Return true to stop. */
export function eachSplit(players: Player[], visit: (split: Split, difference: number) => boolean | void): void {
  const everyone = players.length;
  const total = players.reduce((sum, { skill }) => sum + skill, 0);
  const keepers = players.filter(({ keeper }) => keeper).length;
  // With an odd number of players, player 0 can be on the smaller side or on the bigger one.
  const sizes = new Set([Math.floor(everyone / 2), Math.ceil(everyone / 2)]);

  for (const size of sizes) {
    for (const others of combinations(everyone - 1, size - 1)) {
      const split = (others << 1) | 1;
      let skill = 0;
      let kept = 0;
      for (let bits = split; bits !== 0; bits &= bits - 1) {
        const player = players[31 - Math.clz32(bits & -bits)]!;
        skill += player.skill;
        if (player.keeper) kept++;
      }
      if (Math.abs(keepers - 2 * kept) > 1) continue; // both keepers on one side
      if (visit(split, Math.abs(total - 2 * skill))) return;
    }
  }
}

/** Every number below 2^of with exactly `take` bits set, from small to large (Gosper's hack). */
function* combinations(of: number, take: number): Generator<number> {
  if (take === 0) {
    yield 0;
    return;
  }
  let bits = (1 << take) - 1;
  while (bits < 1 << of) {
    yield bits;
    const lowest = bits & -bits;
    const carried = bits + lowest;
    bits = carried | (((bits ^ carried) >>> 2) / lowest);
  }
}
