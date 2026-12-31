import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const teams = (page: Page) => page.locator('.sides').innerText();

test('the same link gives the same teams, and the names never reach the server', async ({ page, browser }) => {
  await page.goto('/');
  await expect(page.locator('#fingerprint')).not.toBeEmpty();
  await page.getByLabel('The word').fill('walnut');
  await page.getByLabel('Who plays').fill('Zed 9\nYara 3\nXan 7\nWim 5\nVal 6\nUma 6');
  await expect(page.getByRole('status').first()).toContainText('6 players');
  const [link, expected] = [page.url(), await teams(page)];
  expect(expected).toContain('Zed');

  const other = await (await browser.newContext()).newPage();
  const asked: string[] = [];
  other.on('request', (request) => asked.push(request.url() + (request.postData() ?? '')));
  await other.goto(link);
  await expect.poll(() => teams(other)).toBe(expected);
  expect(asked.length).toBeGreaterThan(0);
  expect(asked.map((url) => url.split('#')[0]).join()).not.toMatch(/zed|walnut/i);
});

test('another word draws other teams, and the first word brings the first ones back', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#orange-players li')).toHaveCount(7);
  const first = await teams(page);
  const print = await page.locator('#fingerprint').innerText();
  await page.getByRole('button', { name: 'Another word' }).click();
  await expect(page.locator('#fingerprint')).not.toHaveText(print);
  await page.getByLabel('The word').fill('heron');
  await expect(page.locator('#fingerprint')).toHaveText(print);
  expect(await teams(page)).toBe(first);
});

test('a mistake in the list is named, and the old teams no longer count', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Who plays').fill('Zed 9\nYara 30\nXan 7\nWim 5');
  await expect(page.getByRole('alert')).toHaveText('Line 2: Yara has 30. Skill is a whole number from 1 to 10.');
  await expect(page.locator('.result')).toHaveAttribute('inert', '');
  await page.getByLabel('Who plays').fill('Zed 9\nYara 3');
  await expect(page.getByRole('alert')).toHaveText('The draw needs at least 4 players.');
});

test('a name is text, whatever it holds', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Who plays').fill('<img src=x onerror=alert(1)> 5\nYara 3\nXan 7\nWim 5');
  await expect(page.locator('.sides')).toContainText('<img src=x onerror=alert(1)>');
  await expect(page.locator('.sides img')).toHaveCount(0);
});

test('is accessible and nothing sticks out of the screen', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#orange-players li')).toHaveCount(7);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
