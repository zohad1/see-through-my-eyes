import { snellen } from '@see-through/sight';
import { useStore } from '../../store.ts';
import styles from './Adjust.module.css';

/** Short side of every bank card, in centimetres (ISO/IEC 7810). The long one is wider than a phone. */
const CARD = 5.398;

/** How strong the filter is, and how large things are for this visitor. */
export default function Adjust({ isOpen = false }: { isOpen?: boolean }) {
  const { vision, distance, pixelsPerCm, set } = useStore();
  return (
    <details className={styles.adjust} open={isOpen}>
      <summary>Change the filter, or fit it to your screen</summary>
      <div className={styles.fields}>
        <label>
          <span>
            Reads <strong>{snellen(vision.acuity)}</strong> on an eye chart
          </span>
          <input
            type="range"
            min="0.2"
            max="1.3"
            step="0.1"
            value={vision.acuity}
            aria-valuetext={snellen(vision.acuity)}
            onChange={({ target }) => set({ vision: { ...vision, acuity: Number(target.value) } })}
          />
        </label>
        <label>
          <span>
            Needs <strong>{Math.round(10 ** (2 - vision.contrast))} times</strong> the usual
            contrast
          </span>
          <input
            type="range"
            min="0"
            max="1.5"
            step="0.1"
            value={2 - vision.contrast}
            aria-valuetext={`${Math.round(10 ** (2 - vision.contrast))} times`}
            onChange={({ target }) =>
              set({ vision: { ...vision, contrast: 2 - Number(target.value) } })
            }
          />
        </label>
        <label>
          <span>
            The screen is <strong>{distance} cm</strong> away
          </span>
          <input
            type="range"
            min="25"
            max="100"
            step="5"
            value={distance}
            onChange={({ target }) => set({ distance: Number(target.value) })}
          />
        </label>
        <label>
          <span>Make this as wide as the short side of a bank card</span>
          <input
            type="range"
            min="24"
            max="80"
            step="0.5"
            value={pixelsPerCm}
            aria-valuetext={`${Math.round(pixelsPerCm * CARD)} pixels wide`}
            onChange={({ target }) => set({ pixelsPerCm: Number(target.value) })}
          />
          <i className={styles.card} style={{ width: pixelsPerCm * CARD }} />
        </label>
      </div>
    </details>
  );
}
