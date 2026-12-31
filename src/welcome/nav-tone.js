/**
 * The floating bar turns to dark glass while it lies over something that is
 * dark in both themes.
 */

import { UI_DARK_CLASS } from '../content/ui.js';

/**
 * @param {Document} document
 * @param {HTMLElement} nav
 */
export function observeNavTone(document, nav) {
  const window = document.defaultView;
  const darkSurfaces = [...document.querySelectorAll('.band, .bento__card--privacy')];
  let queued = false;

  const update = () => {
    queued = false;
    const bar = nav.getBoundingClientRect();
    const middle = bar.top + bar.height / 2;
    nav.classList.toggle(UI_DARK_CLASS, darkSurfaces.some((surface) => {
      const { top, bottom } = surface.getBoundingClientRect();
      return bottom > top && top <= middle && bottom >= middle;
    }));
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(update);
  };

  update();
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue, { passive: true });
}
