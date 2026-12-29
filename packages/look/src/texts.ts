import {
  BRIGHTNESS,
  fromLight,
  type Picture,
  pixelsPerDegree,
  smallestLetters,
  toLight,
  type Vision,
} from '@see-through/sight';

/** A line of text on the page, in CSS pixels. */
export interface Line {
  text: string;
  /** Height of a small x. */
  height: number;
  x: number;
  y: number;
  width: number;
  tall: number;
}

export interface Lost {
  text: string;
  /** Letters in logMAR, and the smallest that could be read in this contrast. */
  size: number;
  needed: number | undefined;
  contrast: number;
}

/** A letter is read by parts that are a fifth of it. 0 logMAR means that a part is 1/60 degree. */
export const letterSize = (height: number, perDegree: number) =>
  Math.log10((height * 60) / (5 * perDegree));

/**
 * Weber contrast between a text and what is behind it, from the picture. So it does not matter
 * whether the background is a colour, a photo, or half transparent.
 */
export function contrastOf({ data, width, height }: Picture, line: Line): number {
  const counts = new Uint32Array(256);
  let all = 0;
  const right = Math.min(width, Math.ceil(line.x + line.width));
  const bottom = Math.min(height, Math.ceil(line.y + line.tall));
  for (let y = Math.max(0, Math.floor(line.y)); y < bottom; y++)
    for (let x = Math.max(0, Math.floor(line.x)); x < right; x++) {
      const i = (y * width + x) * 4;
      const light = BRIGHTNESS.reduce(
        (sum, share, c) => sum + share * toLight((data[i + c] ?? 0) / 255),
        0,
      );
      // Steps that suit the eye, so that dark colours do not all fall together.
      const level = Math.round(fromLight(light) * 255);
      counts[level] = (counts[level] ?? 0) + 1;
      all++;
    }
  if (!all) return 1;
  // The most common brightness is behind the text. The text is the one that is farthest away,
  // without the last few pixels, which can belong to a line or a picture close by.
  const behind = counts.indexOf(Math.max(...counts));
  const few = Math.max(1, all * 0.005);
  const end = (from: number, step: number) => {
    let sum = 0;
    for (let level = from; level >= 0 && level < 256; level += step) {
      sum += counts[level] ?? 0;
      if (sum >= few) return level;
    }
    return behind;
  };
  const dark = end(0, 1);
  const bright = end(255, -1);
  const [less, more] = [dark, bright].map((level) => {
    const [a, b] = [toLight(level / 255), toLight(behind / 255)];
    return a === b ? 0 : Math.abs(a - b) / Math.max(a, b);
  }) as [number, number];
  return Math.max(less, more);
}

/** Every text that is too small or too pale to be read, although the page is enlarged. */
export function lost(
  picture: Picture,
  lines: Line[],
  { vision, distance, zoom }: { vision: Vision; distance: number; zoom: number },
): Lost[] {
  const perDegree = pixelsPerDegree(distance);
  return lines.flatMap((line) => {
    const size = letterSize(line.height, perDegree);
    const contrast = contrastOf(picture, line);
    const needed = contrast > 0 ? smallestLetters(vision, contrast) : undefined;
    return needed !== undefined && size + Math.log10(zoom) >= needed
      ? []
      : [{ text: line.text, size, needed, contrast }];
  });
}
