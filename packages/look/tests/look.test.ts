import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pixelsPerDegree } from '@see-through/sight';
import { letterHeight, letterRow, read } from '@see-through/sight/chart';
import { PNG } from 'pngjs';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { look, report } from '../src/look.ts';
import { options } from '../src/options.ts';
import { contrastOf, letterSize, lost } from '../src/texts.ts';

const perDegree = pixelsPerDegree(60);

describe('options', () => {
  test('have useful defaults', () => {
    expect(options(['a.png'])).toMatchObject({
      from: 'a.png',
      vision: { acuity: 0.6, contrast: 1.3 },
      width: 1280,
      isStrict: false,
    });
  });
  test.each([
    [[], /one address/],
    [['a', 'b'], /one address/],
    [['a', '--acuity', 'x'], /--acuity must be a number from 0 to 2/],
    [['a', '--acuity', ''], /--acuity/],
    [['a', '--width', '9'], /--width/],
    [['a', '--colour', 'red'], /deutan, protan, tritan/],
    [['a', '--nothing'], /nothing/],
  ])('%j is refused', (args, message) => {
    expect(() => options(args)).toThrow(message);
  });
});

describe('texts', () => {
  const row = (size: number, weber = 1) => {
    const picture = letterRow(letterHeight(size, perDegree), weber);
    const line = { text: 'x', x: 0, y: 0, width: picture.width, tall: picture.height };
    return { picture, lines: [{ ...line, height: letterHeight(size, perDegree) }] };
  };
  test('letter size and its height are the same thing', () => {
    expect(letterSize(letterHeight(0.6, perDegree), perDegree)).toBeCloseTo(0.6, 5);
  });
  test.each([1, 0.5, 0.2, 0.1])('contrast %f is measured from the picture', (weber) => {
    const { picture, lines } = row(1, weber);
    const [line] = lines;
    if (line) expect(contrastOf(picture, line)).toBeCloseTo(weber, 1);
  });
  test.each([
    [0.7, 1, 0],
    [0.5, 1, 1],
    [0.7, 0.2, 1],
    [1.1, 0.2, 0],
    [2, 0.04, 1],
  ])('letters of %f logMAR in contrast %f: %i lost', (size, weber, count) => {
    const { picture, lines } = row(size, weber);
    expect(
      lost(picture, lines, {
        vision: { acuity: 0.6, contrast: 1.3 },
        distance: 60,
        zoom: 1,
      }),
    ).toHaveLength(count);
  });
});

describe('look', () => {
  let folder = '';
  beforeAll(async () => {
    folder = await mkdtemp(join(tmpdir(), 'look-'));
  });
  afterAll(() => rm(folder, { recursive: true }));

  test('a picture goes through the exact filter', async () => {
    const seen = async (size: number) => {
      const row = letterRow(letterHeight(size, perDegree));
      const png = Object.assign(new PNG({ width: row.width, height: row.height }), {
        data: Buffer.from(row.data),
      });
      const [from, out] = [join(folder, 'a.png'), join(folder, 'b.png')];
      await writeFile(from, PNG.sync.write(png));
      const chosen = options([from, '--out', out]);
      expect(report(await look(chosen), chosen)).toBe(`Picture: ${out}`);
      const { data, width, height } = PNG.sync.read(await readFile(out));
      return read({ data: new Uint8ClampedArray(data), width, height }, row);
    };
    expect(await seen(0.8)).toBeGreaterThan(0.9);
    expect(await seen(0.4)).toBeLessThan(0.5);
  });
});
