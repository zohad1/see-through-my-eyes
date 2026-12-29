import { describe, expect, it } from 'vitest';
import { letterHeight, letterRow, read } from '../src/chart.ts';
import { type Picture, seePicture, smallestLetters } from '../src/index.ts';

const PER_DEGREE = 39.6;
const flat = (width: number, height: number, colour: number[]): Picture => {
  const data = new Uint8ClampedArray(4 * width * height);
  for (let i = 0; i < data.length; i += 4) data.set([...colour, 255], i);
  return { data, width, height };
};

it('leaves an empty wall as it is', () => {
  const wall = flat(100, 60, [18, 48, 74]);
  const { data, width, height } = seePicture(wall, { acuity: 1, contrast: 1 }, PER_DEGREE);
  expect([width, height]).toEqual([100, 60]);
  expect(
    Math.max(...data.map((value, i) => Math.abs(value - (wall.data[i] as number)))),
  ).toBeLessThan(2);
});

// Letters close to the faintest contrast come up to three lines late, see docs/how-it-works.md.
describe('reads letters down to the size that the model predicts', () => {
  for (const [acuity, contrast, weber] of [
    [0.6, 2, 1],
    [0.6, 1.3, 0.316],
    [0.6, 1, 0.316],
    [0.6, 1.3, 0.178],
    [1, 2, 1],
    [1, 2, 0.316],
  ] as const) {
    const vision = { acuity, contrast };
    const size = smallestLetters(vision, weber) as number;
    it(`20/${Math.round(20 * 10 ** acuity)}, contrast ${contrast}, letters of ${weber}`, () => {
      const share = (away: number) => {
        const height = letterHeight(size + away, PER_DEGREE);
        const row = letterRow(height, weber);
        return read(seePicture(row, vision, PER_DEGREE), letterRow(height));
      };
      // Seven of ten letters is a pass, as in the paper. One line on an eye chart is 0.1.
      expect(share(0.15)).toBeGreaterThanOrEqual(0.7);
      expect(share(-0.15)).toBeLessThan(0.7);
    });
  }
});
