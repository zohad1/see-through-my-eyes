import { coloursLive, pixelsPerDegree, seeLive } from '@see-through/sight';
import { type CSSProperties, type RefObject, useRef } from 'react';
import { respellIn } from '../../lib/respell.ts';
import { useStore } from '../../store.ts';
import type { PageId, ViewId } from '../../views.ts';
import styles from './Stage.module.css';

interface Props {
  page: PageId;
  /** Without a view, the page is shown as it is. */
  view: ViewId | undefined;
  at?: string | undefined;
  zoom?: number;
  frame?: RefObject<HTMLIFrameElement | null>;
  onReady?: (document: Document) => void;
}

/** One of the two pages of the clinic, seen through a filter. It is a real page and can be used. */
export default function Stage({ page, view, at = '', zoom = 1, frame, onReady }: Props) {
  const vision = useStore((state) => state.vision);
  const perDegree = useStore((state) => pixelsPerDegree(state.distance, state.pixelsPerCm));
  const screen = useRef<HTMLDivElement>(null);
  const filter =
    view === 'pale'
      ? { space: 'sRGB' as const, html: seeLive(vision, perDegree) }
      : view === 'colour'
        ? { space: 'linearRGB' as const, html: coloursLive('deutan') }
        : undefined;

  const start = (element: HTMLIFrameElement) => {
    const document = element.contentDocument;
    if (!document) return;
    // Links stay on the page, and the clinic must not add steps to the history of this site.
    document.addEventListener('click', (event) => {
      const link = (event.target as Element).closest('a[href^="#"]');
      if (!link) return;
      event.preventDefault();
      document.getElementById(link.getAttribute('href')?.slice(1) ?? '')?.scrollIntoView();
    });
    if (view === 'words')
      for (const text of document.querySelectorAll('[data-read]')) respellIn(text);
    const look = ({ clientX, clientY }: PointerEvent) => {
      // Inside the frame, a pixel can be larger than outside.
      const scale = element.getBoundingClientRect().width / element.clientWidth;
      screen.current?.style.setProperty('--x', `${clientX * scale}px`);
      screen.current?.style.setProperty('--y', `${clientY * scale}px`);
    };
    document.addEventListener('pointermove', look);
    document.addEventListener('pointerdown', look);
    onReady?.(document);
  };

  return (
    <div
      ref={screen}
      className={styles.screen}
      style={{ '--zoom': zoom, '--degree': `${perDegree}px` } as CSSProperties}
    >
      {filter && (
        <svg width="0" height="0" aria-hidden="true">
          <filter
            id="sight"
            // Room for the widest blur, or the edges turn grey.
            x="-25%"
            y="-60%"
            width="150%"
            height="220%"
            colorInterpolationFilters={filter.space}
            // Only numbers from our own functions.
            dangerouslySetInnerHTML={{ __html: filter.html }}
          />
        </svg>
      )}
      <div className={styles.light} style={filter && { filter: 'url(#sight)' }}>
        <iframe
          ref={frame}
          key={page + view}
          src={`/clinic/${page}.html${at}`}
          title={`Harbour Clinic, the ${page} page`}
          onLoad={(event) => start(event.currentTarget)}
        />
      </div>
      {(view === 'middle' || view === 'patches') && <div className={styles[view]} />}
    </div>
  );
}
