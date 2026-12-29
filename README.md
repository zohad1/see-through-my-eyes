# See Through My Eyes

**One clinic website, and six people who cannot use it.** Do a small task the way they have to. Then do it again, after the page was repaired.

**[Open see-through-my-eyes.vercel.app](https://see-through-my-eyes.vercel.app)**

[![CI](https://github.com/zohad1/see-through-my-eyes/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/zohad1/see-through-my-eyes/actions/workflows/ci.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-ffc629)](LICENSE)

![Looking for the opening hours on a blurred, pale page. Then the same on the repaired page, where they can be read](docs/images/demo.webp)

## Why

In 2026, 95.9 percent of the million most visited home pages [had errors that a machine can find](https://webaim.org/projects/million/). Pale text was on 84 percent of them. Many of these errors are quick to repair. They stay because most people who build pages never meet them.

Here you meet them. When does the clinic close on Friday? It takes a second to find out, until the text is pale and your eyes are not perfect.

## The six tasks

| | You use the page | What was wrong with it |
| --- | --- | --- |
| 1 | blurred and pale, as with low vision | Light grey text, and bars that cover an enlarged page |
| 2 | with the middle missing, as with macular degeneration | One dense block of text without headings |
| 3 | with patches missing, as with glaucoma | A message in a corner that leaves after 7 seconds |
| 4 | without telling red from green | A mistake that is only marked with a colour |
| 5 | sounding out every word, as with dyslexia | 79 words where 14 are enough |
| 6 | with the screen off, by listening | Buttons without names |

Afterwards you see your two times, the lines of code that were repaired, the rule behind them, and what people do themselves.

| The path to the six tasks | Patches are missing | Afterwards | On a phone |
| --- | --- | --- | --- |
| ![A yellow tactile path leads to six stops](docs/images/start.webp) | ![Parts of the clinic page are blurred, and a message is lost](docs/images/patches.webp) | ![Two paths show 41 and 9 seconds. Below are the repaired lines](docs/images/after.webp) | <img src="docs/images/phone.webp" alt="A form in which red and green look the same" width="200"> |

## Try your own page

Drop in a screenshot on the site, or use the terminal:

```bash
npm run look -- http://localhost:3000 --strict
```

```text
Picture: seen.png
18 of 23 texts cannot be read by somebody who reads 20/80, even at 200%:
  "Laboratory closed today. Blood tests are in room 12."  contrast 69%, needs 280%
  "Fri 08:00-14:00"  contrast 55%, needs 310%
  ...
```

With `--strict` it ends with an error, so it can stop a build. The repaired clinic page passes. `npm run look -- --help` lists the options.

## Is it honest?

A filter for two minutes is not a life, and some simulations do harm. So this one follows a few rules:

- **The page is the problem, not the person.** In [a study from 2017](https://doi.org/10.1037/rep0000127), playing at being disabled did not improve how people think about being with disabled people. Every task here ends with what can be repaired.
- **The filter for low vision is a published method**, [tested with people who have low vision](https://doi.org/10.1364/JOSAA.34.000583) by its authors. The tests here read an eye chart through it, and letters disappear at the right size.
- **No black tunnels.** Of 50 people with glaucoma, [nobody chose that picture](https://openaccess.city.ac.uk/id/eprint/6157/).
- **No dancing letters.** That is not what dyslexia looks like.
- **The voice is compared with Chrome.** It must name the same buttons, in the same order, as the browser gives to a real screen reader.

It has not been tried by people who have these conditions. If you do, and something is wrong, please [open an issue](https://github.com/zohad1/see-through-my-eyes/issues). It does not replace testing with real people.

## How it works

- [Step by step, with the research and the limits](docs/how-it-works.md)
- [Architecture](docs/architecture.md)
- [Three ways to blur a live page, measured with eye charts](docs/adr/0001-filter-live-pages-with-svg.md)
- [Design notes and references](docs/design.md)

Built with TypeScript, React and SVG filters. There is no server, and pictures stay on your device.

## Run it

You need Node 22.18 or newer. The terminal tool also needs Chrome.

```bash
git clone https://github.com/zohad1/see-through-my-eyes.git
cd see-through-my-eyes
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm test` | Tests the filters with eye charts, the voice, and the terminal tool. Needs Chrome |
| `npm run build && npm run test:e2e` | Does all tasks in a browser, on desktop and phone sizes. Needs Chrome |
| `npm run look -- page.png` | Shows a picture through the filter |

## Related

[ClearView](https://github.com/zohad1/ClearView), a phone app for people with low vision by the same author.

## Licence

[MIT](LICENSE)
