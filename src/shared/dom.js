/**
 * Translate static markup: `data-i18n` sets text; `data-i18n-aria-label`,
 * `data-i18n-title` and `data-i18n-placeholder` set those attributes.
 *
 * @param {ParentNode} root
 * @param {(key: string) => string} t
 */
export function localizeDocument(root, t) {
  for (const node of root.querySelectorAll('[data-i18n]')) {
    node.textContent = t(/** @type {HTMLElement} */ (node).dataset.i18n);
  }
  for (const node of root.querySelectorAll('[data-i18n-aria-label]')) {
    node.setAttribute('aria-label', t(/** @type {HTMLElement} */ (node).dataset.i18nAriaLabel));
  }
  for (const node of root.querySelectorAll('[data-i18n-title]')) {
    node.setAttribute('title', t(/** @type {HTMLElement} */ (node).dataset.i18nTitle));
  }
  for (const node of root.querySelectorAll('[data-i18n-placeholder]')) {
    node.setAttribute('placeholder', t(/** @type {HTMLElement} */ (node).dataset.i18nPlaceholder));
  }
}

/**
 * Create an element in one call. Text is always set with textContent, never
 * parsed as HTML.
 *
 * @template {keyof HTMLElementTagNameMap} K
 * @param {Document} document
 * @param {K} tagName
 * @param {{ className?: string, text?: string, attrs?: Record<string, string> }} [options]
 * @param {(Node|string)[]} [children]
 * @returns {HTMLElementTagNameMap[K]}
 */
export function createElement(document, tagName, options = {}, children = []) {
  const { className, text, attrs = {} } = options;
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
  element.append(...children);
  return element;
}
