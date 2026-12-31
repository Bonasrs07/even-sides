import type { Player } from './list.ts';
import { eachSplit } from './splits.ts';

/** Goes into the fingerprint. A change to the rules gets a new number, so old draws stay explained. */
const VERSION = 'even-sides 1';

/** With fewer even splits than this, the next best ones join, or the teams would hardly ever change. */
export const ENOUGH = 10;

export interface Side {
  players: Player[];
  skill: number;
}

export interface Draw {
  orange: Side;
  green: Side;
  difference: number;
  /** How many splits there are for each difference, smallest difference first. */
  spread: { difference: number; splits: number; inDraw: boolean }[];
  /** How many splits there are, how many of them took part, and which of those was drawn (from 1). */
  splits: number;
  pool: number;
  number: number;
  /** SHA-256 of the list and the word. */
  fingerprint: string;
}

/** Sorted by the characters themselves. A sort by language could differ between two computers. */
export const inOrder = (players: Player[]): Player[] =>
  [...players].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

/**
 * Looks at every possible split, keeps the most even ones and lets the word pick one of them.
 * The same list and the same word always give the same teams.
 */
export async function draw(list: Player[], word: string): Promise<Draw> {
  const players = inOrder(list);

  const counts = new Map<number, number>();
  eachSplit(players, (_split, difference) => {
    counts.set(difference, (counts.get(difference) ?? 0) + 1);
  });
  const levels = [...counts].map(([difference, splits]) => ({ difference, splits })).sort((a, b) => a.difference - b.difference);
  const best = levels[0]!;
  const limit = best.splits < ENOUGH && levels[1] ? levels[1].difference : best.difference;
  const spread = levels.map((level) => ({ ...level, inDraw: level.difference <= limit }));
  const pool = spread.reduce((sum, { splits, inDraw }) => sum + (inDraw ? splits : 0), 0);

  const fingerprint = await sha256(
    [VERSION, tidy(word), ...players.map(({ name, skill, keeper }) => `${name}\t${skill}\t${keeper ? 'keeper' : ''}`)].join('\n'),
  );
  // The first 16 digits pick the split, the last one the colours.
  const number = Number(BigInt(`0x${fingerprint.slice(0, 16)}`) % BigInt(pool)) + 1;
  const firstIsOrange = Number.parseInt(fingerprint.at(-1)!, 16) % 2 === 0;

  let left = number;
  let picked = 0;
  eachSplit(players, (split, difference) => {
    if (difference > limit || --left > 0) return false;
    picked = split;
    return true;
  });

  const first = side(players.filter((_, index) => (picked >> index) & 1));
  const second = side(players.filter((_, index) => !((picked >> index) & 1)));
  return {
    orange: firstIsOrange ? first : second,
    green: firstIsOrange ? second : first,
    difference: Math.abs(first.skill - second.skill),
    spread,
    splits: spread.reduce((sum, { splits }) => sum + splits, 0),
    pool,
    number,
    fingerprint,
  };
}

/** "  Friday  HERON " and "friday heron" are the same word. */
export const tidy = (word: string): string => word.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();

const side = (players: Player[]): Side => ({
  players: [...players].sort((a, b) => Number(b.keeper) - Number(a.keeper) || b.skill - a.skill),
  skill: players.reduce((sum, { skill }) => sum + skill, 0),
});

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
