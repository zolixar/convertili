/**
 * The 3D glass ring of the design system: one share of a whole, drawn as a
 * glass tube lying in a groove. Six layers, back to front: the housing (CSS),
 * the groove, the light the tube casts, the tube, its shine, and the hub.
 *
 * It is a picture of something the page also says in words, so it is hidden
 * from screen readers. Colours come from `data-tone` and design tokens; see
 * `.glass-ring` in src/styles/components.css.
 */

import { createElement } from './dom.js';

const SVG = 'http://www.w3.org/2000/svg';
let count = 0;

/**
 * @param {Document} document
 * @param {{ size: number, stroke: number, small?: boolean }} options in CSS pixels
 * @returns {{
 *   element: HTMLElement,
 *   hub: HTMLElement,
 *   set: (share: number, tone?: 'success'|'warning') => void,
 * }}
 */
export function createGlassRing(document, { size, stroke, small = false }) {
  const id = `glass-ring-${count += 1}`;
  const centre = size / 2;
  const radius = centre - stroke * 1.15;
  const groove = stroke * 1.18;
  const hubInset = centre - (radius - groove / 2 - stroke * 0.22);
  // Round ends reach half a stroke past the arc, so the arc makes room for them.
  const cap = (stroke / 2 / (2 * Math.PI * radius)) * 100;
  const round = (value) => String(Math.round(value * 100) / 100);

  /** @param {string} tag @param {Record<string, string|number>} attrs @param {Node[]} [children] */
  const node = (tag, attrs, children = []) => {
    const element = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(attrs)) {
      element.setAttribute(name, typeof value === 'number' ? round(value) : value);
    }
    element.append(...children);
    return element;
  };
  // Every gradient runs from the top left, where the light comes from.
  const gradient = (name, [x1, y1, x2, y2], stops) => node('linearGradient', {
    id: `${id}-${name}`, gradientUnits: 'userSpaceOnUse', x1: x1 * size, y1: y1 * size, x2: x2 * size, y2: y2 * size,
  }, stops.map(([offset, className]) => node('stop', { offset, class: `glass-ring__${className}` })));
  const paint = (name) => `url(#${id}-${name})`;
  const circle = (r, attrs) => node('circle', { cx: centre, cy: centre, r, fill: 'none', ...attrs });

  // A path from the top, clockwise. Rotating a circle would turn its light too.
  const start = (cap / 100) * 2 * Math.PI;
  const arc = (r, attrs) => {
    const x = Math.sin(start) * r;
    const y = -Math.cos(start) * r;
    const half = (toX, toY) => `A${round(r)} ${round(r)} 0 0 1 ${round(centre + toX)} ${round(centre + toY)}`;
    return node('path', {
      d: `M${round(centre + x)} ${round(centre + y)}${half(-x, -y)}${half(x, y)}`,
      pathLength: '100', fill: 'none', 'stroke-linecap': 'round', ...attrs,
      class: `glass-ring__arc ${attrs.class ?? ''}`.trim(),
    });
  };

  const svg = node('svg', { viewBox: `0 0 ${size} ${size}`, class: 'glass-ring__drawing' }, [
    node('defs', {}, [
      gradient('groove', [0.5, 0, 0.5, 1], [['0', 'groove-top'], ['1', 'groove-bottom']]),
      gradient('tube', [0.12, 0.08, 0.88, 0.92], [['0', 'high'], ['1', 'low']]),
      gradient('shine', [0.19, 0.08, 0.81, 0.92], [
        ['0', 'bright'], ['.45', 'soft'], ['.78', 'shade'], ['1', 'back'],
      ]),
      node('filter', { id: `${id}-cast`, x: '-30%', y: '-30%', width: '160%', height: '160%' }, [
        node('feGaussianBlur', { stdDeviation: stroke * 0.24 }),
        node('feOffset', { dy: stroke * 0.18 }),
      ]),
    ]),
    circle(radius, { stroke: paint('groove'), 'stroke-width': groove }),
    circle(radius - groove / 2, { class: 'glass-ring__line', 'stroke-width': 0.8 }),
    circle(radius + groove / 2, { class: 'glass-ring__rim', 'stroke-width': 0.9 }),
    node('g', { class: 'glass-ring__tube' }, [
      arc(radius, { class: 'glass-ring__cast', 'stroke-width': stroke * 0.92, filter: paint('cast') }),
      arc(radius, { stroke: paint('tube'), 'stroke-width': stroke, 'stroke-opacity': '.92' }),
      arc(radius, { stroke: paint('shine'), 'stroke-width': stroke * 0.54 }),
      arc(radius + stroke * 0.3, { stroke: paint('shine'), 'stroke-width': Math.max(0.6, stroke * 0.07) }),
    ]),
  ]);

  const hub = createElement(document, 'span', { className: 'glass-ring__hub' });
  hub.style.inset = `${round((hubInset / size) * 100)}%`;
  const element = createElement(document, 'span', {
    className: `glass-ring${small ? ' glass-ring--small' : ''}`,
    attrs: { 'aria-hidden': 'true', 'data-empty': '' },
  });
  element.style.width = `${size}px`;
  element.style.height = `${size}px`;
  element.append(svg, hub);

  return {
    element,
    hub,
    set(share, tone = 'success') {
      const filled = Math.min(1, Math.max(0, Number.isFinite(share) ? share : 0));
      element.toggleAttribute('data-empty', filled === 0);
      element.dataset.tone = tone;
      element.style.setProperty('--_rest', round(100 - Math.max(0.01, filled * 100 - 2 * cap)));
    },
  };
}
