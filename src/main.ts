import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-800.css';
import './styles.css';
import { draw, type Draw, type Side } from '../draw/draw.ts';
import { MAX_PLAYERS, MIN_PLAYERS, readList } from '../draw/list.ts';
import friday from '../examples/friday.txt?raw';
import { fromHash, toHash } from './link.ts';

const WORDS = ['heron', 'copper', 'lantern', 'gravel', 'saffron', 'thimble', 'comet', 'walnut', 'anchor', 'velvet', 'pepper', 'glacier'];

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const wordBox = find<HTMLInputElement>('word');
const listBox = find<HTMLTextAreaElement>('list');
const result = document.querySelector<HTMLElement>('.result')!;

let shown: Draw | undefined;
let latest = 0;

function element(tag: string, text: string, className = ''): HTMLElement {
  const made = document.createElement(tag);
  made.textContent = text; // never as HTML: a name can hold anything
  if (className) made.className = className;
  return made;
}

async function update(): Promise<void> {
  const turn = ++latest;
  find('copied').textContent = '';
  const { players, problems } = readList(listBox.value);
  const says = problems.map((problem) => `Line ${problem.line}: ${problem.says}`);
  if (says.length === 0 && players.length < MIN_PLAYERS) says.push(`The draw needs at least ${MIN_PLAYERS} players.`);
  if (says.length === 0 && players.length > MAX_PLAYERS) {
    says.push(`The draw takes up to ${MAX_PLAYERS} players, because it looks at every split. This list has ${players.length}.`);
  }
  if (says.length === 0 && wordBox.value.trim() === '') says.push('The draw needs a word.');

  find('problems').replaceChildren(...says.map((text) => element('p', text)));
  result.inert = says.length > 0; // the old teams stay in sight, but they no longer count
  if (says.length > 0) return;

  const next = await draw(players, wordBox.value);
  if (turn !== latest) return; // someone typed on while this was being worked out
  shown = next;
  history.replaceState(null, '', toHash({ word: wordBox.value, list: listBox.value }));
  show(next, players.length);
}

function show(result: Draw, players: number): void {
  showSide('orange', result.orange);
  showSide('green', result.green);

  const even = result.pool === 1 ? '1 is' : `${result.pool.toLocaleString('en')} are`;
  find('summary').textContent =
    `There are ${result.splits.toLocaleString('en')} ways to split these ${players} players, and ${even} in the draw because they are the most even. ` +
    `The word picked number ${result.number.toLocaleString('en')}.`;

  const most = Math.max(...result.spread.map(({ splits }) => splits));
  find('spread').replaceChildren(
    ...result.spread.map(({ difference, splits, inDraw }) => {
      const column = element('div', '', inDraw ? 'column in-draw' : 'column');
      const bar = element('span', '', 'bar');
      bar.style.setProperty('--height', String(splits / most));
      if (inDraw) column.append(element('span', splits.toLocaleString('en'), 'count'));
      column.append(bar, element('span', String(difference), 'difference'));
      return column;
    }),
  );
  find('fingerprint').textContent = result.fingerprint;
}

function showSide(colour: 'orange' | 'green', side: Side): void {
  find(`${colour}-points`).textContent = String(side.skill);
  find(`${colour}-players`).replaceChildren(
    ...side.players.map((player) => {
      const item = element('li', '');
      item.append(element('span', player.name), ' ');
      if (player.keeper) item.append(element('em', 'keeper'), ' ');
      item.append(element('b', String(player.skill)));
      return item;
    }),
  );
}

const asText = ({ orange, green, pool, number }: Draw): string => {
  const names = (side: Side) => side.players.map(({ name }) => name).join(', ');
  return [
    `Orange (${orange.skill}): ${names(orange)}`,
    `Green (${green.skill}): ${names(green)}`,
    `Word "${wordBox.value.trim()}", number ${number} of ${pool}.`,
  ].join('\n');
};

async function copy(text: string, done: string): Promise<void> {
  find('copied').textContent = await navigator.clipboard.writeText(text).then(
    () => done,
    () => 'Your browser did not allow copying.',
  );
}

wordBox.addEventListener('input', () => void update());
listBox.addEventListener('input', () => void update());
find('another').addEventListener('click', () => {
  const others = WORDS.filter((word) => word !== wordBox.value);
  wordBox.value = others[Math.floor(Math.random() * others.length)]!;
  void update();
});
find('copy-link').addEventListener('click', () => void copy(location.href, 'Link copied.'));
find('copy-teams').addEventListener('click', () => shown && void copy(asText(shown), 'Teams copied.'));

function open(): void {
  const { word, list } = fromHash(location.hash) ?? { word: WORDS[0]!, list: friday.trimEnd() };
  wordBox.value = word;
  listBox.value = list;
  void update();
}
window.addEventListener('hashchange', open);
open();
