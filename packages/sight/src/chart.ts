import { fromLight } from './light.ts';
import type { Picture } from './picture.ts';

/**
 * An eye chart, and a simple reader that tries it. Letters on eye charts are five strokes high, and
 * each stroke of a 20/20 letter is one minute of arc wide.
 */
const LETTERS: Record<string, string> = {
  C: '.####|#....|#....|#....|.####',
  E: '#####|#....|###..|#....|#####',
  H: '#...#|#...#|#####|#...#|#...#',
  K: '#..##|#.#..|##...|#.#..|#..##',
  L: '#....|#....|#....|#....|#####',
  N: '#...#|##..#|#.#.#|#..##|#...#',
  O: '.###.|#...#|#...#|#...#|.###.',
  T: '#####|..#..|..#..|..#..|..#..',
  V: '#...#|#...#|.#.#.|.#.#.|..#..',
  X: '#...#|.#.#.|..#..|.#.#.|#...#',
};
const NAMES = Object.keys(LETTERS);

/** How high a letter of this size is on the screen. */
export const letterHeight = (logMAR: number, pixelsPerDegree: number) =>
  (5 / 60) * 10 ** logMAR * pixelsPerDegree;

/** Ten letters in a row, dark on white, with room around them. */
export function letterRow(height: number, weber = 1): Picture {
  const cell = Math.round(height * 2);
  const stroke = height / 5;
  const width = cell * NAMES.length;
  const data = new Uint8ClampedArray(4 * width * cell).fill(255);
  const ink = 255 * fromLight(1 - weber);
  for (const [n, name] of NAMES.entries()) {
    const shape = (LETTERS[name] as string).split('|');
    for (let y = 0; y < cell; y++)
      for (let x = 0; x < cell; x++) {
        const row = Math.floor((y - height / 2) / stroke);
        const column = Math.floor((x - height / 2) / stroke);
        if (shape[row]?.[column] === '#')
          data.fill(ink, 4 * (y * width + n * cell + x), 4 * (y * width + n * cell + x) + 3);
      }
  }
  return { data, width, height: cell };
}

/** Share of letters that can still be told apart, after `seen` has been through a filter. */
export function read(seen: Picture, clean: Picture, noise = 0.03, tries = 3): number {
  const cell = clean.height;
  // Brightness of one letter, minus its mean and at strength 1. Contrast must not help to read.
  const cut = ({ data, width }: Picture, n: number, shake: () => number) => {
    const out = new Float64Array(cell * cell);
    for (let y = 0; y < cell; y++)
      for (let x = 0; x < cell; x++) {
        const value = (data[4 * (y * width + n * cell + x)] ?? 0) / 255;
        out[y * cell + x] = value ** 2.2 * (1 + shake());
      }
    const mean = out.reduce((a, b) => a + b) / out.length;
    const strength = Math.sqrt(out.reduce((a, b) => a + (b - mean) ** 2, 0)) || 1;
    return out.map((value) => (value - mean) / strength);
  };
  const alike = (a: Float64Array, b: Float64Array) =>
    a.reduce((sum, v, i) => sum + v * (b[i] ?? 0), 0);

  // The same noise every time, so that a test never fails by luck.
  let seed = 1;
  const random = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  const shake = () => noise * Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());

  const known = NAMES.map((_, n) => cut(clean, n, () => 0));
  let right = 0;
  for (let t = 0; t < tries; t++)
    for (const n of NAMES.keys()) {
      const letter = cut(seen, n, shake);
      const scores = known.map((shape) => alike(shape, letter));
      if (scores.indexOf(Math.max(...scores)) === n) right++;
    }
  return right / tries / NAMES.length;
}
