// @vitest-environment jsdom
import { beforeEach, expect, it } from 'vitest';
import { jump, listen } from '../src/index.ts';

const hear = (html: string) => {
  document.body.innerHTML = html;
  return listen(document.body).map(({ says }) => says);
};
beforeEach(() => {
  document.body.innerHTML = '';
});

it('reads headings, text and links in order', () => {
  expect(
    hear('<h2>Hours</h2><p>We are <b>open</b> today.</p><p>See <a href="/map">the map</a>.</p>'),
  ).toEqual(['heading level 2, Hours', 'We are open today.', 'See', 'link, the map', '.']);
});

it('says only "button" when a button has no name', () => {
  expect(hear('<button><svg></svg></button><button aria-label="Menu"></button>')).toEqual([
    'button',
    'button, Menu',
  ]);
});

it('spells out the address of a link without a name', () => {
  expect(hear('<a href="/p/id_83"><img src="/img/icon_7.png"></a>')).toEqual(['link, icon 7 png']);
});

it('is silent about images without a description, and about hidden things', () => {
  expect(
    hear('<img src="a.png"><img src="b.png" alt=""><p hidden>No</p><i aria-hidden="true">x</i>'),
  ).toEqual([]);
  expect(hear('<img src="a.png" alt="A blue door">')).toEqual(['graphic, A blue door']);
});

it('reads a field with its label, state and message', () => {
  expect(
    hear(
      '<label for="d">Date</label><input id="d" required aria-invalid="true" aria-describedby="m"><p id="m">Choose a day</p>',
    )[0],
  ).toBe('Date, edit, required, invalid entry, blank, Choose a day');
  expect(hear('Phone <input>')).toEqual(['Phone', 'edit, blank']);
});

it('names landmarks and lists before their first line', () => {
  expect(hear('<nav aria-label="Main"><ul><li><a href="#a">Home</a></li></ul></nav>')).toEqual([
    'Main navigation, list with 1 items, link, Home',
  ]);
});

it('reads a table row by row', () => {
  expect(hear('<table><tr><th>Friday</th><td>8 to 14</td></tr></table>')).toEqual([
    'Friday, 8 to 14',
  ]);
});

it('jumps from heading to heading', () => {
  document.body.innerHTML = '<h1>A</h1><p>b</p><h2>C</h2>';
  const stops = listen(document.body);
  expect(jump(stops, 0, 'heading')).toBe(2);
  expect(jump(stops, 2, 'heading')).toBeUndefined();
  expect(jump(stops, 2, undefined, -1)).toBe(1);
});
