import { jump, listen, type Stop } from '@see-through/reader';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import styles from './Reader.module.css';

const canSpeak = 'speechSynthesis' in globalThis;

function speak(text: string) {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  const words = new SpeechSynthesisUtterance(text);
  words.lang = 'en';
  words.rate = 1.15;
  speechSynthesis.speak(words);
}

const KEYS = [
  { key: 'ArrowDown', name: 'Next', hint: '↓' },
  { key: 'ArrowUp', name: 'Back', hint: '↑' },
  { key: 'h', name: 'Next heading', hint: 'H' },
  { key: 'b', name: 'Next button', hint: 'B' },
  { key: 'Enter', name: 'Press it', hint: 'Enter' },
];

/** The screen is off. The page is only a voice, and a few keys. */
export default function Reader({ document, onBook }: { document: Document; onBook: () => void }) {
  const [stops] = useState<Stop[]>(() => listen(document.body));
  const [at, setAt] = useState(-1);
  const [said, setSaid] = useState('');
  const [isWritten, setWritten] = useState(!canSpeak);
  const [round, setRound] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  const say = (text: string) => {
    setSaid(text);
    setRound((round) => round + 1);
    speak(text);
  };

  // Only when the page opens.
  useEffect(() => {
    box.current?.focus();
    say(`${document.title || 'Untitled'}, web page`);
    return () => {
      if (canSpeak) speechSynthesis.cancel();
    };
  }, []);

  const go = (to: number | undefined, none: string) => {
    const stop = to === undefined ? undefined : stops[to];
    if (!stop || to === undefined) return say(none);
    setAt(to);
    stop.element.scrollIntoView({ block: 'center' });
    say(stop.says);
  };

  const press = () => {
    const stop = stops[at];
    if (stop?.element.closest('[data-task="book"]')) onBook();
    else if (stop?.kind === 'button') say('Pressed. Nothing that you can hear has changed');
    else if (stop?.kind === 'link') say('Link pressed. You are at the same page');
    else say('This cannot be pressed');
  };

  const act = (key: string) => {
    if (key === 'ArrowDown') go(jump(stops, at), 'End of the page');
    else if (key === 'ArrowUp') go(jump(stops, at, undefined, -1), 'Top of the page');
    else if (key === 'h') go(jump(stops, at, 'heading'), 'No next heading');
    else if (key === 'b') go(jump(stops, at, 'button'), 'No next button');
    else if (key === 'Enter') press();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // Enter on one of the buttons here belongs to that button.
    if (event.key === 'Enter' && event.target !== box.current) return;
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (!KEYS.some(({ key }) => key === event.key)) return;
    event.preventDefault();
    act(event.key);
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the keys are also buttons
    <div ref={box} className={styles.reader} tabIndex={-1} onKeyDown={onKeyDown}>
      <svg key={round} viewBox="0 0 120 40" className={styles.voice} aria-hidden="true">
        {[8, 22, 34, 18, 28, 36, 14, 26, 10].map((height, i) => (
          <rect
            key={`${i}-${height}`}
            x={i * 13 + 4}
            y={20 - height / 2}
            width="6"
            height={height}
            rx="3"
          />
        ))}
      </svg>
      <p className={styles.said} role="log" data-written={isWritten}>
        {isWritten && said}
      </p>
      <div className={styles.keys}>
        {KEYS.map(({ key, name, hint }) => (
          <button key={key} type="button" onClick={() => act(key)}>
            {name} <kbd>{hint}</kbd>
          </button>
        ))}
      </div>
      <button type="button" className="quiet" onClick={() => setWritten(!isWritten)}>
        {isWritten ? 'Hide the words' : 'Show the words'}
      </button>
    </div>
  );
}
