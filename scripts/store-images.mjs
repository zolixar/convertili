#!/usr/bin/env node
/**
 * Render the Chrome Web Store images into store/ from the real extension:
 *
 *   npm run store-images
 *
 * Uses the installed Chrome with a throwaway profile (set CHROME_CHANNEL to
 * use another one). Nothing is fetched: rates are fixed and the shop is made
 * up (see store-pages.mjs), so runs are repeatable.
 */
import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MESSAGES, STORAGE_KEYS } from '../src/shared/constants.js';
import { createTranslator } from '../src/shared/i18n.js';
import { buildConversions } from '../src/shared/rates.js';
import { convertSelection } from '../src/shared/selection.js';
import { buildExtension } from './build.mjs';
import { articlePage, gridPage, popupPage, productPage, promoPage } from './store-pages.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'store');
const SIZE = { width: 1280, height: 800 };
const SHOP = 'https://shop.example.com';
// Rounded from the provider's rates of 23 December 2026, in TRY per unit.
const RATES = { EUR: 55.08, USD: 51.47, TND: 16.56 };
const CURRENCIES = Object.keys(RATES);
const HOUR = 60 * 60 * 1000;

const dataUrl = (type, buffer) => `data:${type};base64,${buffer.toString('base64')}`;

const work = await fs.mkdtemp(path.join(os.tmpdir(), 'convertili-store-'));
const extension = path.join(work, 'extension');
await buildExtension({ outDir: extension });

// Convert the demo shop on every visit, as "Always convert" does after the
// permission prompt, which cannot be answered in an automated browser.
const manifestFile = path.join(extension, 'manifest.json');
const manifest = JSON.parse(await fs.readFile(manifestFile, 'utf8'));
manifest.content_scripts.push({ matches: [`${SHOP}/*`], js: ['generic.js'], css: ['styles.css'] });
await fs.writeFile(manifestFile, JSON.stringify(manifest));

const context = await chromium.launchPersistentContext(path.join(work, 'profile'), {
  channel: process.env.CHROME_CHANNEL ?? 'chrome',
  viewport: SIZE,
  ignoreDefaultArgs: ['--disable-extensions'],
  args: ['--enable-unsafe-extension-debugging', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'],
});

try {
  await context.route('https://open.er-api.com/**', (route) => route.fulfill({ json: {
    result: 'success',
    base_code: 'TRY',
    time_last_update_utc: new Date(Date.now() - 2 * HOUR).toUTCString(),
    rates: Object.fromEntries(CURRENCIES.map((code) => [code, 1 / RATES[code]])),
  } }));
  const html = (body) => (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body });
  await context.route(`${SHOP}/`, html(gridPage()));
  await context.route(`${SHOP}/product`, html(productPage()));
  await context.route('https://blog.example.com/', html(articlePage()));

  const browser = await context.browser().newBrowserCDPSession();
  const { id } = await browser.send('Extensions.loadUnpacked', { path: extension });
  const isWorker = (worker) => worker.url().includes(id);
  const worker = context.serviceWorkers().find(isWorker)
    ?? await context.waitForEvent('serviceworker', { predicate: isWorker });
  await worker.evaluate(async (key) => {
    while (!(await chrome.storage.local.get(key))[key]) await new Promise((resolve) => setTimeout(resolve, 50));
  }, STORAGE_KEYS.rates);

  await fs.mkdir(OUT, { recursive: true });
  const written = [];
  const shoot = async (page, name, options = {}) => {
    await page.screenshot({ path: path.join(OUT, name), ...options });
    written.push(`store/${name}`);
  };

  const shop = await context.newPage();
  await shop.goto(`${SHOP}/`);
  await shop.locator('.convertili-conversion').nth(7).waitFor();
  await shop.waitForTimeout(400); // the chips fade in
  await shoot(shop, '1-shop-grid.png');

  // A popup opened in a tab would describe that tab, so point it at the shop.
  const popup = await context.newPage();
  await popup.addInitScript(({ url, type }) => {
    const query = chrome.tabs.query.bind(chrome.tabs);
    chrome.tabs.query = async () => {
      for (const tab of await query({})) {
        const status = await chrome.tabs.sendMessage(tab.id, { type }).catch(() => null);
        if (status) return [{ ...tab, url }];
      }
      return [];
    };
  }, { url: `${SHOP}/`, type: MESSAGES.siteStatus });
  await popup.setViewportSize({ width: 360, height: 780 });
  await popup.goto(`chrome-extension://${id}/popup.html`);
  await popup.locator('#amountInput').fill('1.299,90');
  await popup.locator('#siteStatus[data-tone="success"]').waitFor();
  await popup.evaluate(() => document.fonts.ready);
  const popupImage = await popup.locator('.app').screenshot();
  await popup.close();
  const composite = await context.newPage();
  await composite.setContent(popupPage(dataUrl('image/png', await shop.screenshot()), dataUrl('image/png', popupImage)));
  await shoot(composite, '2-popup.png');

  await shop.goto(`${SHOP}/product`);
  await shop.locator('.convertili-conversion').nth(4).waitFor();
  await shop.waitForTimeout(400);
  await shoot(shop, '3-product-page.png');

  // The context menu itself is drawn by the system; this is what it leads to.
  const { t, locale } = createTranslator('en');
  const blog = await context.newPage();
  await blog.goto('https://blog.example.com/');
  await blog.evaluate(() => getSelection().selectAllChildren(document.getElementById('amount')));
  await blog.addStyleTag({ path: path.join(extension, 'styles.css') });
  await blog.addScriptTag({ path: path.join(extension, 'selection.js') });
  await blog.evaluate((result) => globalThis.__convertiliShowSelection(result), convertSelection(
    await blog.locator('#amount').textContent(),
    { rates: RATES, currencies: CURRENCIES, feePercent: 0, locale, t },
  ));
  await blog.waitForTimeout(400);
  await shoot(blog, '4-right-click.png');

  const welcome = await context.newPage();
  await welcome.goto(`chrome-extension://${id}/welcome.html`);
  await welcome.locator('#freshness[data-tone="success"]').waitFor();
  await welcome.evaluate(() => document.fonts.ready);
  await welcome.waitForTimeout(400);
  await shoot(welcome, '5-welcome.png');

  const promo = await context.newPage();
  await promo.setViewportSize({ width: 440, height: 280 });
  const [euro] = buildConversions(3499, RATES, ['EUR'], locale);
  const logo = await fs.readFile(path.join(ROOT, 'src/icons/logo.svg'));
  await promo.setContent(promoPage(dataUrl('image/svg+xml', logo), `≈ ${euro.formatted} ${euro.code}`));
  await promo.locator('img').evaluate((img) => img.decode());
  await shoot(promo, 'promo-small.png');

  console.log(`Rendered ${written.join(', ')}`);
} finally {
  await context.close();
  await fs.rm(work, { recursive: true, force: true });
}
