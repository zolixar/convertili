/**
 * Outline icons for the welcome page: 24px grid, 1.75 stroke, round joins.
 * Path data from Lucide (https://lucide.dev, ISC License).
 */

const SVG = 'http://www.w3.org/2000/svg';

/** @type {Record<string, { paths?: string[], circles?: [number, number, number][] }>} */
const ICONS = {
  bag: {
    paths: ['M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z', 'M3 6h18', 'M16 10a4 4 0 0 1-8 0'],
  },
  scale: {
    paths: [
      'm16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z',
      'm2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z',
      'M7 21h10',
      'M12 3v18',
      'M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2',
    ],
  },
  tag: {
    paths: ['M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z'],
    circles: [[7.5, 7.5, 0.5]],
  },
  globe: {
    paths: ['M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20', 'M2 12h20'],
    circles: [[12, 12, 10]],
  },
};

/**
 * @param {Document} document
 * @param {string} name
 * @param {string} [className]
 * @returns {SVGSVGElement}
 */
export function createIcon(document, name, className = '') {
  const icon = ICONS[name] ?? ICONS.globe;
  const svg = document.createElementNS(SVG, 'svg');
  for (const [key, value] of Object.entries({
    viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.75',
    'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
  })) svg.setAttribute(key, value);
  if (className) svg.setAttribute('class', className);
  for (const d of icon.paths ?? []) {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  for (const [cx, cy, r] of icon.circles ?? []) {
    const circle = document.createElementNS(SVG, 'circle');
    circle.setAttribute('cx', String(cx));
    circle.setAttribute('cy', String(cy));
    circle.setAttribute('r', String(r));
    svg.append(circle);
  }
  return svg;
}
