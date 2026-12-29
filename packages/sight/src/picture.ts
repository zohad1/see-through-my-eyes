import { fourier, type Pair } from './fourier.ts';
import { BRIGHTNESS, fromLight, toLight } from './light.ts';
import { near } from './near.ts';
import { threshold, type Vision } from './vision.ts';

/** The same shape as ImageData, so that it also works without a browser. */
export interface Picture {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

const MARGIN = 64;
const BANDS = 9;
/** Contrast that cannot be seen is still kept this close to contrast that can, in wavelengths. */
const REACH = 0.25;
const TO_LIGHT = Float32Array.from({ length: 256 }, (_, i) => toLight(i / 255));

const powerOfTwo = (n: number) => 2 ** Math.ceil(Math.log2(n));
const pair = (size: number): Pair => ({ re: new Float32Array(size), im: new Float32Array(size) });
const clamp = (n: number, max: number) => Math.min(Math.max(n, 0), max);

/**
 * A picture as it is seen with this vision. Detail is split into bands, each twice as fine as the
 * one before. In every band, contrast that is too faint to be seen is taken away, and the rest stays
 * as it is. This is the method of Thompson and others, see vision.ts.
 */
export function seePicture(picture: Picture, vision: Vision, pixelsPerDegree: number): Picture {
  const { width, height, data } = picture;
  const w = powerOfTwo(width + 2 * MARGIN);
  const h = powerOfTwo(height + 2 * MARGIN);
  const size = w * h;

  // Brightness and red travel together, and so do green and blue.
  const first = pair(size);
  const second = pair(size);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const from = 4 * (clamp(y - MARGIN, height - 1) * width + clamp(x - MARGIN, width - 1));
      const [r, g, b] = [0, 1, 2].map((c) => TO_LIGHT[data[from + c] as number] as number) as [
        number,
        number,
        number,
      ];
      const i = y * w + x;
      first.re[i] = BRIGHTNESS[0] * r + BRIGHTNESS[1] * g + BRIGHTNESS[2] * b;
      first.im[i] = r;
      second.re[i] = g;
      second.im[i] = b;
    }
  fourier(first, w, h);
  fourier(second, w, h);

  // Octaves below one cycle per pixel. The first band is the finest detail that a screen can show.
  const octave = new Float32Array(size);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      octave[y * w + x] = Math.log2(
        Math.max(Math.hypot(Math.min(x, w - x) / w, Math.min(y, h - y) / h), 1e-9),
      );
  const hill = (away: number) => (away < 1 ? 0.5 * (1 + Math.cos(Math.PI * away)) : 0);

  const part = (weight: (octave: number) => number) =>
    [first, second].map((whole) => {
      const out = pair(size);
      for (let i = 0; i < size; i++) {
        const share = weight(octave[i] as number);
        if (share === 0) continue;
        out.re[i] = (whole.re[i] as number) * share;
        out.im[i] = (whole.im[i] as number) * share;
      }
      fourier(out, w, h, true);
      return out;
    }) as [Pair, Pair];

  // Start with what is coarser than all bands. There is always light, and it is always seen.
  const lowest = -BANDS - 1;
  const [base, rest] = part((o) => (o <= lowest ? 1 : hill(o - lowest)));
  const mean = base.re.slice();
  const seen = [base.im, rest.re, rest.im] as const;

  for (let band = BANDS; band >= 1; band--) {
    const cyclesPerPixel = 2 ** -band;
    const faintest = threshold(vision, cyclesPerPixel * pixelsPerDegree);
    if (faintest >= 1) continue;
    const [one, two] = part((o) => (band === 1 && o >= -1 ? 1 : hill(Math.abs(o + band))));
    const light = one.re;
    const reach = REACH / cyclesPerPixel;
    for (const sign of [1, -1]) {
      const marks = new Uint8Array(size);
      for (let i = 0; i < size; i++)
        marks[i] =
          sign * (light[i] as number) > faintest * Math.max(mean[i] as number, 0.005) ? 1 : 0;
      const keep = near(marks, w, h, reach);
      for (let i = 0; i < size; i++) {
        if (!keep[i] || sign * (light[i] as number) <= 0) continue;
        seen[0][i] = (seen[0][i] as number) + (one.im[i] as number);
        seen[1][i] = (seen[1][i] as number) + (two.re[i] as number);
        seen[2][i] = (seen[2][i] as number) + (two.im[i] as number);
      }
    }
    for (let i = 0; i < size; i++) mean[i] = (mean[i] as number) + (light[i] as number);
  }

  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const from = (y + MARGIN) * w + x + MARGIN;
      const to = 4 * (y * width + x);
      for (const c of [0, 1, 2] as const)
        out[to + c] = 255 * fromLight(clamp(seen[c][from] as number, 1));
      out[to + 3] = 255;
    }
  return { data: out, width, height };
}
