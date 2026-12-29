import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { PAGES, VIEWS } from '../../src/views.ts';

const clinic = (name: string) =>
  readFileSync(new URL(`../../public/clinic/${name}`, import.meta.url), 'utf8').replace(
    /\s+/g,
    ' ',
  );

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
  page.on('console', (message) => {
    if (message.type() === 'error') throw new Error(message.text());
  });
});

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** Moves the list of keys until the voice has said this. */
async function press(page: Page, name: string, until: string) {
  for (let i = 0; i < 40; i++) {
    await page.getByRole('button', { name }).click();
    if ((await page.getByRole('log').textContent())?.includes(until)) return;
  }
  throw new Error(`Never heard "${until}"`);
}

for (const view of VIEWS.filter(({ id }) => id !== 'listen'))
  test(`${view.name}: both pages can be answered`, async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: view.name }).click();
    for (const [i, id] of PAGES.entries()) {
      const { ask, answers, right } = view.questions[id];
      await expect(page.getByRole('heading', { name: ask })).toBeVisible();
      await button(page, i ? 'Show me the repaired page' : 'Show me the page').click();
      await expect(
        page.locator('iframe').contentFrame().getByText('Harbour').first(),
      ).toBeAttached();
      const wrong = answers.find((answer) => answer !== right) ?? '';
      await button(page, wrong).click();
      await expect(page.getByText('Not that one')).toBeVisible();
      await expect(button(page, wrong)).toBeDisabled();
      await button(page, right).click();
    }
    await expect(page.getByRole('heading', { name: 'What was repaired' })).toBeVisible();
    await expect(page.getByLabel('Your times').getByRole('heading')).toHaveCount(2);
    await page.getByRole('link', { name: 'All six' }).click();
    await expect(page.getByRole('link', { name: view.name })).toContainText('on the repaired one');
  });

test('the screen is off: one button cannot be recognised, the other says its name', async ({
  page,
}) => {
  await page.goto('/#listen');
  await button(page, 'Show me the page').click();
  await button(page, 'Show the words').click();
  // Three buttons in the header say only "button". The second is the right one.
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'Next button' }).click();
    await expect(page.getByRole('log')).toHaveText(/button$/);
  }
  await page.getByRole('button', { name: 'Press it' }).click();

  await button(page, 'Show me the repaired page').click();
  await button(page, 'Show the words').click();
  await press(page, 'Next button', 'Book an appointment');
  await page.getByRole('button', { name: 'Press it' }).click();
  await expect(page.getByRole('heading', { name: 'What was repaired' })).toBeVisible();
});

test('the page can be heard with the keyboard alone', async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.goto('/#listen');
  await button(page, 'Show me the page').press('Enter');
  await expect(page.getByRole('button', { name: 'Next button' })).toBeVisible();
  for (const key of ['b', 'b', 'Enter']) await page.keyboard.press(key);
  await expect(button(page, 'Show me the repaired page')).toBeVisible();
});

test('a link in the clinic does not leave the task', async ({ page }) => {
  await page.goto('/#colour');
  await button(page, 'Show me the page').click();
  const before = await page.evaluate(() => history.length);
  const inside = page.locator('iframe').contentFrame();
  await inside.locator('a[href^="#"]').first().click();
  expect(await page.evaluate(() => history.length)).toBe(before);
  await expect(page.getByRole('heading', { name: 'Which entry is wrong?' })).toBeVisible();
});

test('the lines of code are really in the two pages', () => {
  const pages = {
    usual: clinic('usual.html') + clinic('usual.css') + clinic('clinic.js'),
    repaired: clinic('repaired.html') + clinic('repaired.css'),
  };
  for (const { repairs } of VIEWS)
    for (const repair of repairs)
      for (const id of PAGES) expect(pages[id]).toContain(repair[id].replace(/\s+/g, ' '));
});

test('every word about the blood test can be sounded out', async ({ page }) => {
  await page.goto('/#words');
  await button(page, 'Show me the page').click();
  const text = page.locator('iframe').contentFrame().locator('[data-read]');
  await expect(text).toContainText('In ordur too enshoor thuh');
  const { respell } = await import('../../src/lib/respell.ts');
  for (const id of PAGES) {
    const [, inside = ''] = clinic(`${id}.html`).match(/data-read>(.*?)<\/(?:ul|div|p)>/) ?? [];
    const words = inside.replace(/<[^>]+>/g, ' ').match(/\p{L}+/gu) ?? [];
    expect(words.length).toBeGreaterThan(10);
    const same = words.filter((word) => respell(word) === word && word.length > 3);
    expect(same, `${id}: words without a sound`).toEqual([]);
  }
});
