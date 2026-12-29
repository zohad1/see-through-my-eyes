export type ViewId = 'pale' | 'middle' | 'patches' | 'colour' | 'words' | 'listen';
export type PageId = 'usual' | 'repaired';
export const PAGES: PageId[] = ['usual', 'repaired'];

export interface Question {
  ask: string;
  /** Empty if the task is done on the page itself. */
  answers: string[];
  right: string;
  /** Where on the page the task starts. */
  at?: string;
}

interface Repair {
  what: string;
  /** Lines from the two pages, exactly as they are there. */
  usual: string;
  repaired: string;
  rule: { name: string; link: string };
}

export interface View {
  id: ViewId;
  /** On the start page. */
  name: string;
  who: string;
  /** What the filter does, and what it does not do. */
  about: string;
  how: string;
  questions: Record<PageId, Question>;
  repairs: Repair[];
  /** What people do themselves, and how we know. */
  people: { text: string; link: string; source: string };
}

const rule = (number: string, name: string, id: string) => ({
  name: `${number} ${name}`,
  link: `https://www.w3.org/WAI/WCAG22/Understanding/${id}.html`,
});

export const VIEWS: View[] = [
  {
    id: 'pale',
    name: 'Blurred and pale',
    who: 'Low vision, for example with cataract',
    about:
      'Fine and faint things disappear, as they do for somebody who reads 20/80 on an eye chart and needs more contrast than most. Glasses do not help.',
    how: 'You can make the page larger, as people with low vision do.',
    questions: {
      usual: {
        ask: 'When does the clinic close on Friday?',
        answers: ['12:00', '14:00', '17:00', '18:00'],
        right: '14:00',
      },
      repaired: {
        ask: 'When does the clinic open on Saturday?',
        answers: ['7:00', '8:00', '9:00', '10:00'],
        right: '9:00',
      },
    },
    repairs: [
      {
        what: 'The text is dark. Before, it was light grey, because that looked elegant.',
        usual: 'color: #a9b4b8;',
        repaired: 'color: #17353c;',
        rule: rule('1.4.3', 'Contrast', 'contrast-minimum'),
      },
      {
        what: 'Nothing is pinned to the screen. Before, a header and a cookie bar covered most of it when the page was large.',
        usual: 'position: sticky;',
        repaired: 'flex-wrap: wrap;',
        rule: rule('1.4.10', 'Reflow', 'reflow'),
      },
      {
        what: 'The hours have their own heading near the top, and 22 pixels instead of 12.',
        usual: '<div>Mon-Thu 08:00-18:00<br />',
        repaired: '<h2>Opening hours</h2>',
        rule: rule('2.4.6', 'Headings and labels', 'headings-and-labels'),
      },
    ],
    people: {
      text: 'People make pages larger, choose their own colours, and hold the phone close. All of it works only if the page allows it.',
      link: 'https://www.w3.org/WAI/people-use-web/user-stories/story-nine/',
      source: 'W3C: the story of Elias, who has low vision',
    },
  },
  {
    id: 'middle',
    name: 'The middle is missing',
    who: 'Macular degeneration',
    about:
      'A blurred spot covers what you look at. It is not black: in a study, people described blur, gaps and distortion. Here, it follows your pointer or finger, because this page cannot see your eyes.',
    how: 'Do not cheat. Keep the pointer on the words you want to read.',
    questions: {
      usual: {
        ask: 'Which bus stops at the door?',
        answers: ['Bus 14', 'Bus 16', 'Bus 20', 'Bus 26'],
        right: 'Bus 26',
      },
      repaired: {
        ask: 'To which floor does the lift take you?',
        answers: ['Floor 1', 'Floor 2', 'Floor 3', 'Floor 4'],
        right: 'Floor 2',
      },
    },
    repairs: [
      {
        what: 'Short lines under clear headings. You can find them from the side of your eye.',
        usual: '<div class="subtitle">Finding us</div>',
        repaired: '<h3>By bus</h3>',
        rule: rule('1.3.1', 'Info and relationships', 'info-and-relationships'),
      },
      {
        what: 'Short lines that begin at the same edge. Before, the text was stretched to both edges, with gaps that are never the same.',
        usual: 'text-align: justify;',
        repaired: 'font-size: 22px;',
        rule: rule('1.4.8', 'Visual presentation', 'visual-presentation'),
      },
    ],
    people: {
      text: 'Many people learn to look slightly beside a word, so that it falls on a part of the eye that works. It takes training, and it is slower.',
      link: 'https://openaccess.city.ac.uk/id/eprint/18722/',
      source: 'Taylor and others (2018): how 29 people describe it',
    },
  },
  {
    id: 'patches',
    name: 'Patches are missing',
    who: 'Glaucoma',
    about:
      'Parts beside the centre are blurred, and you may not notice which. Of 50 people with glaucoma, 26 percent did not know that anything was missing, and nobody chose the picture of a black tunnel.',
    how: 'The patches follow your pointer or finger. Look around.',
    questions: {
      usual: {
        ask: 'Something is closed today. What?',
        answers: ['The X-ray', 'The laboratory', 'The pharmacy', 'The lift'],
        right: 'The laboratory',
      },
      repaired: {
        ask: 'Where are blood tests today?',
        answers: ['Room 2', 'Room 7', 'Room 12', 'Room 21'],
        right: 'Room 12',
      },
    },
    repairs: [
      {
        what: 'The message is in the middle of the page, where everybody comes past.',
        usual: '<div class="toast">',
        repaired: '<p class="notice" role="status">',
        rule: rule('4.1.3', 'Status messages', 'status-messages'),
      },
      {
        what: 'It stays. Before, it was in a corner and left after 7 seconds.',
        usual: "toast.classList.add('gone'), 7000",
        repaired: '<strong>Laboratory closed today.</strong>',
        rule: rule('2.2.1', 'Timing adjustable', 'timing-adjustable'),
      },
    ],
    people: {
      text: 'People move their eyes and head more, and learn where a page usually puts things. A surprise in a corner is easy to miss.',
      link: 'https://openaccess.city.ac.uk/id/eprint/6157/',
      source: 'Crabb and others (2013): how does glaucoma look?',
    },
  },
  {
    id: 'colour',
    name: 'Red looks like green',
    who: 'Colour blindness',
    about:
      'One of the three kinds of cones in the eye is missing, here the one for green. About one man in twelve has some form of colour blindness, and most have a milder one than this.',
    how: 'The form was sent back, because one entry is wrong.',
    questions: {
      usual: {
        ask: 'Which entry is wrong?',
        answers: ['Name', 'Email', 'Phone', 'Date'],
        right: 'Phone',
        at: '#form',
      },
      repaired: {
        ask: 'It came back again. Which entry is wrong now?',
        answers: ['Name', 'Email', 'Phone', 'Date'],
        right: 'Date',
        at: '#form',
      },
    },
    repairs: [
      {
        what: 'The mistake has a sign and a thick line. Before, only the colour was different.',
        usual: 'border-color: #dc7b52;',
        repaired: 'border: 4px solid #a3260f;',
        rule: rule('1.4.1', 'Use of color', 'use-of-color'),
      },
      {
        what: 'A sentence says what is wrong, and what to do.',
        usual: '<div class="field bad"><input',
        repaired: '<p id="why">This day has passed. Choose a later one.</p>',
        rule: rule('3.3.1', 'Error identification', 'error-identification'),
      },
    ],
    people: {
      text: 'People use position, shape and words instead. When a page has only colour, they have to ask somebody.',
      link: 'https://www.w3.org/WAI/people-use-web/user-stories/story-four/',
      source: 'W3C: the story of Lexie, who shops online',
    },
  },
  {
    id: 'words',
    name: 'Every word is work',
    who: 'Dyslexia',
    about:
      'Words are spelled as they sound, so you have to sound them out. This is not what dyslexia looks like: letters do not dance. It is about how much work it is to turn letters into words.',
    how: 'Only the text about the blood test is changed. It is further down the page.',
    questions: {
      usual: {
        ask: 'For how many hours must you not eat before a blood test?',
        answers: ['6 hours', '8 hours', '10 hours', '12 hours'],
        right: '12 hours',
      },
      repaired: {
        ask: 'What may you drink before the test?',
        answers: ['Milk', 'Juice', 'Coffee', 'Water'],
        right: 'Water',
      },
    },
    repairs: [
      {
        what: '14 words instead of 79. The same facts, in short sentences.',
        usual: 'refrain from the consumption of food',
        repaired: '<li>Do not eat for <strong>12 hours</strong>.</li>',
        rule: rule('3.1.5', 'Reading level', 'reading-level'),
      },
      {
        what: 'A list with space between the lines, and the important words in bold.',
        usual: 'line-height: 1.35;',
        repaired: 'line-height: 1.8;',
        rule: rule('1.4.12', 'Text spacing', 'text-spacing'),
      },
    ],
    people: {
      text: 'Many people listen to a text while they read it. Special fonts are popular, but in a controlled study one of them made reading neither faster nor more correct.',
      link: 'https://www.w3.org/WAI/people-use-web/user-stories/story-eight/',
      source: 'W3C: the story of Stefan, a student',
    },
  },
  {
    id: 'listen',
    name: 'The screen is off',
    who: 'Blindness, with a screen reader',
    about:
      'You hear the page, one piece at a time. This part is not a simulation: the voice says what a real screen reader finds in the page.',
    how: 'Turn your sound on, or show the words instead.',
    questions: {
      usual: {
        ask: 'Book an appointment. Find the button and press it.',
        answers: [],
        right: '',
      },
      repaired: {
        ask: 'Book an appointment again, on the repaired page.',
        answers: [],
        right: '',
      },
    },
    repairs: [
      {
        what: 'The button has words. Before, it was a small calendar, and the voice could only say "button".',
        usual: '<button data-task="book"><svg',
        repaired: '<button type="button" data-task="book">Book an appointment</button>',
        rule: rule('4.1.2', 'Name, role, value', 'name-role-value'),
      },
      {
        what: 'The logo has a description. Before, the voice read out the name of the file.',
        usual: '<img src="harbour-clinic-logo_v2.svg" class="logo" />',
        repaired: '<img src="logo.svg" alt="Harbour Clinic" />',
        rule: rule('1.1.1', 'Non-text content', 'non-text-content'),
      },
      {
        what: 'There are real headings. In a survey, 72 percent of screen reader users jump from heading to heading to find things.',
        usual: '<div class="title">Health,<br />with a view.</div>',
        repaired: '<h1>Health,<br />with a view.</h1>',
        rule: rule('1.3.1', 'Info and relationships', 'info-and-relationships'),
      },
    ],
    people: {
      text: 'People who use a screen reader every day are far quicker than you were, with voices at a speed that others cannot follow. A button without a name stops them too.',
      link: 'https://www.w3.org/WAI/people-use-web/user-stories/story-three/',
      source: 'W3C: the story of Lakshmi, an accountant',
    },
  },
];
