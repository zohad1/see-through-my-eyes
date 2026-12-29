import { useEffect, useRef, useState } from 'react';
import { useStore } from '../../store.ts';
import { PAGES, type PageId, VIEWS, type View } from '../../views.ts';
import Adjust from './Adjust.tsx';
import Outcome from './Outcome.tsx';
import Reader from './Reader.tsx';
import Stage from './Stage.tsx';
import styles from './Task.module.css';

const ZOOMS = [1, 2, 3, 4];

/** Clock that runs while it is on the page. */
function Clock({ since }: { since: number }) {
  const [now, setNow] = useState(since);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return <span className={styles.clock}>{Math.max(0, Math.round((now - since) / 1000))} s</span>;
}

function Try({ view, page, onDone }: { view: View; page: PageId; onDone: () => void }) {
  const { ask, answers, right, at } = view.questions[page];
  const finish = useStore((state) => state.finish);
  const [since, setSince] = useState<number>();
  const [wrong, setWrong] = useState<string[]>([]);
  const [zoom, setZoom] = useState(1);
  const [clinic, setClinic] = useState<Document>();
  const task = useRef<HTMLHeadingElement>(null);

  const end = (gaveUp: boolean) => {
    if (since === undefined) return;
    finish(view.id, page, {
      seconds: Math.max(1, Math.round((Date.now() - since) / 1000)),
      gaveUp,
    });
    onDone();
  };
  const start = () => {
    setSince(Date.now());
    task.current?.focus();
  };

  return (
    <>
      <div className={styles.task}>
        <h2 ref={task} tabIndex={-1}>
          {ask}
        </h2>
        {since === undefined ? (
          <button type="button" className="button" onClick={start}>
            {page === 'usual' ? 'Show me the page' : 'Show me the repaired page'}
          </button>
        ) : (
          <Clock since={since} />
        )}
      </div>

      {since === undefined ? (
        <div className={styles.before}>
          {page === 'usual' ? (
            <>
              <p>{view.about}</p>
              <p>{view.how}</p>
            </>
          ) : (
            <p>The same clinic and the same filter. Only the page is different now.</p>
          )}
        </div>
      ) : (
        <>
          <div className={styles.stage}>
            <Stage
              page={page}
              view={view.id}
              at={at}
              zoom={zoom}
              onReady={view.id === 'listen' ? setClinic : undefined}
            />
            {view.id === 'listen' && clinic && (
              <Reader document={clinic} onBook={() => end(false)} />
            )}
          </div>
          <div className={styles.under}>
            {answers.length > 0 && (
              <fieldset className={styles.answers}>
                <legend>Your answer</legend>
                {answers.map((answer) => (
                  <button
                    key={answer}
                    type="button"
                    disabled={wrong.includes(answer)}
                    onClick={() => (answer === right ? end(false) : setWrong([...wrong, answer]))}
                  >
                    {answer}
                  </button>
                ))}
              </fieldset>
            )}
            {view.id === 'pale' && (
              <fieldset className={styles.answers}>
                <legend>Page size</legend>
                {ZOOMS.map((size) => (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={zoom === size}
                    onClick={() => setZoom(size)}
                  >
                    {size * 100}%
                  </button>
                ))}
              </fieldset>
            )}
            <p role="status">{wrong.length > 0 && 'Not that one. Look again.'}</p>
            <button type="button" className="quiet" onClick={() => end(true)}>
              I give up
            </button>
          </div>
          {view.id === 'pale' && <Adjust />}
        </>
      )}
    </>
  );
}

export default function Task({ view }: { view: View }) {
  const [step, setStep] = useState(0);
  const page = PAGES[step];
  const number = VIEWS.indexOf(view) + 1;
  return (
    <main className={styles.page}>
      <nav className={styles.top}>
        <a href="#start">All six</a>
        <ol aria-label="Tasks">
          {VIEWS.map(({ id, name }, i) => (
            <li key={id}>
              <a href={`#${id}`} title={name} aria-current={id === view.id ? 'page' : undefined}>
                {i + 1}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <header className={styles.head}>
        <h1>{view.name}</h1>
        <p>{view.who}</p>
      </header>
      {page ? (
        <Try key={page} view={view} page={page} onDone={() => setStep(step + 1)} />
      ) : (
        <Outcome view={view} next={VIEWS[number]} onAgain={() => setStep(0)} />
      )}
    </main>
  );
}
