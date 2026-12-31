import { expect, it } from 'vitest';
import { readList } from '../../draw/list';

it('reads names, skills and keepers, and forgives messy spacing', () => {
  const { players, problems } = readList('  Ada   Lune 7 \r\n\nBo\nCy 10 GK\nDee keeper\n');
  expect(problems).toEqual([]);
  expect(players).toEqual([
    { name: 'Ada Lune', skill: 7, keeper: false },
    { name: 'Bo', skill: 5, keeper: false },
    { name: 'Cy', skill: 10, keeper: true },
    { name: 'Dee', skill: 5, keeper: true },
  ]);
});

it('says on which line something is wrong, and what', () => {
  const { players, problems } = readList('Ada 7\nBo 11\nCy 6.5\nada 3\n8\nkeeper');
  expect(players).toHaveLength(1);
  expect(problems.map(({ line }) => line)).toEqual([2, 3, 4, 5, 6]);
  expect(problems[0]!.says).toBe('Bo has 11. Skill is a whole number from 1 to 10.');
  expect(problems[2]!.says).toContain('twice');
  expect(problems[3]!.says).toBe('There is no name here.');
});

it('treats the two ways of writing an accent as the same letter', () => {
  expect(readList('Jose\u0301 5\nJos\u00e9 5').problems).toHaveLength(1);
});
