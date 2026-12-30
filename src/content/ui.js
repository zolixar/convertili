/**
 * Shared names and timings for the UI Convertili injects into host pages.
 */

import { ACCENTS, DEFAULT_ACCENT } from '../shared/constants.js';

// Every root element Convertili injects carries this class. It scopes the
// design tokens (src/styles/tokens.css) and marks nodes the content runtime
// must ignore when it reads prices or watches mutations.
export const UI_CLASS = 'convertili-ui';
export const UI_SELECTOR = `.${UI_CLASS}`;
// Added to injected UI that sits on a dark host page (see theme.js).
export const UI_DARK_CLASS = 'convertili-ui--dark';
// Follows the system setting instead: the extension's own pages, and the example
// conversions on them.
export const UI_AUTO_CLASS = 'convertili-ui--auto';

const ACCENT_CLASSES = ACCENTS.filter((name) => name !== DEFAULT_ACCENT).map(accentClass);

/** @param {string} accent */
function accentClass(accent) {
  return `convertili-ui--accent-${accent}`;
}

/**
 * Give an element that carries UI_CLASS the accent the user picked. The default
 * needs no class.
 *
 * @param {Element} element
 * @param {string} [accent]
 */
export function applyAccent(element, accent = DEFAULT_ACCENT) {
  element.classList.remove(...ACCENT_CLASSES);
  if (accent !== DEFAULT_ACCENT) element.classList.add(accentClass(accent));
}

// Fired on the document by a starting content runtime. A copy left behind by
// an extension update or reload lives in another JavaScript world but shares
// the DOM, so an event is the only way to tell it to stop.
export const TAKEOVER_EVENT = 'convertili:takeover';

export const COPY_FEEDBACK_MS = 1200;
export const ANNOUNCE_CLEAR_MS = 2500;
