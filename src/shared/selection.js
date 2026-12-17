/**
 * Right-click conversion: turn a text selection such as "1.234,56 TL" into
 * conversions. Pure, so the service worker and tests share it.
 */

import { parseAmountInput } from './price-parser.js';
import { buildConversions, formatFee, formatMoney } from './rates.js';

// Longer selections are paragraphs, not prices.
const MAX_SELECTION_LENGTH = 80;

/**
 * @param {string|undefined} text
 * @param {{
 *   rates: Record<string, number>,
 *   currencies: string[],
 *   feePercent: number,
 *   locale: string,
 *   t: (key: string, variables?: Record<string, string|number>) => string,
 * }} options
 * @returns {{
 *   heading: string,
 *   price: number|null,
 *   original: string,
 *   conversions: { code: string, value: number, formatted: string }[],
 *   note: string,
 * }}
 */
export function convertSelection(text, { rates, currencies, feePercent, locale, t }) {
  const heading = t('selection.heading');
  const value = String(text ?? '').trim();
  const price = value.length <= MAX_SELECTION_LENGTH ? parseAmountInput(value) : null;
  if (price === null) {
    return { heading, price: null, original: '', conversions: [], note: t('selection.invalid') };
  }
  const conversions = buildConversions(price, rates, currencies, locale, feePercent);
  const notes = [];
  if (conversions.length === 0) notes.push(t('quick.unavailable'));
  else if (feePercent > 0) notes.push(t('conversion.fee', { fee: formatFee(feePercent, locale) }));
  return { heading, price, original: `${formatMoney(price, locale)} TL`, conversions, note: notes.join(' ') };
}
