/**
 * Keycaps for the toggle shortcut: small inline caps and large 3D caps that
 * press while the matching key is held.
 */

import { createElement } from '../shared/dom.js';

/** @type {Record<string, { symbol: string, name: string, modifier?: 'altKey'|'shiftKey'|'ctrlKey'|'metaKey' }>} */
const KEYS = {
  Alt: { symbol: '⌥', name: 'Alt', modifier: 'altKey' },
  Option: { symbol: '⌥', name: 'Option', modifier: 'altKey' },
  '⌥': { symbol: '⌥', name: 'Option', modifier: 'altKey' },
  Shift: { symbol: '⇧', name: 'Shift', modifier: 'shiftKey' },
  '⇧': { symbol: '⇧', name: 'Shift', modifier: 'shiftKey' },
  Ctrl: { symbol: '⌃', name: 'Ctrl', modifier: 'ctrlKey' },
  MacCtrl: { symbol: '⌃', name: 'Control', modifier: 'ctrlKey' },
  '⌃': { symbol: '⌃', name: 'Control', modifier: 'ctrlKey' },
  Command: { symbol: '⌘', name: 'Command', modifier: 'metaKey' },
  '⌘': { symbol: '⌘', name: 'Command', modifier: 'metaKey' },
};

/**
 * Split a Chrome shortcut ("Alt+Shift+C" or "⌥⇧C") into keys.
 *
 * @param {string} shortcut
 * @returns {string[]}
 */
export function shortcutKeys(shortcut) {
  const value = String(shortcut ?? '').trim();
  if (!value) return [];
  if (value.includes('+')) return value.split('+').map((key) => key.trim()).filter(Boolean);
  return [...value];
}

/** @param {string} key */
function keyInfo(key) {
  return KEYS[key] ?? { symbol: key.toUpperCase(), name: '' };
}

/**
 * @param {Document} document
 * @param {string[]} keys
 * @returns {HTMLElement[]} small inline keycaps
 */
export function smallKeycaps(document, keys) {
  return keys.map((key) => createElement(document, 'kbd', { className: 'kbd', text: keyInfo(key).symbol }));
}

/**
 * Render large keycaps and press them while the real keys are held.
 *
 * @param {Document} document
 * @param {HTMLElement} container
 * @param {string[]} keys
 */
export function renderKeycaps(document, container, keys) {
  const caps = keys.map((key) => {
    const info = keyInfo(key);
    const cap = createElement(document, 'span', { className: 'keycap' }, [
      createElement(document, 'span', { className: 'keycap__symbol', text: info.symbol }),
      ...(info.name ? [createElement(document, 'span', { className: 'keycap__name', text: info.name })] : []),
    ]);
    return { cap, info, key };
  });
  container.replaceChildren(...caps.map(({ cap }) => cap));

  /** @param {KeyboardEvent} event */
  const update = (event) => {
    for (const { cap, info, key } of caps) {
      const held = info.modifier
        ? event[info.modifier]
        : event.type === 'keydown' && event.key.toLowerCase() === key.toLowerCase();
      cap.classList.toggle('is-pressed', Boolean(held));
    }
  };
  const release = () => caps.forEach(({ cap }) => cap.classList.remove('is-pressed'));
  const window = document.defaultView;
  window.addEventListener('keydown', update);
  window.addEventListener('keyup', update);
  window.addEventListener('blur', release);
  return caps.map(({ cap }) => cap);
}
