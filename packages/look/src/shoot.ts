import { chromium } from 'playwright-core';
import type { Line } from './texts.ts';

/** Runs in the page. Collects every line of text that is really shown. */
function collect(): Line[] {
  const lines: Line[] = [];
  const context = document.createElement('canvas').getContext('2d');
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent?.replace(/\s+/g, ' ').trim();
    const parent = node.parentElement;
    if (!text || !parent || !context || !/[\p{L}\p{N}]/u.test(text)) continue;
    if (!parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const { fontWeight, fontSize, fontFamily } = getComputedStyle(parent);
    context.font = `${fontWeight} ${fontSize} ${fontFamily}`;
    const range = document.createRange();
    range.selectNodeContents(node);
    const box = [...range.getClientRects()].find(({ width, height }) => width > 1 && height > 1);
    if (!box) continue;
    lines.push({
      text,
      height: context.measureText('x').actualBoundingBoxAscent,
      x: box.x + scrollX,
      y: box.y + scrollY,
      width: box.width,
      tall: box.height,
    });
  }
  return lines;
}

/** Opens the address in the Chrome of this computer, and takes a picture of the whole page. */
export async function shoot(address: string, width: number) {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.goto(address, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    // The window becomes as high as the page. Then things that stick to an edge stay in one place.
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewportSize({ width, height: Math.min(height, 16_000) });
    const lines = await page.evaluate(collect);
    return { png: await page.screenshot({ fullPage: true, animations: 'disabled' }), lines };
  } finally {
    await browser.close();
  }
}
