/**
 * The welcome page's "launcher": a working converter styled like a command
 * bar. Type an amount to convert it, add letters ("eur") to filter, switch
 * tabs, move with the arrow keys and press Enter to copy or open.
 *
 * Accessibility follows the combobox pattern: the input keeps focus and
 * points at the active option with aria-activedescendant.
 */

import { CROSS_RATES, REFERENCE_CURRENCIES } from '../shared/constants.js';
import { currencyName, currencySymbol } from '../shared/currencies.js';
import { createElement } from '../shared/dom.js';
import { parseAmountInput } from '../shared/price-parser.js';
import { buildConversions, crossRate, formatMoney, tryPerUnit } from '../shared/rates.js';

const NUMBER = /\d[\d.,\s]*/;

/**
 * Split "1.299,90 eur" into an amount and a lower-case filter word.
 *
 * @param {string} value
 * @returns {{ amount: number|null, filter: string }}
 */
export function parseLauncherQuery(value) {
  const text = String(value ?? '');
  const numeric = NUMBER.exec(text)?.[0].trim() ?? '';
  const filter = text
    .replace(new RegExp(NUMBER.source, 'g'), ' ')
    .replace(/₺|(?<!\p{L})(?:tl|try)(?!\p{L})/giu, ' ')
    .trim()
    .toLowerCase();
  return { amount: numeric ? parseAmountInput(numeric) : null, filter };
}

/**
 * @typedef {{
 *   key: string,
 *   icon: string,
 *   label: string,
 *   sub?: string,
 *   value?: string,
 *   action: { kind: 'copy', text: string } | { kind: 'open', url: string } | null,
 *   search: string,
 * }} LauncherRow
 */

/**
 * @param {{
 *   document: Document,
 *   input: HTMLInputElement,
 *   tabs: HTMLButtonElement[],
 *   list: HTMLElement,
 *   note: HTMLElement,
 *   status: HTMLElement,
 *   actionHint: HTMLElement,
 *   t: (key: string, variables?: Record<string, string|number>) => string,
 *   locale: string,
 *   getRates: () => { rates: Record<string, number>, example: boolean },
 *   shops: { id: string, name: string, detail: string, badge: string, url?: string }[],
 *   copyText: (text: string) => Promise<boolean>,
 *   openUrl: (url: string) => void,
 * }} options
 */
