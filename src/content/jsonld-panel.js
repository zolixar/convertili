import { createTranslator } from '../shared/i18n.js';
import { createElement } from '../shared/dom.js';
import { formatMoney, joinConversions } from '../shared/rates.js';
import { copyToClipboard } from './clipboard.js';
import { isDarkSurface } from './theme.js';
import { COPY_FEEDBACK_MS, UI_CLASS, UI_DARK_CLASS, applyAccent } from './ui.js';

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
   * Show the panel. With conversions it lists them with a copy button; with
   * only a note it shows the message (e.g. an unreadable right-click
   * selection).
   *
   * @param {{
   *   product: { price: number, name?: string }|null,
   *   conversions: { code: string, formatted: string }[],
   *   heading?: string,
   *   original?: string,
   *   note?: string,
   *   accent?: string,
   *   onDismiss?: () => void,
   * }} options
   */
  render({ product, conversions, heading, original, note = '', accent, onDismiss }) {
    this.remove();
    this.onDismiss = onDismiss ?? null;
    const hasValues = Boolean(product) && conversions.length > 0;
    if (!hasValues && !note) return null;

    const el = (tag, options, children) => createElement(this.document, tag, options, children);
    const title = heading ?? this.t('jsonld.heading');

    const close = el('button', {
      className: 'convertili-jsonld-close',
      text: '×',
      attrs: { type: 'button', 'aria-label': this.t('jsonld.close') },
    });
    close.addEventListener('click', () => {
      this.remove();
      this.onDismiss?.();
    });

    const live = el('span', {
      className: 'convertili-sr-only',
      attrs: { role: 'status', 'aria-live': 'polite' },
    });

    /** @type {HTMLElement[]} */
    const body = [];
    if (hasValues) {
      const copy = el('button', {
        className: 'convertili-jsonld-copy',
        text: this.t('jsonld.copy'),
        attrs: { type: 'button' },
      });
      copy.addEventListener('click', () => void this.handleCopy(copy, conversions));
      body.push(
        ...(product.name ? [el('p', { className: 'convertili-jsonld-name', text: product.name })] : []),
        el('p', {
          className: 'convertili-jsonld-original',
          text: original ?? `${formatMoney(product.price, this.locale)} TL`,
        }),
        el('p', { className: 'convertili-jsonld-values', text: joinConversions(conversions, ' · ') }),
        ...(note ? [el('p', { className: 'convertili-jsonld-note', text: note })] : []),
        copy,
      );
    } else {
      body.push(el('p', { className: 'convertili-jsonld-note convertili-jsonld-message', text: note }));
    }

    const aside = el(
      'aside',
      {
        className: [
          UI_CLASS,
          'convertili-jsonld-panel',
          isDarkSurface(this.document.body) ? UI_DARK_CLASS : '',
        ].join(' ').trim(),
        attrs: { 'aria-label': title, lang: this.locale, dir: this.rtl ? 'rtl' : 'ltr' },
      },
      [
        el('div', { className: 'convertili-jsonld-header' }, [
          el('span', { className: 'convertili-jsonld-title', text: title }),
          close,
        ]),
        ...body,
        live,
      ],
    );

    applyAccent(aside, accent);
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
