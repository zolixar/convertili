/**
 * The popup's currency picker: selected currencies as removable chips (in
 * selection order, since compact cards lead with the first), and an "Add"
 * disclosure listing every currency that has a rate, with search.
 * Options are native checkboxes, so keyboard and screen readers work as is.
 */

import { MAX_CURRENCIES } from '../shared/constants.js';
import { createElement } from '../shared/dom.js';
import { currencyName, currencySymbol, isCurrencyCode } from '../shared/currencies.js';

/**
 * @param {{
 *   document: Document,
 *   chips: HTMLElement,
 *   toggle: HTMLButtonElement,
 *   picker: HTMLElement,
 *   search: HTMLInputElement,
 *   options: HTMLElement,
 *   noMatch: HTMLElement,
 *   count: HTMLElement,
 *   t: (key: string, variables?: Record<string, string|number>) => string,
 *   locale: string,
 *   onChange: (currencies: string[]) => void,
 *   notify: (message: string, tone: 'warning') => void,
 * }} options
 */
export function createCurrencyPicker({
  document, chips, toggle, picker, search, options, noMatch, count, t, locale, onChange, notify,
}) {
  const el = (tag, opts, children) => createElement(document, tag, opts, children);
  /** @type {string[]} */
  let selected = [];
  /** @type {string[]} */
  let available = [];

  toggle.addEventListener('click', () => {
    const open = picker.hidden;
    picker.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) search.focus();
  });
  search.addEventListener('input', filter);
  search.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    picker.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus();
  });

  /**
   * @param {string} code
   * @param {boolean} add
   * @returns {boolean} whether the selection changed
   */
  function change(code, add) {
    if (add && !selected.includes(code)) {
      if (selected.length >= MAX_CURRENCIES) {
        notify(t('status.maxCurrencies', { max: MAX_CURRENCIES }), 'warning');
        return false;
      }
      selected = [...selected, code];
    } else if (!add && selected.includes(code)) {
      if (selected.length === 1) {
        notify(t('status.keepOne'), 'warning');
        return false;
      }
      selected = selected.filter((item) => item !== code);
    } else {
      return false;
    }
    renderChips();
    onChange([...selected]);
    return true;
  }

  function renderChips() {
    count.textContent = t('currencies.count', { count: selected.length });
    chips.replaceChildren(...selected.map((code) => {
      const name = currencyName(code, locale);
      const remove = el('button', {
        className: 'chip__remove',
        text: '×',
        attrs: { type: 'button', 'aria-label': t('currencies.remove', { currency: name }), title: name },
      });
      remove.addEventListener('click', () => {
        const index = selected.indexOf(code);
        if (!change(code, false)) return;
        syncChecks();
        // This button is gone; keep keyboard users where they were.
        const rest = /** @type {NodeListOf<HTMLElement>} */ (chips.querySelectorAll('.chip__remove'));
        rest[Math.min(index, rest.length - 1)]?.focus();
      });
      return el('span', { className: 'chip chip--selected', attrs: { 'data-code': code, title: name } }, [
        el('span', { className: 'chip__symbol', text: currencySymbol(code, locale), attrs: { 'aria-hidden': 'true' } }),
        el('span', { text: code }),
        remove,
      ]);
    }));
  }

  function renderOptions() {
    const byName = (a, b) => currencyName(a, locale).localeCompare(currencyName(b, locale), locale);
    const rest = available.filter((code) => !selected.includes(code)).sort(byName);
    options.replaceChildren(...[...selected, ...rest].map((code) => {
      const name = currencyName(code, locale);
      const input = el('input', {
        className: 'visually-hidden',
        attrs: { type: 'checkbox', name: 'convertili-currency', value: code },
      });
      input.checked = selected.includes(code);
      input.addEventListener('change', () => {
        if (!change(code, input.checked)) input.checked = !input.checked;
      });
      return el('label', {
        className: 'picker__option',
        attrs: { 'data-search': `${code} ${name}`.toLowerCase() },
      }, [
        input,
        el('span', { className: 'picker__symbol', text: currencySymbol(code, locale), attrs: { 'aria-hidden': 'true' } }),
        el('span', { className: 'picker__name truncate', text: name }),
        el('span', { className: 'picker__code', text: code }),
      ]);
    }));
    filter();
  }

  function syncChecks() {
    for (const input of options.querySelectorAll('input')) {
      /** @type {HTMLInputElement} */ (input).checked = selected.includes(/** @type {HTMLInputElement} */ (input).value);
    }
  }

  function filter() {
    const query = search.value.trim().toLowerCase();
    let shown = 0;
    for (const option of /** @type {NodeListOf<HTMLElement>} */ (options.querySelectorAll('.picker__option'))) {
      const match = !query || option.dataset.search.includes(query);
      option.hidden = !match;
      if (match) shown += 1;
    }
    noMatch.hidden = shown > 0;
  }

  return {
    /** @param {string[]} codes */
    setSelected(codes) {
      // The popup's own save comes back as a storage event. Rebuilding the
      // list then would drop its focus and scroll position.
      if (codes.length === selected.length && codes.every((code, i) => code === selected[i])) return;
      selected = [...codes];
      renderChips();
      renderOptions();
    },
    /** @param {string[]} codes currencies with a usable rate */
    setAvailable(codes) {
      const next = [...new Set(codes)].filter(isCurrencyCode);
      if (next.length === available.length && next.every((code, i) => code === available[i])) return;
      available = next;
      renderOptions();
    },
  };
}
