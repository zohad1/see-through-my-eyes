/**
 * How well somebody sees, in the two numbers that an eye clinic measures.
 *
 * The model is from Thompson, Legge, Kersten, Shakespeare and Lei (2017), "Simulating visibility
 * under reduced acuity and contrast sensitivity", https://doi.org/10.1364/JOSAA.34.000583
 */
export interface Vision {
  /** Smallest letters on an eye chart, in logMAR: 0 is 20/20, 1 is 20/200. */
  acuity: number;
  /** Palest letters on a Pelli-Robson chart: 2 is normal, 1 needs ten times more contrast. */
  contrast: number;
}

/** Shape of the curve, which is the same with low vision (Chung and Legge, 2016). */
const WIDTH_LOW = 0.68;
const WIDTH_HIGH = 1.28;
/** Finest detail that is needed to read letters at 20/20, in cycles per degree. */
const FINEST = 14;

/** Weber contrast is used for letters, Michelson contrast for waves. */
const toMichelson = (weber: number) => weber / (2 - weber);

function peak({ acuity, contrast }: Vision) {
  const sensitivity = Math.log10(1 / toMichelson(10 ** -contrast));
  const finest = Math.log10(FINEST) - acuity;
  return { sensitivity, frequency: finest - Math.sqrt(sensitivity) / WIDTH_HIGH };
}

/** The finest detail that can be seen at all, in cycles per degree. */
export const finestDetail = ({ acuity }: Vision) => FINEST * 10 ** -acuity;

/** The faintest contrast that can be seen, for detail of this size. Above 1 means never. */
export function threshold(vision: Vision, cyclesPerDegree: number): number {
  const { sensitivity, frequency } = peak(vision);
  const away = Math.log10(cyclesPerDegree) - frequency;
  return 10 ** ((away * (away < 0 ? WIDTH_LOW : WIDTH_HIGH)) ** 2 - sensitivity);
}

/**
 * The smallest letters that can be read, in logMAR, if they have this Weber contrast.
 * Undefined if no size is large enough.
 */
export function smallestLetters(vision: Vision, weber: number): number | undefined {
  const { sensitivity } = peak(vision);
  const left = sensitivity + Math.log10(toMichelson(weber));
  if (left <= 0) return undefined;
  return vision.acuity + (Math.sqrt(sensitivity) - Math.sqrt(left)) / WIDTH_HIGH;
}

/** 1 becomes "20/200". */
export const snellen = (acuity: number) => `20/${Math.round((20 * 10 ** acuity) / 5) * 5}`;

/** Width of one degree of the visual field on a screen. */
export const pixelsPerDegree = (distanceCm: number, pixelsPerCm = 96 / 2.54) =>
  2 * distanceCm * Math.tan(Math.PI / 360) * pixelsPerCm;
