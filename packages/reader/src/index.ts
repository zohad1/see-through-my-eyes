import { computeAccessibleName, getRole } from 'dom-accessibility-api';

/** One stop of a screen reader. */
export interface Stop {
  element: Element;
  kind: 'heading' | 'link' | 'button' | 'field' | 'image' | 'text';
  /** What the voice says. */
  says: string;
}

const FIELDS: Record<string, string> = {
  textbox: 'edit',
  searchbox: 'search edit',
  spinbutton: 'spin button',
  combobox: 'combo box',
  checkbox: 'check box',
  radio: 'radio button',
};
const LANDMARKS: Record<string, string> = {
  banner: 'banner',
  navigation: 'navigation',
  main: 'main',
  contentinfo: 'content info',
  region: 'region',
  form: 'form',
  list: 'list',
};
/** Their text belongs to the line around them. */
const INLINE = new Set(['B', 'STRONG', 'EM', 'I', 'SPAN', 'SMALL', 'BR', 'TIME', 'ABBR', 'CODE']);

const tidy = (text: string) => text.replace(/\s+/g, ' ').trim();
const isElement = (node: Node): node is Element => node.nodeType === 1;

function isHidden(element: Element) {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  return (
    element.getAttribute('aria-hidden') === 'true' ||
    style?.display === 'none' ||
    style?.visibility === 'hidden'
  );
}

/** Without a name, a screen reader can only spell out the address. */
function address(element: Element) {
  const path = element.querySelector('img')?.getAttribute('src') ?? element.getAttribute('href');
  return tidy((path?.split('/').pop() ?? '').replace(/[-_.#?=&]+/g, ' '));
}

function control(element: Element, role: string): Stop | undefined {
  const name = tidy(computeAccessibleName(element));
  const list = (...parts: (string | false | null)[]) => parts.filter(Boolean).join(', ');
  if (role === 'heading') {
    const level = element.getAttribute('aria-level') ?? element.tagName.slice(1);
    return { element, kind: 'heading', says: list(`heading level ${level}`, name) };
  }
  if (role === 'link')
    return { element, kind: 'link', says: list('link', name || address(element)) };
  if (role === 'button') return { element, kind: 'button', says: list('button', name) };
  if (role === 'img') {
    // An image without any description is passed over in silence.
    return name ? { element, kind: 'image', says: list('graphic', name) } : undefined;
  }
  if (role in FIELDS) {
    const { value } = element as HTMLInputElement;
    const description = (element.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map((id) => element.ownerDocument.getElementById(id)?.textContent ?? '');
    const says = list(
      name,
      FIELDS[role] ?? role,
      element.hasAttribute('required') && 'required',
      element.getAttribute('aria-invalid') === 'true' && 'invalid entry',
      value || 'blank',
      tidy(description.join(' ')),
    );
    return { element, kind: 'field', says };
  }
  return undefined;
}

/**
 * Everything that a screen reader stops at, in reading order. The wording follows NVDA, which is
 * free and widely used.
 */
export function listen(root: Element): Stop[] {
  const stops: Stop[] = [];
  let line = '';
  let lineOf: Element = root;
  let before = '';
  const push = (stop: Stop) => {
    stops.push({ ...stop, says: before + stop.says });
    before = '';
  };
  const endLine = () => {
    const says = tidy(line);
    line = '';
    if (says) push({ element: lineOf, kind: 'text', says });
  };

  const visit = (element: Element) => {
    if (isHidden(element) || ['SCRIPT', 'STYLE', 'TEMPLATE'].includes(element.tagName)) return;
    const role = getRole(element) ?? '';
    const stop = control(element, role);
    if (stop || role === 'img') {
      endLine();
      if (stop) push(stop);
      return;
    }
    // A label is read together with its field.
    if (element.tagName === 'LABEL' && (element as HTMLLabelElement).control) return;
    const isInline = INLINE.has(element.tagName);
    const isCell = element.tagName === 'TH' || element.tagName === 'TD';
    if (!isInline && !isCell) endLine();
    if (role in LANDMARKS) {
      const name = tidy(element.getAttribute('aria-label') ?? '');
      const items = role === 'list' ? ` with ${element.children.length} items` : '';
      // Regions and forms only count when they have a name.
      if (name || !['region', 'form'].includes(role))
        before += `${[name, LANDMARKS[role] + items].filter(Boolean).join(' ')}, `;
    }
    for (const node of element.childNodes)
      if (isElement(node)) {
        visit(node);
        // Cells of one row are one line, with a pause between them.
        if (node.tagName === 'TH' || node.tagName === 'TD') line = tidy(line) && `${tidy(line)}, `;
      } else if (node.nodeType === 3) {
        if (!tidy(line)) lineOf = element;
        line += node.textContent;
      }
    if (element.tagName === 'TR') line = line.replace(/, $/, '');
    if (!isInline && !isCell) endLine();
  };
  visit(root);
  endLine();
  return stops;
}

/** The next stop of this kind, or undefined. Starts after `from`. */
export function jump(stops: Stop[], from: number, kind?: Stop['kind'], way: 1 | -1 = 1) {
  for (let i = from + way; i >= 0 && i < stops.length; i += way)
    if (!kind || stops[i]?.kind === kind) return i;
  return undefined;
}
