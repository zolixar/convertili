/**
 * Cards marked `.tilt` lean a few degrees towards a mouse, and the light on
 * them follows it. Touch, keyboard and reduced motion leave them still.
 */

const SELECTOR = '.tilt';
const MAX_DEGREES = 3.5;
const ALLOWED = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

/** @param {Document} document */
export function tiltCards(document) {
  const allowed = document.defaultView.matchMedia?.(ALLOWED);
  if (!allowed) return;
  /** @type {HTMLElement|null} */
  let current = null;

  const release = () => {
    current?.classList.remove('is-tilted');
    current = null;
  };

  document.addEventListener('pointermove', (event) => {
    const target = /** @type {Element} */ (event.target);
    const card = allowed.matches ? /** @type {HTMLElement|null} */ (target.closest?.(SELECTOR) ?? null) : null;
    if (card !== current) release();
    if (!card) return;
    current = card;
    const { left, top, width, height } = card.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (event.clientX - left) / width));
    const y = Math.min(1, Math.max(0, (event.clientY - top) / height));
    const set = (name, value) => card.style.setProperty(name, value);
    set('--_tilt-x', `${((0.5 - y) * 2 * MAX_DEGREES).toFixed(2)}deg`);
    set('--_tilt-y', `${((x - 0.5) * 2 * MAX_DEGREES).toFixed(2)}deg`);
    set('--_light-x', `${(x * 100).toFixed(1)}%`);
    set('--_light-y', `${(y * 100).toFixed(1)}%`);
    card.classList.add('is-tilted');
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', release);
  document.addEventListener('scroll', release, { passive: true });
}
