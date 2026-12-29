import { readFile, writeFile } from 'node:fs/promises';
import {
  coloursPicture,
  type Picture,
  pixelsPerDegree,
  seePicture,
  snellen,
} from '@see-through/sight';
import { PNG } from 'pngjs';
import type { Options } from './options.ts';
import { shoot } from './shoot.ts';
import { type Lost, lost } from './texts.ts';

function open(png: Buffer): Picture {
  const { data, width, height } = PNG.sync.read(png);
  return { data: new Uint8ClampedArray(data), width, height };
}

function save({ data, width, height }: Picture): Buffer {
  return PNG.sync.write(Object.assign(new PNG({ width, height }), { data: Buffer.from(data) }));
}

/** Writes the picture, and returns the texts that cannot be read. A picture has no texts to check. */
export async function look(options: Options): Promise<{ lost: Lost[]; all: number }> {
  const isPicture = /\.png$/i.test(options.from) && !/^https?:/i.test(options.from);
  const { png, lines } = isPicture
    ? { png: await readFile(options.from), lines: [] }
    : await shoot(options.from, options.width);
  const picture = open(png);
  const seen = options.colour
    ? coloursPicture(picture, options.colour)
    : seePicture(picture, options.vision, pixelsPerDegree(options.distance));
  await writeFile(options.out, save(seen));
  return {
    // The model knows brightness only. It cannot say what a colour-blind person can read.
    lost: options.colour ? [] : lost(picture, lines, options),
    all: lines.length,
  };
}

const short = (text: string) => (text.length > 60 ? `${text.slice(0, 57)}...` : text);

export function report({ lost, all }: { lost: Lost[]; all: number }, options: Options): string {
  const lines = [`Picture: ${options.out}`];
  if (all && !options.colour) {
    lines.push(
      !lost.length
        ? `All ${all} texts can be read at ${options.zoom * 100}%.`
        : `${lost.length} of ${all} texts cannot be read by somebody who reads ${snellen(options.vision.acuity)}, even at ${options.zoom * 100}%:`,
      ...lost.map(({ text, size, needed, contrast }) => {
        const zoom = needed === undefined ? undefined : Math.ceil(10 ** (needed - size) * 10) * 10;
        const help = zoom ? `needs ${zoom}%` : 'too pale at every size';
        return `  "${short(text)}"  contrast ${Math.round(contrast * 100)}%, ${help}`;
      }),
    );
  }
  return lines.join('\n');
}
