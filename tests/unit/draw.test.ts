import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { draw, ENOUGH, inOrder, type Draw } from '../../draw/draw';
import { readList, type Player } from '../../draw/list';
import { eachSplit } from '../../draw/splits';

const friday = readList(readFileSync('examples/friday.txt', 'utf8')).players;
const names = ({ orange, green }: Draw) => [orange, green].map((side) => side.players.map(({ name }) => name).sort().join(' '));

let seed = 7;
const random = (below: number) => {
  seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
  return seed % below;
};
const randomList = (size: number, keepers = 0): Player[] =>
  Array.from({ length: size }, (_, index) => ({ name: `P${index}`, skill: 1 + random(10), keeper: index < keepers }));
const shuffled = <T>(items: T[]): T[] => {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = random(index + 1);
    [copy[index], copy[other]] = [copy[other]!, copy[index]!];
  }
  return copy;
};

describe('the same input gives the same teams', () => {
  it('today, tomorrow and on another computer', async () => {
    // Written down once. If this fails, draws that people already shared would change:
    // give the rules a new version instead.
    const result = await draw(friday, 'heron');
    expect(names(result)).toEqual([
      'Birgit Edda Gaspard Hollis Kestrel Lorcan Nettie',
      'Ansel Cosmo Delphine Fitz Ingram Juno Mirela',
    ]);
    expect([result.number, result.pool, result.splits]).toEqual([69, 210, 924]);
    expect(result.fingerprint).toBe('7f4a9a5739b1307cf78100c363b3a9669c97d93a67e1c400fbc55f6d83eb0b29');
  });

  it('in whatever order the names were typed, and however the word was spaced', async () => {
    const expected = await draw(friday, 'grey heron');
    for (let round = 0; round < 20; round++) {
      expect(await draw(shuffled(friday), '  Grey   HERON ')).toEqual(expected);
    }
  });

  it('and anyone can work out the fingerprint with other tools', async () => {
    const lines = inOrder(friday).map(({ name, skill, keeper }) => `${name}\t${skill}\t${keeper ? 'keeper' : ''}`);
    const expected = createHash('sha256').update(['even-sides 1', 'heron', ...lines].join('\n')).digest('hex');
    expect((await draw(friday, 'heron')).fingerprint).toBe(expected);
  });
});

/** The slow and obvious way: put every player on one side or the other, then keep the fair sizes. */
function slowSplits(players: Player[]): Map<string, number> {
  const found = new Map<string, number>();
  const put = (index: number, a: Player[], b: Player[]) => {
    if (index < players.length) {
      put(index + 1, [...a, players[index]!], b);
      put(index + 1, a, [...b, players[index]!]);
      return;
    }
    const keepers = (side: Player[]) => side.filter(({ keeper }) => keeper).length;
    if (Math.abs(a.length - b.length) > 1 || Math.abs(keepers(a) - keepers(b)) > 1) return;
    const skill = (side: Player[]) => side.reduce((sum, it) => sum + it.skill, 0);
    const key = [a, b].map((side) => side.map(({ name }) => name).join()).sort().join(' | ');
    found.set(key, Math.abs(skill(a) - skill(b)));
  };
  put(0, [], []);
  return found;
}

describe('every split is looked at', () => {
  it.each([4, 5, 6, 7, 8, 9, 10, 11])('with %i players, exactly the ones that the slow way finds', (size) => {
    for (const keepers of [0, 1, 2, 3, 4]) {
      const players = randomList(size, keepers);
      const fast = new Map<string, number>();
      eachSplit(players, (split, difference) => {
        const side = (first: boolean) => players.filter((_, index) => Boolean((split >> index) & 1) === first).map(({ name }) => name).join();
        const key = [side(true), side(false)].sort().join(' | ');
        expect(fast.has(key)).toBe(false); // never the same split twice
        fast.set(key, difference);
      });
      expect(new Map([...fast].sort())).toEqual(new Map([...slowSplits(players)].sort()));
    }
  });

  it('finds as many as mathematics says for a full list', () => {
    let count = 0;
    eachSplit(randomList(22), () => void count++);
    expect(count).toBe(352_716); // 22 over 11, halved
  });
});

describe('the teams', () => {
  it('hold every player once, in equal numbers, with the keepers apart', async () => {
    for (let round = 0; round < 60; round++) {
      const players = randomList(4 + random(11), random(4));
      const { orange, green } = await draw(players, `round ${round}`);
      expect([...orange.players, ...green.players].map(({ name }) => name).sort()).toEqual(players.map(({ name }) => name).sort());
      expect(Math.abs(orange.players.length - green.players.length)).toBeLessThanOrEqual(1);
      const keepers = (side: Player[]) => side.filter(({ keeper }) => keeper).length;
      expect(Math.abs(keepers(orange.players) - keepers(green.players))).toBeLessThanOrEqual(1);
    }
  });

  it('are as even as they can be when there are enough even splits', async () => {
    const { difference, spread } = await draw(friday, 'heron');
    expect(spread[0]!.splits).toBeGreaterThanOrEqual(ENOUGH);
    expect(difference).toBe(Math.min(...slowSplits(friday).values()));
  });

  it('come from one step further when the even splits are too few', async () => {
    const players = [10, 8, 6, 4, 2, 1].map((skill, index) => ({ name: `P${index}`, skill, keeper: false }));
    const { spread, pool } = await draw(players, 'heron');
    expect(spread[0]!.splits).toBeLessThan(ENOUGH);
    expect(spread.filter(({ inDraw }) => inDraw)).toHaveLength(2);
    expect(pool).toBe(spread[0]!.splits + spread[1]!.splits);
  });
});

it('no split is favoured: over 6,000 words each one comes up about as often', async () => {
  const players = randomList(8);
  const seen = new Map<string, number>();
  let pool = 0;
  for (let index = 0; index < 6000; index++) {
    const result = await draw(players, `word ${index}`);
    pool = result.pool;
    const key = names(result).join(' | '); // with colours, so twice as many
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  expect(seen.size).toBe(pool * 2);
  const expected = 6000 / seen.size;
  const chiSquare = [...seen.values()].reduce((sum, count) => sum + (count - expected) ** 2 / expected, 0);
  const free = seen.size - 1;
  expect(chiSquare).toBeLessThan(free + 4 * Math.sqrt(2 * free));
});
