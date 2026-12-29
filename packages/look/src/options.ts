import { parseArgs } from 'node:util';
import { COLOURS, type Kind, type Vision } from '@see-through/sight';

export const HELP = `Look at a page the way somebody with low vision does.

  look <address or picture.png> [options]

  --acuity 0.6      smallest letters on an eye chart, in logMAR (0 is 20/20, 1 is 20/200)
  --contrast 1.3    Pelli-Robson score (2 is normal, 1 needs ten times more contrast)
  --colour deutan   colour blindness instead: deutan, protan or tritan
  --zoom 2          how far people should have to enlarge the page, at most
  --distance 60     centimetres between the eyes and the screen
  --width 1280      width of the window
  --out seen.png    where to put the picture
  --strict          exit with 1 if there is text that cannot be read even then
`;

export interface Options {
  from: string;
  vision: Vision;
  colour: Kind | undefined;
  /** WCAG 1.4.4 asks that text can be made twice as large. */
  zoom: number;
  distance: number;
  width: number;
  out: string;
  isStrict: boolean;
}

/** Throws an Error with a sentence for people. */
export function options(args: string[]): Options {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      acuity: { type: 'string', default: '0.6' },
      contrast: { type: 'string', default: '1.3' },
      colour: { type: 'string' },
      zoom: { type: 'string', default: '2' },
      distance: { type: 'string', default: '60' },
      width: { type: 'string', default: '1280' },
      out: { type: 'string', default: 'seen.png' },
      strict: { type: 'boolean', default: false },
    },
  });
  const number = (
    name: 'acuity' | 'contrast' | 'zoom' | 'distance' | 'width',
    from: number,
    to: number,
  ) => {
    const value = Number(values[name]);
    if (values[name].trim() !== '' && value >= from && value <= to) return value;
    throw new Error(`--${name} must be a number from ${from} to ${to}.`);
  };
  const [from, ...more] = positionals;
  if (!from || more.length) throw new Error('Give one address or one picture.');
  const { colour } = values;
  if (colour !== undefined && !(colour in COLOURS))
    throw new Error(`--colour must be one of ${Object.keys(COLOURS).join(', ')}.`);
  return {
    from,
    vision: { acuity: number('acuity', 0, 2), contrast: number('contrast', 0.1, 2.3) },
    colour: colour as Kind | undefined,
    zoom: number('zoom', 1, 10),
    distance: number('distance', 10, 500),
    width: Math.round(number('width', 200, 4000)),
    out: values.out,
    isStrict: values.strict,
  };
}
