/**
 * Pick the injected UI theme from the host page: Convertili's chips and panel
 * switch to the dark token set when they sit on a dark background.
 */

// Below this relative luminance, light text contrasts better than dark text
// (the two are equal at about 0.18).
const DARK_LUMINANCE = 0.18;
// Backgrounds more transparent than this let the parent's colour show through.
const OPAQUE_ALPHA = 0.5;

/**
 * Parse a computed `rgb()`/`rgba()` colour.
 *
 * @param {string} value
 * @returns {[number, number, number, number]|null} red, green, blue (0–255) and alpha (0–1)
 */
export function parseColor(value) {
  const match = /^rgba?\(([^)]+)\)$/.exec(String(value).trim());
  if (!match) return null;
  const parts = match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  if (parts.length < 3 || parts.some((part) => !Number.isFinite(part))) return null;
  return [parts[0], parts[1], parts[2], parts[3] ?? 1];
}

/**
 * WCAG relative luminance of an sRGB colour.
 *
 * @param {[number, number, number, ...number[]]} color
 */
export function relativeLuminance([red, green, blue]) {
  const [r, g, b] = [red, green, blue].map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Whether the background behind `element` is dark. Walks up to the first
 * mostly opaque background colour; a page without one counts as light.
 *
 * @param {Element} element
 * @param {Map<Element, boolean>} [cache] shared across calls in one scan;
 *   ancestors with transparent backgrounds share their result
 */
export function isDarkSurface(element, cache) {
  const window = element.ownerDocument.defaultView;
  /** @type {Element[]} */
  const visited = [];
  let dark = false;
  for (let node = element; node; node = node.parentElement) {
    if (cache?.has(node)) {
      dark = cache.get(node);
      break;
    }
    visited.push(node);
    const color = parseColor(window.getComputedStyle(node).backgroundColor);
    if (color && color[3] >= OPAQUE_ALPHA) {
      dark = relativeLuminance(color) < DARK_LUMINANCE;
      break;
    }
  }
  for (const node of visited) cache?.set(node, dark);
  return dark;
}
