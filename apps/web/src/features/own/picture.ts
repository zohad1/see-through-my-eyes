import { type Picture, snellen } from '@see-through/sight';
import { letterHeight, letterRow } from '@see-through/sight/chart';

/** Larger pictures would take too long. */
const MOST_PIXELS = 4_000_000;

function canvasOf(width: number, height: number) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('This browser cannot draw pictures.');
  return { canvas, context };
}

export async function open(file: Blob): Promise<Picture> {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error('This file is not a picture that a browser can open.');
  });
  const scale = Math.min(1, Math.sqrt(MOST_PIXELS / (image.width * image.height)));
  const width = Math.round(image.width * scale);
  const height = Math.round(image.height * scale);
  const { context } = canvasOf(width, height);
  context.fillStyle = '#fff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return context.getImageData(0, 0, width, height);
}

export function toUrl({ data, width, height }: Picture): Promise<string> {
  const { canvas, context } = canvasOf(width, height);
  context.putImageData(new ImageData(data.slice(), width, height), 0, 0);
  return new Promise((done) =>
    canvas.toBlob((blob) => done(blob ? URL.createObjectURL(blob) : '')),
  );
}

/** Rows of letters, from 20/200 down to 20/40, at their true size on this screen. */
export function chart(perDegree: number): Picture {
  const sizes = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3];
  const rows = sizes.map((size) => letterRow(letterHeight(size, perDegree)));
  const width = Math.max(...rows.map((row) => row.width)) + 160;
  // Small letters still need room for the name of their line.
  const heights = rows.map((row) => Math.max(row.height, 52));
  const { context } = canvasOf(
    width,
    heights.reduce((sum, height) => sum + height),
  );
  context.fillStyle = '#fff';
  context.fillRect(0, 0, width, context.canvas.height);
  context.fillStyle = '#000';
  context.font = 'bold 34px sans-serif';
  let y = 0;
  for (const [i, row] of rows.entries()) {
    const height = heights[i] ?? 0;
    context.putImageData(
      new ImageData(row.data.slice(), row.width, row.height),
      160,
      y + Math.round((height - row.height) / 2),
    );
    context.fillText(snellen(sizes[i] ?? 0), 14, y + height / 2 + 12);
    y += height;
  }
  return context.getImageData(0, 0, width, y);
}
