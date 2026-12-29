import { type Kind, type Picture, pixelsPerDegree } from '@see-through/sight';
import { useEffect, useState } from 'react';
import { useStore } from '../../store.ts';
import Adjust from '../task/Adjust.tsx';
import styles from './Own.module.css';
import { chart, open, toUrl } from './picture.ts';
import type { Job } from './worker.ts';

type Look = 'pale' | Kind;
const LOOKS: [Look, string][] = [
  ['pale', 'Blurred and pale'],
  ['deutan', 'Without green cones'],
  ['protan', 'Without red cones'],
  ['tritan', 'Without blue cones'],
];

interface Given {
  picture: Picture;
  url: string;
  /** Screens with sharp text have two or three real pixels for one on the page. */
  density: number;
}

export default function Own() {
  const { vision, distance, pixelsPerCm } = useStore();
  const [given, setGiven] = useState<Given>();
  const [seen, setSeen] = useState<string>();
  const [look, setLook] = useState<Look>('pale');
  const [isBefore, setBefore] = useState(false);
  const [error, setError] = useState('');
  const perDegree = pixelsPerDegree(distance, pixelsPerCm);

  const take = async (make: () => Picture | Promise<Picture>, density: number) => {
    try {
      const picture = await make();
      setError('');
      setSeen(undefined);
      setGiven({ picture, url: await toUrl(picture), density });
    } catch (error) {
      setError((error as Error).message);
    }
  };
  const takeFile = (file: File | undefined) => {
    if (file) void take(() => open(file), devicePixelRatio >= 2 ? 2 : 1);
  };

  useEffect(() => {
    if (!given) return;
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    const { picture, density } = given;
    // Wait until a slider stands still.
    const timer = setTimeout(() => {
      const job: Job = {
        picture: { data: picture.data, width: picture.width, height: picture.height },
        look: look === 'pale' ? { vision, perDegree: perDegree * density } : { kind: look },
      };
      worker.postMessage(job);
    }, 150);
    worker.onmessage = async ({ data }: MessageEvent<Picture>) => setSeen(await toUrl(data));
    return () => {
      clearTimeout(timer);
      worker.terminate();
    };
  }, [given, look, vision, perDegree]);

  return (
    <main className={styles.own}>
      <nav>
        <a href="#start">All six</a>
      </nav>
      <h1>Your own page</h1>
      <label
        className={styles.drop}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          takeFile(event.dataTransfer.files[0]);
        }}
      >
        <strong>Drop a screenshot here, or choose one</strong>
        <span>It stays on this device.</span>
        <input
          type="file"
          accept="image/*"
          onChange={({ target }) => takeFile(target.files?.[0])}
        />
      </label>
      <p>
        No picture at hand? Try{' '}
        <button
          type="button"
          className="quiet"
          onClick={() => void take(() => chart(perDegree), 1)}
        >
          an eye chart
        </button>
        . If the filter fits your screen, you can read it down to the line that the filter names.
      </p>
      <p role="alert">{error}</p>

      {given && (
        <section aria-label="Your picture">
          <div className={styles.bar}>
            <label>
              Seen
              <select value={look} onChange={({ target }) => setLook(target.value as Look)}>
                {LOOKS.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Screenshot from
              <select
                value={given.density}
                onChange={({ target }) => setGiven({ ...given, density: Number(target.value) })}
              >
                <option value="1">a usual screen</option>
                <option value="2">a sharp screen (2x)</option>
                <option value="3">a phone (3x)</option>
              </select>
            </label>
            <button
              type="button"
              className="button"
              data-plain
              aria-pressed={isBefore}
              onClick={() => setBefore(!isBefore)}
            >
              {isBefore ? 'Show the filter' : 'Show the original'}
            </button>
            {seen && (
              <a className="button" href={seen} download="seen.png">
                Save
              </a>
            )}
          </div>
          {look === 'pale' && <Adjust isOpen />}
          {/* biome-ignore lint/a11y/noNoninteractiveTabindex: large pictures are scrolled with the arrow keys */}
          <div className={styles.picture} aria-busy={!seen} tabIndex={0}>
            <img
              src={isBefore ? given.url : (seen ?? given.url)}
              width={given.picture.width / given.density}
              alt={isBefore || !seen ? 'Your picture' : 'Your picture through the filter'}
            />
          </div>
        </section>
      )}

      <section className={styles.more}>
        <h2>For developers</h2>
        <p>
          The same filter works in a terminal, for any address that Chrome can open. It also lists
          the texts that stay unreadable when the page is twice as large.
        </p>
        <pre>npm run look -- http://localhost:3000 --acuity 0.6 --strict</pre>
      </section>
    </main>
  );
}
