import { createTranslator } from '../shared/i18n.js';
import { createElement } from '../shared/dom.js';
import { formatMoney, joinConversions } from '../shared/rates.js';
import { copyToClipboard } from './clipboard.js';
import { COPY_FEEDBACK_MS, UI_CLASS } from './ui.js';

/**
 * A small fixed panel used when a generic page has a JSON-LD Product price but
 * no price element matched by the generic selectors.
 */
export class JsonLdPanel {
  /**
   * @param {{
   *   document: Document,
   *   locale?: string,
   *   translator?: ReturnType<typeof createTranslator>,
   *   copyText?: (text: string) => Promise<boolean>,
   * }} options
   */
  constructor(options) {
    this.document = options.document;
    this.i18n = options.translator ?? createTranslator(options.locale ?? 'en-US');
    this.locale = this.i18n.locale;
    this.rtl = this.i18n.rtl;
    this.t = this.i18n.t;
    this.copyText = options.copyText ?? ((text) => copyToClipboard(this.document, text));
    this.element = null;
    this.live = null;
    this.copyTimer = null;
    this.onDismiss = null;
  }

  /**
   * @param {{
   *   product: { price: number, name?: string },
   *   conversions: { code: string, formatted: string }[],
   *   onDismiss?: () => void,
   * }} options
   */
  render({ product, conversions, onDismiss }) {
    this.remove();
    this.onDismiss = onDismiss ?? null;
    if (!product || conversions.length === 0) return null;

    const el = (tag, options, children) => createElement(this.document, tag, options, children);

    const close = el('button', {
      className: 'convertili-jsonld-close',
      text: '×',
      attrs: { type: 'button', 'aria-label': this.t('jsonld.close') },
    });
    close.addEventListener('click', () => {
      this.remove();
      this.onDismiss?.();
    });

    const copy = el('button', {
      className: 'convertili-jsonld-copy',
      text: this.t('jsonld.copy'),
      attrs: { type: 'button' },
    });
    copy.addEventListener('click', () => void this.handleCopy(copy, conversions));

    const live = el('span', {
      className: 'convertili-sr-only',
      attrs: { role: 'status', 'aria-live': 'polite' },
    });

    const aside = el(
      'aside',
      {
        className: `${UI_CLASS} convertili-jsonld-panel`,
        attrs: { 'aria-label': this.t('jsonld.heading'), lang: this.locale, dir: this.rtl ? 'rtl' : 'ltr' },
      },
      [
        el('div', { className: 'convertili-jsonld-header' }, [
          el('span', { className: 'convertili-jsonld-title', text: this.t('jsonld.heading') }),
          close,
        ]),
        ...(product.name ? [el('p', { className: 'convertili-jsonld-name', text: product.name })] : []),
        el('p', {
          className: 'convertili-jsonld-original',
          text: `${formatMoney(product.price, this.locale)} TL`,
        }),
        el('p', { className: 'convertili-jsonld-values', text: joinConversions(conversions, ' · ') }),
        copy,
        live,
      ],
    );

    this.document.body.append(aside);
    this.element = aside;
    this.live = live;
    return aside;
  }

  /**
   * @param {HTMLButtonElement} button
   * @param {{ code: string, formatted: string }[]} conversions
   */
  async handleCopy(button, conversions) {
    const text = joinConversions(conversions, ' | ');
    const copied = await this.copyText(text);

    if (this.live) {
      this.live.textContent = copied
        ? this.t('conversion.copyAnnounce', { prices: text })
        : this.t('jsonld.copyFailed');
    }
    if (!copied) return;

    if (this.copyTimer) clearTimeout(this.copyTimer);
    button.textContent = this.t('jsonld.copied');
    this.copyTimer = setTimeout(() => {
      if (button.isConnected) button.textContent = this.t('jsonld.copy');
    }, COPY_FEEDBACK_MS);
  }

  remove() {
    if (this.copyTimer) {
      clearTimeout(this.copyTimer);
      this.copyTimer = null;
    }
    this.element?.remove();
    this.element = null;
    this.live = null;
  }
}
