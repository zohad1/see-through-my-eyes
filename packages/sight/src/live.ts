import { BRIGHTNESS } from './light.ts';
import { finestDetail, threshold, type Vision } from './vision.ts';

/**
 * The same idea as in picture.ts, as an SVG filter, so that a page can be used while it runs.
 *
 * Bands are differences of blurs. A browser stores 256 steps and nothing below zero, so a band is
 * kept at half strength around a grey of 128. The two numbers below were chosen with letter charts,
 * see docs/adr/0001.
 */
const WIDER = 1.45;
const GAIN = 0.57;
const BANDS = 5;

/** Where a difference of two blurs, one twice as wide, is strongest: 0.153 cycles per sigma. */
const PEAK = 0.153;
/** Screen values change about 1 / 2.2 as much as light does. */
const GAMMA = 2.2;
const GREY = 128 / 255;

const rows = (row: string) => `${row} ${row} ${row} 0 0 0 0 1 0`;
const TO_BRIGHTNESS = rows(`${BRIGHTNESS.join(' ')} 0 0`);
const line = (slope: number, shift: number) =>
  ['R', 'G', 'B']
    .map((c) => `<feFunc${c} type="linear" slope="${slope}" intercept="${shift}"/>`)
    .join('');
const change = (from: string, slope: number, shift: number, to: string) =>
  `<feComponentTransfer in="${from}" result="${to}">${line(slope, shift)}</feComponentTransfer>`;
const mix = (a: string, b: string, [ka, kb, shift]: [number, number, number], to: string) =>
  `<feComposite in="${a}" in2="${b}" operator="arithmetic" k2="${ka}" k3="${kb}" k4="${shift}" result="${to}"/>`;
const blur = (from: string, sigma: number, to: string) =>
  `<feGaussianBlur in="${from}" stdDeviation="${sigma.toFixed(2)}" result="${to}"/>`;
const matrix = (from: string, values: string, to: string) =>
  `<feColorMatrix in="${from}" values="${values}" result="${to}"/>`;

/** What goes inside a <filter> with color-interpolation-filters="sRGB". */
export function seeLive(vision: Vision, pixelsPerDegree: number): string {
  const bands = Array.from({ length: BANDS }, (_, i) => {
    const frequency = finestDetail(vision) / Math.SQRT2 / 2 ** i;
    return {
      sigma: (WIDER * PEAK * pixelsPerDegree) / frequency,
      faintest: threshold(vision, frequency),
    };
  });
  const widest = (bands.at(-1)?.sigma ?? 0) * 2;

  const steps = [
    // Something must be behind the edges, or the blurs would mix in black.
    '<feFlood flood-color="#fff"/><feComposite in="SourceGraphic" operator="over" result="page"/>',
    ...[...bands.map(({ sigma }) => sigma), widest].map((sigma, i) => blur('page', sigma, `b${i}`)),
    `<feOffset in="b${BANDS}" result="seen"/>`,
  ];

  for (const [i, { sigma, faintest }] of [...bands.entries()].reverse()) {
    if (faintest >= 1) continue;
    const around = `b${i + 1}`;
    steps.push(
      change(around, -1, 1, 'minus'),
      mix(`b${i}`, 'minus', [0.5, 0.5, GREY - 0.5], 'band'),
      matrix('band', TO_BRIGHTNESS, 'light'),
      matrix(around, TO_BRIGHTNESS, 'mean'),
    );
    // Is it brighter than its surroundings, or darker, by more than the faintest contrast?
    for (const [sign, name] of [
      [1, 'brighter'],
      [-1, 'darker'],
    ] as const)
      steps.push(
        change('mean', (-sign * faintest * GAIN) / GAMMA / 2, 1 - GREY, 'limit'),
        mix('light', 'limit', [0.5, 0.5, 0], 'over'),
        change('over', sign * 200, 0.5 - sign * 100, name),
      );
    steps.push(
      mix('brighter', 'darker', [1, 1, 0], 'both'),
      // Keep what is close to visible contrast, or letters get holes.
      blur('both', sigma * 0.6, 'close'),
      change('close', 5, -0.5, 'keep'),
      matrix('keep', '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0', 'mask'),
      '<feComposite in="band" in2="mask" operator="in" result="kept"/>',
      '<feFlood flood-color="rgb(128,128,128)"/>',
      '<feComposite in="kept" operator="over" result="part"/>',
      mix('seen', 'part', [1, 2, -2 * GREY], 'seen'),
    );
  }
  return steps.join('');
}
