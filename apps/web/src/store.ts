import type { Vision } from '@see-through/sight';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PageId, ViewId } from './views.ts';

export interface Result {
  seconds: number;
  gaveUp: boolean;
}

interface Store {
  vision: Vision;
  /** Centimetres between the eyes and the screen. */
  distance: number;
  /** Differs from screen to screen. 96 per inch is what browsers assume. */
  pixelsPerCm: number;
  results: Partial<Record<ViewId, Partial<Record<PageId, Result>>>>;
  set: (change: Partial<Pick<Store, 'vision' | 'distance' | 'pixelsPerCm'>>) => void;
  finish: (view: ViewId, page: PageId, result: Result) => void;
}

export const useStore = create<Store>()(
  persist(
    (set) => ({
      vision: { acuity: 0.6, contrast: 1.3 },
      distance: matchMedia('(max-width: 600px)').matches ? 35 : 60,
      pixelsPerCm: 96 / 2.54,
      results: {},
      set,
      finish: (view, page, result) =>
        set(({ results }) => ({
          results: { ...results, [view]: { ...results[view], [page]: result } },
        })),
    }),
    { name: 'see-through-my-eyes' },
  ),
);

export const time = ({ seconds }: Result) =>
  seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
