import { createTranslator } from '../shared/i18n.js';
import { formatMoney } from '../shared/rates.js';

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
    this.copyText = options.copyText ?? ((text) => this.defaultCopy(text));
    this.element = null;
    this.copyButton = null;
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

    const document = this.document;
    const aside = document.createElement('aside');
    aside.className = 'convertili-jsonld-panel';
    aside.setAttribute('aria-label', this.t('jsonld.heading'));
    aside.lang = this.locale;
    aside.dir = this.rtl ? 'rtl' : 'ltr';

    const header = document.createElement('div');
    header.className = 'convertili-jsonld-header';

    const title = document.createElement('span');
    title.className = 'convertili-jsonld-title';
    title.textContent = this.t('jsonld.heading');

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'convertili-jsonld-close';
    close.setAttribute('aria-label', this.t('jsonld.close'));
    close.textContent = '×';
    close.addEventListener('click', () => {
      this.remove();
      this.onDismiss?.();
    });

    header.append(title, close);
    aside.append(header);

    if (product.name) {
      const name = document.createElement('p');
      name.className = 'convertili-jsonld-name';
      name.textContent = product.name;
      aside.append(name);
    }

    const original = document.createElement('p');
    original.className = 'convertili-jsonld-original';
    original.textContent = `${formatMoney(product.price, this.locale)} TL`;
    aside.append(original);

    const values = document.createElement('p');
    values.className = 'convertili-jsonld-values';
    values.textContent = conversions
      .map((item) => `${item.formatted} ${item.code}`)
      .join(' · ');
    aside.append(values);

    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'convertili-jsonld-copy';
    copy.textContent = this.t('jsonld.copy');
    copy.addEventListener('click', () => void this.handleCopy(copy, conversions));
    aside.append(copy);

    const live = document.createElement('span');
    live.className = 'convertili-sr-only';
    live.setAttribute('role', 'status');
    live.setAttribute('aria-live', 'polite');
    aside.append(live);

    document.body.append(aside);
    this.element = aside;
    this.copyButton = copy;
    this.live = live;
    return aside;
  }

  /**
   * @param {HTMLButtonElement} button
   * @param {{ code: string, formatted: string }[]} conversions
   */
  async handleCopy(button, conversions) {
    const text = conversions
      .map((item) => `${item.formatted} ${item.code}`)
      .join(' | ');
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
    }, 1200);
  }

  /**
   * @param {string} text
   */
  async defaultCopy(text) {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fall through to the legacy path.
    }

    try {
      const textarea = this.document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.cssText = 'position:fixed;left:-9999px;top:0';
      this.document.body.appendChild(textarea);
      textarea.select();
      const ok = this.document.execCommand('copy');
      textarea.remove();
      return ok;
    } catch {
      return false;
    }
  }

  remove() {
    if (this.copyTimer) {
      clearTimeout(this.copyTimer);
      this.copyTimer = null;
    }
    this.element?.remove();
    this.element = null;
    this.copyButton = null;
    this.live = null;
  }
}
