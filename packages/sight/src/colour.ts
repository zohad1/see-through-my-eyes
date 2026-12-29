import { fromLight, toLight } from './light.ts';
import type { Picture } from './picture.ts';

type Matrix = readonly [number, number, number, number, number, number, number, number, number];

/**
 * One kind of cone is missing. From Machado, Oliveira and Fernandes (2009), "A physiologically-based
 * model for simulation of color vision deficiency", severity 1. For light, not for screen values.
 */
export const COLOURS = {
  deutan: [
    0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881,
  ],
  protan: [
    0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998,
  ],
  tritan: [
    1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039,
  ],
} as const satisfies Record<string, Matrix>;

export type Kind = keyof typeof COLOURS;

/** What goes inside a <filter> with color-interpolation-filters="linearRGB". */
export function coloursLive(kind: Kind): string {
  const m = COLOURS[kind];
  const row = (i: number) => `${m.slice(i, i + 3).join(' ')} 0 0`;
  return `<feColorMatrix values="${row(0)} ${row(3)} ${row(6)} 0 0 0 1 0"/>`;
}

export function seeColour([r, g, b]: readonly number[], kind: Kind): [number, number, number] {
  const m = COLOURS[kind];
  const light = [r, g, b].map((value) => toLight((value ?? 0) / 255)) as [number, number, number];
  const row = (i: 0 | 3 | 6) =>
    (m[i] as number) * light[0] + (m[i + 1] as number) * light[1] + (m[i + 2] as number) * light[2];
  const out = (value: number) => Math.round(255 * fromLight(Math.min(Math.max(value, 0), 1)));
  return [out(row(0)), out(row(3)), out(row(6))];
}

export function coloursPicture({ data, width, height }: Picture, kind: Kind): Picture {
  const out = new Uint8ClampedArray(data.length);
  for (let i = 0; i < data.length; i += 4) {
    out.set(seeColour([data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0], kind), i);
    out[i + 3] = data[i + 3] ?? 255;
  }
  return { data: out, width, height };
}
