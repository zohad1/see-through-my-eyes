import { lazy, Suspense, useEffect, useState } from 'react';
import styles from './App.module.css';
import Start from './features/start/Start.tsx';
import Task from './features/task/Task.tsx';
import { VIEWS } from './views.ts';

const Own = lazy(() => import('./features/own/Own.tsx'));

const place = () => location.hash.slice(1);

export default function App() {
  const [id, setId] = useState(place);
  useEffect(() => {
    const go = () => {
      setId(place());
      scrollTo(0, 0);
    };
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);

  const view = VIEWS.find((view) => view.id === id);
  return (
    <div className={styles.page}>
      {view ? (
        <Task key={id} view={view} />
      ) : id === 'own' ? (
        <Suspense fallback={<p className={styles.wait}>Loading…</p>}>
          <Own />
        </Suspense>
      ) : (
        <Start />
      )}
      <footer className={styles.footer}>
        <p>
          The clinic is invented. Its two pages are real, open them:{' '}
          <a href="/clinic/usual.html">usual</a>, <a href="/clinic/repaired.html">repaired</a>.
        </p>
        <a href="https://github.com/zohad1/see-through-my-eyes">Source code and method</a>
      </footer>
    </div>
  );
}
