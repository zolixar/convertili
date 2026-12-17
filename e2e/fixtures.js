import { test as base, chromium, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DIST = path.join(ROOT, 'dist');

// TRY per unit after normalisation: 1 / 0.03125 = 32, 1 / 0.0625 = 16,
// 1 / 0.125 = 8. Binary-exact, so expected amounts have no rounding surprises.
export const RATES = Object.freeze({ EUR: 32, USD: 16, TND: 8 });
const PROVIDER_PAYLOAD = {
  result: 'success',
  base_code: 'TRY',
  time_last_update_utc: 'Wed, 16 Dec 2026 00:02:31 +0000',
  rates: { TRY: 1, EUR: 1 / RATES.EUR, USD: 1 / RATES.USD, TND: 1 / RATES.TND },
};

/**
 * Wrap a test fixture (test/fixtures/<name>.html) in a page, with optional
 * CSS that mimics the shop's layout rules.
 *
 * @param {string} name
 * @param {{ css?: string, bodyStyle?: string }} [options]
 */
export function shopPage(name, { css = '', bodyStyle = '' } = {}) {
  const html = readFileSync(path.join(ROOT, 'test/fixtures', `${name}.html`), 'utf8');
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><style>${css}</style></head>` +
    `<body style="${bodyStyle}">${html}</body></html>`;
}

/**
 * Playwright fixtures for an extension test:
 * - `context`: Chromium with dist/ loaded, offline except for routed URLs.
 * - `serviceWorker`, `extensionId`: the extension's background worker.
 * - `serveShop(url, html)`: answer a shop URL with fixture HTML.
 */
export const test = base.extend({
  // eslint-disable-next-line no-empty-pattern
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      args: [
        `--disable-extensions-except=${DIST}`,
        `--load-extension=${DIST}`,
        // No real network: anything not routed below fails fast.
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost',
      ],
    });
    await context.route('https://open.er-api.com/**', (route) => route.fulfill({ json: PROVIDER_PAYLOAD }));
    await use(context);
    await context.close();
  },

  serviceWorker: async ({ context }, use) => {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    // Seed a fresh cache so pages never wait for a rate request.
    await worker.evaluate(async ({ rates, publishedAt }) => {
      await chrome.storage.local.set({
        convertili_rates: rates,
        convertili_rates_updated_at: Date.now(),
        convertili_rates_provider_updated_at: publishedAt,
        convertili_rates_source: 'open.er-api.com',
      });
    }, { rates: RATES, publishedAt: Date.parse(PROVIDER_PAYLOAD.time_last_update_utc) });
    await use(worker);
  },

  extensionId: async ({ serviceWorker }, use) => {
    await use(new URL(serviceWorker.url()).host);
  },

  serveShop: async ({ context, serviceWorker }, use) => {
    void serviceWorker; // make sure rates are seeded first
    await use(async (url, html) => {
      await context.route(url, (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }));
    });
  },
});

export { expect };
