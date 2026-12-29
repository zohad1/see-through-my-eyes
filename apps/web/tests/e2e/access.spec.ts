import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const violations = async (page: Page, frames = false) => {
  const axe = new AxeBuilder({ page });
  if (!frames) axe.exclude('iframe');
  return (await axe.analyze()).violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`);
};

test('this site has no violations, and nothing hangs over the edge', async ({ page }) => {
  const check = async () => {
    // axe reads colours too early while something moves.
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
    expect(await violations(page)).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThan(1);
  };
  await page.goto('/');
  await check();
  await page.goto('/#pale');
  await check();
  await page.getByRole('button', { name: 'Show me the page' }).click();
  await page.getByText('Change the filter').click();
  await check();
  await page.getByRole('button', { name: 'I give up' }).click();
  await page.getByRole('button', { name: 'Show me the repaired page' }).click();
  await page.getByRole('button', { name: 'I give up' }).click();
  await check();
  await page.goto('/#own');
  await page.getByRole('button', { name: 'an eye chart' }).click();
  await expect(page.getByRole('link', { name: 'Save' })).toBeVisible();
  await check();
  await page.goto('/#listen');
  await page.getByRole('button', { name: 'Show me the page' }).click();
  await page.getByRole('button', { name: 'Show the words' }).click();
  await check();
});

test('the usual page has the usual barriers, and the repaired page has none', async ({ page }) => {
  await page.goto('/clinic/usual.html');
  const found = (await violations(page)).join('\n');
  for (const rule of ['button-name', 'color-contrast', 'image-alt', 'link-name', 'html-has-lang'])
    expect(found).toContain(rule);
  await page.goto('/clinic/repaired.html');
  expect(await violations(page)).toEqual([]);
});

/** The voice must say what a screen reader gets from the browser, and not what we wish. */
for (const id of ['usual', 'repaired'])
  test(`${id}: the voice agrees with the accessibility tree of Chrome`, async ({ page }) => {
    await page.goto(`/clinic/${id}.html`);
    const chrome = await page.context().newCDPSession(page);
    await chrome.send('Accessibility.enable');
    const { nodes } = await chrome.send('Accessibility.getFullAXTree');
    const names = (role: string) =>
      nodes
        .filter((node) => !node.ignored && node.role?.value === role)
        .map((node) =>
          String(node.name?.value ?? '')
            .replace(/\s+/g, ' ')
            .trim(),
        );

    await page.goto('/#listen');
    await page.getByRole('button', { name: 'Show me the page' }).click();
    if (id === 'repaired') {
      await page.getByRole('button', { name: 'I give up' }).click();
      await page.getByRole('button', { name: 'Show me the repaired page' }).click();
    }
    await page.getByRole('button', { name: 'Show the words' }).click();
    const heard: string[] = [];
    for (let i = 0; i < 120; i++) {
      await page.getByRole('button', { name: 'Next', exact: false }).first().click();
      const text = (await page.getByRole('log').textContent()) ?? '';
      if (text === 'End of the page') break;
      heard.push(text);
    }
    expect(heard.length).toBeGreaterThan(10);
    const buttons = names('button');
    expect(heard.flatMap((text) => text.match(/\bbutton(, .*)?$/)?.[0] ?? [])).toEqual(
      buttons.map((name) => (name ? `button, ${name}` : 'button')),
    );
    expect(heard.filter((text) => text.includes('heading level')).length).toBe(
      names('heading').length,
    );
  });
