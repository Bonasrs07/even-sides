export interface Player {
  name: string;
  /** 1 to 10, whole numbers only, so that adding them up is always exact. */
  skill: number;
  keeper: boolean;
}

export interface Problem {
  line: number;
  says: string;
}

export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 22;
const USUAL_SKILL = 5;

/** Reads a pasted list. One player on each line: "Juno", "Juno 7" or "Juno 7 keeper". */
export function readList(text: string): { players: Player[]; problems: Problem[] } {
  const players: Player[] = [];
  const problems: Problem[] = [];
  const seen = new Set<string>();

  text.split('\n').forEach((raw, index) => {
    const line = index + 1;
    const words = raw.normalize('NFC').trim().split(/\s+/);
    if (words[0] === '') return;

    const keeper = /^(keeper|gk)$/i.test(words.at(-1)!);
    if (keeper) words.pop();
    const number = /^-?\d+([.,]\d+)?$/.test(words.at(-1) ?? '') ? words.pop()! : undefined;
    const name = words.join(' ');
    const skill = number === undefined ? USUAL_SKILL : Number(number.replace(',', '.'));

    if (name === '') problems.push({ line, says: 'There is no name here.' });
    else if (!Number.isInteger(skill) || skill < 1 || skill > 10) {
      problems.push({ line, says: `${name} has ${number}. Skill is a whole number from 1 to 10.` });
    } else if (seen.has(name.toLowerCase())) {
      problems.push({ line, says: `${name} is on the list twice. Add a letter to tell them apart.` });
    } else {
      seen.add(name.toLowerCase());
      players.push({ name, skill, keeper });
    }
  });
  return { players, problems };
}
