/**
 * The welcome page's shop grid, filterable by category.
 */

import { createElement } from '../shared/dom.js';
import { createIcon } from './icons.js';

export const SHOP_CATEGORIES = Object.freeze(['all', 'marketplace', 'comparison', 'classifieds', 'anyShop']);

// Category and icon per built-in site; a new site defaults to a marketplace.
const SITE_STYLE = Object.freeze({
  trendyol: { category: 'marketplace', icon: 'bag' },
  hepsiburada: { category: 'marketplace', icon: 'bag' },
  n11: { category: 'marketplace', icon: 'bag' },
  akakce: { category: 'comparison', icon: 'scale' },
  sahibinden: { category: 'classifieds', icon: 'tag' },
});

/**
 * @typedef {{ id: string, name: string, detail: string, category: string, icon: string, badge: string, url?: string }} ShopEntry
 */

/**
 * @param {readonly { id: string, name: string, hostname: string }[]} sites
 * @param {(key: string, variables?: Record<string, string|number>) => string} t
 * @returns {ShopEntry[]}
 */
export function shopEntries(sites, t) {
  return [
    ...sites.map((site) => ({
      id: site.id,
      name: site.name,
      detail: t(`welcome.shop.${site.id}`),
      ...(SITE_STYLE[site.id] ?? { category: 'marketplace', icon: 'bag' }),
      badge: t('welcome.launcher.auto'),
      url: `https://www.${site.hostname}/`,
    })),
    {
      id: 'any',
      name: t('welcome.shop.any.title'),
      detail: t('welcome.shop.any'),
      category: 'anyShop',
      icon: 'globe',
      badge: t('welcome.launcher.onDemand'),
    },
  ];
}

/**
 * @param {{
 *   document: Document,
 *   filters: HTMLElement,
 *   grid: HTMLElement,
 *   entries: ShopEntry[],
 *   t: (key: string) => string,
 * }} options
 */
export function renderShops({ document, filters, grid, entries, t }) {
  const el = (tag, options, children) => createElement(document, tag, options, children);
  let active = 'all';

  const buttons = SHOP_CATEGORIES
    .filter((category) => category === 'all' || entries.some((entry) => entry.category === category))
    .map((category) => {
      const button = el('button', {
        className: 'filter',
        text: t(`welcome.shops.${category}`),
        attrs: { type: 'button', 'aria-pressed': String(category === active), 'data-category': category },
      });
      button.addEventListener('click', () => {
        active = category;
        render();
      });
      return button;
    });
  filters.replaceChildren(...buttons);

  function render() {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.category === active));
    }
    const visible = entries.filter((entry) => active === 'all' || entry.category === active);
    grid.replaceChildren(...visible.map((entry) => el('li', { className: 'shop-card cloud-card tilt', attrs: { 'data-shop': entry.id } }, [
      el('span', { className: 'medallion tilt__front' }, [createIcon(document, entry.icon, 'shop-card__icon')]),
      el('div', { className: 'shop-card__body' }, [
        el('span', { className: 'shop-card__name', text: entry.name }),
        el('span', { className: 'shop-card__text', text: entry.detail }),
        el('span', { className: 'badge', text: entry.badge }),
      ]),
    ])));
  }

  render();
  return { render };
}
