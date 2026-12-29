import { describe, expect, it } from 'vitest';
import {
  finestDetail,
  pixelsPerDegree,
  smallestLetters,
  snellen,
  threshold,
} from '../src/index.ts';

const normal = { acuity: 0, contrast: 2 };

describe('the curve of the paper', () => {
  it('has the numbers that the paper gives for normal vision', () => {
    // Peak sensitivity 199 at 0.915 cycles per degree, and nothing finer than 14.
    expect(1 / threshold(normal, 0.915)).toBeCloseTo(199, 0);
    expect(threshold(normal, 14)).toBeCloseTo(1, 5);
    expect(finestDetail(normal)).toBe(14);
  });

  it('moves the finest detail with acuity, and not with contrast', () => {
    expect(threshold({ acuity: 1, contrast: 2 }, 1.4)).toBeCloseTo(1, 5);
    expect(threshold({ acuity: 1, contrast: 1 }, 1.4)).toBeCloseTo(1, 5);
  });

  it('needs larger letters when they are pale', () => {
    const vision = { acuity: 0.6, contrast: 1.3 };
    expect(smallestLetters(vision, 1)).toBeCloseTo(0.6, 5);
    expect(smallestLetters(vision, 0.316)).toBeCloseTo(0.86, 1);
    expect(smallestLetters({ acuity: 0.6, contrast: 1 }, 0.05)).toBeUndefined();
  });
});

it('writes acuity as people know it', () => {
  expect([0, 0.3, 0.6, 1].map(snellen)).toEqual(['20/20', '20/40', '20/80', '20/200']);
});

it('knows how wide a degree is', () => {
  expect(pixelsPerDegree(60)).toBeCloseTo(39.6, 1);
});
