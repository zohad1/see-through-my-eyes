# 1. Filter live pages with SVG, and pictures with the published method

**Status:** accepted, December 2026

## The question

Low vision has two sides: fine things disappear, and pale things disappear. Visitors must scroll and click while they look through the filter. Which filter shows both sides, and is fast enough?

## How it was measured

The reference is the method of [Thompson and others (2017)](https://doi.org/10.1364/JOSAA.34.000583). It splits a picture into bands of detail, and removes from each band what is fainter than the eye can see.

Every candidate got 20 charts with rows of letters: 5 kinds of vision, 4 contrasts. A small program then tried to read the letters. The smallest row that it could read was compared with the reference. The error is in logMAR. A line on an eye chart is 0.1.

| | Error | Pale text disappears | Time for a frame while scrolling |
| --- | --- | --- | --- |
| No filter | | | 3.3 ms |
| Blur, as most simulators do it | about 0.5 | **no** | 3.3 ms |
| Bands as an SVG filter, first try | 0.11 to 0.16 | yes | not measured |
| **The same, adjusted with the charts** | **0.04** | yes | 6.7 ms (slowest 5 percent: 10 to 13 ms) |
| Published method | 0, the reference | yes | too slow for live pages, seconds for a screenshot |

A blur looks closer to the reference if you only compare pixels (10.5 against 14.3). But the pixels are not what matters. A blur treats black text and pale text in the same way, so it hides the mistake that is on most websites.

## Decision

- Live pages: five bands in an SVG filter.
- Pictures of your own page, and the terminal: the published method.

An adjusted version in linear light had a smaller error (0.028). It was not chosen, because it left stripes on dark backgrounds. Browsers only keep 256 steps.

## Consequences

- One filter follows the other. A test in Chrome reads letters through the live one.
- Close to the faintest visible contrast, the live filter lets letters through that are 0.2 to 0.3 too small.
- The two numbers `WIDER` and `GAIN` in `live.ts` came from these charts. Whoever changes the bands has to measure again.
