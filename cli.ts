// The same draw without the page: node cli.ts examples/friday.txt heron
import { readFileSync } from 'node:fs';
import { draw, type Side } from './draw/draw.ts';
import { MAX_PLAYERS, MIN_PLAYERS, readList } from './draw/list.ts';

const [file, ...words] = process.argv.slice(2);
if (!file || words.length === 0) stop('Use it like this: node cli.ts examples/friday.txt heron');

const { players, problems } = readList(readFileSync(file, 'utf8'));
if (problems.length > 0) stop(problems.map(({ line, says }) => `Line ${line}: ${says}`).join('\n'));
if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
  stop(`The draw takes ${MIN_PLAYERS} to ${MAX_PLAYERS} players. This list has ${players.length}.`);
}

const result = await draw(players, words.join(' '));
const team = (name: string, side: Side) =>
  `${name}, ${side.skill} points\n${side.players.map((it) => `  ${it.name} ${it.skill}${it.keeper ? ' keeper' : ''}`).join('\n')}`;

console.log(team('Orange', result.orange));
console.log(team('Green', result.green));
console.log(`Number ${result.number} of the ${result.pool} most even splits, out of ${result.splits}.`);
console.log(`Fingerprint ${result.fingerprint}`);

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}
