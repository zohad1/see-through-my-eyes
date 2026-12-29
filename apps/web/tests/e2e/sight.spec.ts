import { expect, type Page, test } from '@playwright/test';
import { letterHeight, letterRow, read } from '@see-through/sight/chart';
import { PNG } from 'pngjs';

const start = async (page: Page, id: string) => {
  await page.goto(`/#${id}`);
  await page.getByRole('button', { name: 'Show me the page' }).click();
  await page.locator('iframe').contentFrame().locator('body').waitFor();
};

/** The filter that visitors look through, tested with an eye chart in place of the clinic. */
test('letters disappear at the size that was chosen', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The rows are wider than a phone.');
  await start(page, 'pale');
  const filter = page.locator('filter#sight');
  await expect(filter).toHaveAttribute('color-interpolation-filters', 'sRGB');

  const perDegree = await page
    .locator('iframe')
    .evaluate((frame) => Number.parseFloat(getComputedStyle(frame).getPropertyValue('--degree')));
  const rights: number[] = [];
  // Larger and smaller than 20/80, which is 0.6.
  for (const size of [0.85, 0.35]) {
    const row = letterRow(letterHeight(size, perDegree));
    const png = Object.assign(new PNG({ width: row.width, height: row.height }), {
      data: Buffer.from(row.data),
    });
    const url = `data:image/png;base64,${PNG.sync.write(png).toString('base64')}`;
    await page.locator('iframe').evaluate((frame, url) => {
      const light = frame.parentElement as HTMLElement;
      for (const old of light.querySelectorAll('img')) old.remove();
      const image = Object.assign(new Image(), { src: url });
      image.style.cssText = 'position:absolute;inset:0 auto auto 0;z-index:9';
      light.append(image);
      return image.decode();
    }, url);
    const box = await page.locator('iframe').boundingBox();
    if (!box) throw new Error('No box');
    const shot = PNG.sync.read(
      await page.screenshot({ clip: { x: box.x, y: box.y, width: row.width, height: row.height } }),
    );
    const seen = { data: new Uint8ClampedArray(shot.data), width: row.width, height: row.height };
    rights.push(read(seen, row));
  }
  const [large = 0, small = 1] = rights;
  expect(large).toBeGreaterThan(0.7);
  expect(small).toBeLessThan(0.5);
});

test('the filter changes with the sliders, and the page with its size', async ({ page }) => {
  await start(page, 'pale');
  const html = () => page.locator('filter#sight').innerHTML();
  const before = await html();
  await page.getByText('Change the filter').click();
  await page.getByLabel(/on an eye chart/).fill('1');
  await expect(page.getByText('20/200')).toBeVisible();
  expect(await html()).not.toBe(before);

  const width = () =>
    page.locator('iframe').evaluate((frame: HTMLIFrameElement) => frame.clientWidth);
  const full = await width();
  await page.getByRole('button', { name: '400%' }).click();
  await expect.poll(width).toBeLessThan(full / 3.9);
});

test('red and green become alike only through the filter', async ({ page }) => {
  await start(page, 'colour');
  // The clinic scrolls to its form when it has loaded.
  await expect(
    page.locator('iframe').contentFrame().locator('.field input').nth(2),
  ).toBeInViewport();
  const colours = async () => {
    const pixels: number[][] = [];
    const fields = page.locator('iframe').contentFrame().locator('.field input');
    // Name has a green line, and phone a red one.
    for (const i of [0, 2]) {
      const box = await fields.nth(i).boundingBox();
      if (!box) throw new Error('No box');
      const { data } = PNG.sync.read(
        await page.screenshot({ clip: { x: box.x + 40, y: box.y - 1, width: 1, height: 4 } }),
      );
      // The line can lie between two pixels. Its colour is in the darkest one.
      const column = Array.from({ length: data.length / 4 }, (_, n) => [
        ...data.subarray(n * 4, n * 4 + 3),
      ]);
      const light = (colour: number[]) => colour.reduce((sum, value) => sum + value, 0);
      pixels.push(column.sort((a, b) => light(a) - light(b))[0] ?? []);
    }
    const [a = [], b = []] = pixels;
    return Math.hypot(...a.map((value, i) => value - (b[i] ?? 0)));
  };
  await expect.poll(colours).toBeLessThan(25);
  await page.locator('iframe').evaluate((frame) => {
    (frame.parentElement as HTMLElement).style.filter = 'none';
  });
  await expect.poll(colours).toBeGreaterThan(80);
});

test('the blurred spot follows the pointer, and hides only what is there', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile);
  await start(page, 'middle');
  const bar = await page.locator('iframe').boundingBox();
  if (!bar) throw new Error('No box');
  // How much light changes from pixel to pixel around the headline.
  const detail = async () => {
    const clip = { x: bar.x + 25, y: bar.y + 110, width: 120, height: 90 };
    const { data } = PNG.sync.read(await page.screenshot({ clip }));
    let sum = 0;
    for (let i = 4; i < data.length; i += 4) sum += Math.abs((data[i] ?? 0) - (data[i - 4] ?? 0));
    return sum;
  };
  await page.mouse.move(bar.x + 700, bar.y + 300);
  // The headline takes a moment to be drawn.
  await expect.poll(detail).toBeGreaterThan(1000);
  const far = await detail();
  await page.mouse.move(bar.x + 85, bar.y + 155);
  await expect.poll(detail).toBeLessThan(far / 3);
});

test('your own picture goes through the exact filter and can be saved', async ({
  page,
  baseURL,
}) => {
  const calls: string[] = [];
  page.on('request', (request) => {
    if (!/^(blob|data):/.test(request.url()) && !request.url().startsWith(`${baseURL}/`))
      calls.push(request.url());
  });
  await page.goto('/#own');
  await page.getByRole('button', { name: 'an eye chart' }).click();
  await expect(page.getByAltText('Your picture through the filter')).toBeVisible();
  const png = new PNG({ width: 300, height: 200 });
  png.data.fill(255);
  for (let y = 90; y < 110; y++)
    for (let x = 40; x < 260; x += 4) png.data.fill(0, (y * 300 + x) * 4, (y * 300 + x) * 4 + 3);
  await page
    .getByLabel(/Drop a screenshot/)
    .setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG.sync.write(png) });
  const saving = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Save' }).click();
  const seen = PNG.sync.read(
    await (await import('node:fs/promises')).readFile(await (await saving).path()),
  );
  expect([seen.width, seen.height]).toEqual([300, 200]);
  // Lines this fine are gone, and what is left is even grey.
  const row = Array.from({ length: 40 }, (_, i) => seen.data[(100 * 300 + 130 + i) * 4] ?? 0);
  expect(Math.max(...row) - Math.min(...row)).toBeLessThan(12);

  await page
    .getByLabel(/Drop a screenshot/)
    .setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('no') });
  await expect(page.getByRole('alert')).toHaveText(/not a picture/);
  expect(calls).toEqual([]);
});