export function createLauncher(options) {
  const { document, input, tabs, list, note, status, actionHint, t, locale, getRates, shops, copyText, openUrl } = options;
  const el = (tag, opts, children) => createElement(document, tag, opts, children);
  let tab = 'convert';
  let active = 0;
  /** @type {LauncherRow[]} */
  let rows = [];

  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'true');
  list.setAttribute('role', 'listbox');

  /** @returns {LauncherRow[]} */
  function convertRows(amount) {
    const { rates } = getRates();
    if (amount === null) return [];
    return buildConversions(amount, rates, REFERENCE_CURRENCIES, locale).map(({ code, formatted }) => ({
      key: code,
      icon: currencySymbol(code, locale) || code.slice(0, 1),
      label: currencyName(code, locale),
      sub: code,
      value: `${formatted} ${code}`,
      action: { kind: 'copy', text: `${formatted} ${code}` },
      search: `${code} ${currencyName(code, locale)}`.toLowerCase(),
    }));
  }

  /** @returns {LauncherRow[]} */
  function rateRows() {
    const { rates } = getRates();
    const perTry = REFERENCE_CURRENCIES
      .map((code) => ({ from: code, to: 'TRY', rate: tryPerUnit(rates, code) }))
      .filter(({ rate }) => rate !== null);
    const cross = CROSS_RATES
      .map(([from, to]) => ({ from, to, rate: crossRate(rates, from, to) }))
      .filter(({ rate }) => rate !== null);
    return [...perTry, ...cross].map(({ from, to, rate }) => {
      const value = `${formatMoney(rate, locale)} ${to}`;
      return {
        key: `${from}-${to}`,
        icon: currencySymbol(from, locale) || from.slice(0, 1),
        label: `1 ${from}`,
        sub: currencyName(from, locale),
        value: `= ${value}`,
        action: { kind: 'copy', text: `1 ${from} = ${value}` },
        search: `${from} ${to} ${currencyName(from, locale)}`.toLowerCase(),
      };
    });
  }

  /** @returns {LauncherRow[]} */
  function shopRows() {
    return shops.map((shop) => ({
      key: shop.id,
      icon: shop.name.slice(0, 1),
      label: shop.name,
      sub: shop.detail,
      value: shop.badge,
      action: shop.url ? { kind: 'open', url: shop.url } : null,
      search: `${shop.name} ${shop.detail}`.toLowerCase(),
    }));
  }

  function render() {
    const { amount, filter } = parseLauncherQuery(input.value);
    const all = tab === 'convert' ? convertRows(amount) : tab === 'rates' ? rateRows() : shopRows();
    rows = filter ? all.filter((row) => row.search.includes(filter)) : all;
    active = Math.min(active, Math.max(rows.length - 1, 0));

    for (const button of tabs) {
      const selected = button.dataset.tab === tab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      if (selected) list.setAttribute('aria-label', button.textContent.trim());
    }
    actionHint.textContent = t(tab === 'shops' ? 'welcome.launcher.open' : 'welcome.launcher.copy');
    note.textContent = getRates().example && tab !== 'shops' ? t('welcome.launcher.example') : '';

    if (rows.length === 0) {
      const message = filter && (amount !== null || tab !== 'convert')
        ? t('welcome.launcher.noMatch', { query: filter })
        : t('welcome.launcher.empty');
      list.replaceChildren(el('li', { className: 'launcher__empty', text: message, attrs: { role: 'presentation' } }));
      input.removeAttribute('aria-activedescendant');
      return;
    }

    list.replaceChildren(...rows.map((row, index) => {
      const item = el('li', {
        className: `launcher__row${index === active ? ' is-active' : ''}`,
        attrs: { id: `launcher-option-${index}`, role: 'option', 'aria-selected': String(index === active) },
      }, [
        el('span', { className: 'launcher__icon medallion', text: row.icon, attrs: { 'aria-hidden': 'true' } }),
        el('span', { className: 'launcher__label' }, [
          el('span', { text: row.label }),
          ...(row.sub ? [el('span', { className: 'launcher__sub', text: row.sub })] : []),
        ]),
        ...(row.value ? [el('span', { className: 'launcher__value', text: row.value })] : []),
        el('kbd', { className: 'kbd', text: '↵', attrs: { 'aria-hidden': 'true' } }),
      ]);
      item.addEventListener('mousemove', () => setActive(index));
      item.addEventListener('click', () => void activate(index));
      return item;
    }));
    input.setAttribute('aria-activedescendant', `launcher-option-${active}`);
  }

  /** @param {number} index */
  function setActive(index) {
    if (index === active || rows.length === 0) return;
    active = (index + rows.length) % rows.length;
    for (const [i, item] of [...list.children].entries()) {
      item.classList.toggle('is-active', i === active);
      item.setAttribute('aria-selected', String(i === active));
    }
    input.setAttribute('aria-activedescendant', `launcher-option-${active}`);
    list.children[active]?.scrollIntoView?.({ block: 'nearest' });
  }

  /** @param {number} index */
  async function activate(index) {
    const action = rows[index]?.action;
    if (!action) return;
    if (action.kind === 'open') {
      openUrl(action.url);
      return;
    }
    if (await copyText(action.text)) {
      status.textContent = t('welcome.launcher.copied', { value: action.text });
      note.textContent = status.textContent;
    }
  }

  /** @param {string} next */
  function setTab(next) {
    tab = next;
    active = 0;
    render();
  }

  input.addEventListener('input', () => {
    active = 0;
    render();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setActive(active + (event.key === 'ArrowDown' ? 1 : -1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      void activate(active);
    }
  });
  for (const [index, button] of tabs.entries()) {
    button.addEventListener('click', () => setTab(button.dataset.tab));
    button.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      const step = (event.key === 'ArrowRight') !== (document.dir === 'rtl') ? 1 : -1;
      const next = tabs[(index + step + tabs.length) % tabs.length];
      next.focus();
      setTab(next.dataset.tab);
    });
  }

  render();
  return { render, setTab };
}
