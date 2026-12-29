import { expect, it } from 'vitest';
import { coloursPicture, seeColour } from '../src/index.ts';

const distance = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - (b[i] as number)));

it('keeps greys', () => {
  for (const grey of [0, 90, 200, 255])
    expect(distance(seeColour([grey, grey, grey], 'deutan'), [grey, grey, grey])).toBeLessThan(2);
});

it('brings red and green together, and leaves blue and yellow apart', () => {
  const [red, green] = [
    [190, 60, 40],
    [100, 125, 30],
  ] as const;
  const see = (colour: readonly number[]) => seeColour(colour, 'deutan');
  expect(distance(see(red), see(green))).toBeLessThan(distance([...red], [...green]) / 2);
  expect(distance(see([0, 0, 255]), see([255, 255, 0]))).toBeGreaterThan(300);
});

it('works on pictures', () => {
  const data = new Uint8ClampedArray([255, 0, 0, 255, 10, 10, 10, 128]);
  const seen = coloursPicture({ data, width: 2, height: 1 }, 'protan').data;
  expect([...seen.slice(0, 3)]).toEqual(seeColour([255, 0, 0], 'protan'));
  expect(seen[7]).toBe(128);
});
