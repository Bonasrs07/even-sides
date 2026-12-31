# Even Sides (demo)

A team draw for a friendly match that is balanced, still random, and gives the same teams to anyone who types the same names and the same word. The players in it are invented.

![Fourteen players split into an orange and a green team, 43 points against 42, and a chart of all 924 possible splits](docs/screenshot.png)

**Try it:** https://even-sides.pages.dev

Change the word and other teams come up, just as even. Type the first word again and the first teams come back. Nobody has to trust the person who pressed the button.

## Run it

You need Node 22.18 or newer. There is no key, no account and no database to set up.

```bash
npm install && npm run dev
```

The same draw also works without the page, and gives the same teams:

```bash
node cli.ts examples/friday.txt heron
```

## How it fits together

```text
 pasted list ──► draw/list.ts ──► draw/splits.ts ──► draw/draw.ts ──► two teams
                 names, skill,     every possible     keep the most
                 keepers           split              even, pick one
                                                          ▲
                                       SHA-256 of the list and the word

 src/ is the page and cli.ts is the terminal. Both use draw/ and nothing else.
```

**Stack:** TypeScript without a framework, Vite, Vitest, Playwright, Cloudflare Pages.

This demo runs on Cloudflare. For production apps I use Supabase and Vercel.

## Three decisions

**1. Look at every split instead of improving one.** The usual way deals the players out and then swaps pairs until it gets no better. That is fast, but it can stop at a split that is not the best one, and it can't tell. For 22 players there are 352,716 splits, and going through all of them took about a tenth of a second on the machine this was built on. So the app counts them all, keeps the most even ones, and draws among those. "As even as possible" is then a fact and not a hope. The price is a limit: each extra pair of players makes the work about four times bigger, so it stops at 22.

**2. The word is the dice.** The app makes a SHA-256 fingerprint of the sorted list and the word, and the fingerprint picks the number of the split. There is no hidden random number, so anyone can repeat the draw, here or with other tools. Three details keep it the same everywhere: skills are whole numbers, names are sorted by their characters and not by language, and one test holds a finished draw that must never change. The price is that someone could try words until they like the teams. Close the list first, then let another person say the word.

**3. The link holds the draw, after the `#`.** Browsers never send that part of an address to a server. The names stay with the people who have the link, and there is no database to run or clean up. A test watches the network to prove it. The price is a long link, and that nobody can edit a draw that was already shared.

## Tests

```bash
npm test                 # the draw, well under a second
npx playwright install chromium
npm run test:browser     # the built site, on a desktop and a phone screen
```

- For 4 to 11 players, with and without keepers, the fast walk finds exactly the splits that a slow and obvious second version finds.
- 6,000 different words show that no split is favoured.
- Shuffling the list or changing the spacing of the word changes nothing.
- The browser tests also cover a wrong line in the list, a name that contains HTML and an accessibility scan with axe. They run in Chromium only.

## Left out on purpose

- **Positions other than keeper.** Each one would be another rule in `eachSplit`.
- **Working out the skill from past results.** You type a number from 1 to 10.
- **More than two teams, accounts and a history of matches.**

## Credit

Built by me with AI coding agents.

The typeface is [Barlow](https://github.com/jpt/barlow), under the SIL Open Font License.
