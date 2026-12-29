import { time, useStore } from '../../store.ts';
import { VIEWS } from '../../views.ts';
import styles from './Start.module.css';

export default function Start() {
  const results = useStore((state) => state.results);
  const next = VIEWS.find(({ id }) => !results[id]?.repaired) ?? VIEWS[0];
  return (
    <main className={styles.start}>
      <div className={styles.intro}>
        <h1>See through my eyes</h1>
        <p>
          One clinic website, and six people who cannot use it. Do a small task the way they have
          to. Then do it again after the page was repaired.
        </p>
        {next && (
          <a className="button" href={`#${next.id}`}>
            {next === VIEWS[0] ? 'Start walking' : 'Go on'}
          </a>
        )}
      </div>

      <nav aria-label="Six tasks" className={styles.path}>
        <ol>
          {VIEWS.map(({ id, name, who }) => {
            const { usual, repaired } = results[id] ?? {};
            return (
              <li key={id}>
                <a href={`#${id}`}>
                  <strong>{name}</strong>
                  <span>
                    {usual && repaired
                      ? `${time(usual)} on the usual page, ${time(repaired)} on the repaired one`
                      : who}
                  </span>
                </a>
              </li>
            );
          })}
          <li>
            <a href="#own">
              <strong>Your own page</strong>
              <span>Drop in a picture of it</span>
            </a>
          </li>
        </ol>
      </nav>

      <p className={styles.honest}>
        <strong>A filter for two minutes is not a life.</strong> People who live with this have
        years of practice that you do not have. In{' '}
        <a href="https://doi.org/10.1037/rep0000127">a study from 2017</a>, playing at being
        disabled made people feel helpless, and did not improve how they think about being with
        disabled people. So do not look at the person here. Look at the page, because that is the
        part that you can repair.
      </p>
    </main>
  );
}
