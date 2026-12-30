/**
 * Injected by the service worker after "Convert … with Convertili" in the
 * context menu, using the one-off activeTab grant of that click. Shows the
 * result in the same floating panel as the JSON-LD fallback.
 */

import { createTranslator, detectLocale } from '../shared/i18n.js';
import { JsonLdPanel } from './jsonld-panel.js';

if (!globalThis.__convertiliShowSelection) {
  const panel = new JsonLdPanel({ document, translator: createTranslator(detectLocale()) });
  /** @param {ReturnType<typeof import('../shared/selection.js').convertSelection> & { accent?: string }} result */
  globalThis.__convertiliShowSelection = (result) => {
    panel.render({
      heading: result.heading,
      product: result.price === null ? null : { price: result.price },
      original: result.original,
      conversions: result.conversions,
      note: result.note,
      accent: result.accent,
    });
  };
}
