import { useState } from 'react';
import { type Result, time, useStore } from '../../store.ts';
import { PAGES, type PageId, type View } from '../../views.ts';
import styles from './Outcome.module.css';
import Stage from './Stage.tsx';

const NAMES: Record<PageId, string> = { usual: 'The usual page', repaired: 'The repaired page' };

/** The longer it took, the longer the path. */
function Way({ page, result, longest }: { page: PageId; result: Result; longest: number }) {
  return (
    <div className={styles.way}>
      <h2>{NAMES[page]}</h2>
      <div className={styles.path} style={{ width: `${(100 * result.seconds) / longest}%` }} />
      <p>
        <strong>{time(result)}</strong>
        {result.gaveUp && ', and you gave up'}
      </p>
    </div>
  );
}

interface Props {
  view: View;
  next: View | undefined;
  onAgain: () => void;
}

export default function Outcome({ view, next, onAgain }: Props) {
  const results = useStore((state) => state.results[view.id]);
  const [page, setPage] = useState<PageId>('usual');
  const [isOn, setOn] = useState(false);
  const longest = Math.max(...PAGES.map((page) => results?.[page]?.seconds ?? 1));
  return (
    <div className={styles.outcome}>
      <section className={styles.ways} aria-label="Your times">
        {PAGES.map((page) => {
          const result = results?.[page];
          return result && <Way key={page} page={page} result={result} longest={longest} />;
        })}
        <p className={styles.fine}>
          The second time, you already knew the clinic and the filter. That helps too, so this is no
          experiment.
        </p>
      </section>

      <section>
        <h2>What was repaired</h2>
        <ol className={styles.repairs}>
          {view.repairs.map(({ what, usual, repaired, rule }) => (
            <li key={what}>
              <p>{what}</p>
              <div className={styles.code}>
                <pre>
                  <del>{usual}</del>
                </pre>
                <pre>
                  <ins>{repaired}</ins>
                </pre>
              </div>
              <a href={rule.link}>{rule.name}</a>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.people}>
        <h2>What people do</h2>
        <p>{view.people.text}</p>
        <a href={view.people.link}>{view.people.source}</a>
      </section>

      <div className={styles.next}>
        {next ? (
          <a className="button" href={`#${next.id}`}>
            Next: {next.name}
          </a>
        ) : (
          <a className="button" href="#own">
            Now look at your own page
          </a>
        )}
        <button type="button" className="button" data-plain onClick={onAgain}>
          Do it again
        </button>
      </div>

      <section className={styles.look}>
        <h2>Look at both pages</h2>
        <div className={styles.switches}>
          {PAGES.map((id) => (
            <button key={id} type="button" aria-pressed={page === id} onClick={() => setPage(id)}>
              {NAMES[id]}
            </button>
          ))}
          {view.id !== 'listen' && (
            <label>
              <input type="checkbox" checked={isOn} onChange={() => setOn(!isOn)} />
              With the filter
            </label>
          )}
        </div>
        <Stage page={page} view={isOn ? view.id : undefined} at={view.questions[page].at} />
      </section>
    </div>
  );
}
