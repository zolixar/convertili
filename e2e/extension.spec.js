import path from 'node:path';
import { DIST, expect, shopPage, test } from './fixtures.js';

// Rates are EUR 32, USD 16, TND 8 TRY per unit (see fixtures.js).

// Layout rules taken from the live shops (December 2026) that conversions
// must not break.
const TRENDYOL_CSS = `
  .search-result-content { display: grid; grid-template-columns: repeat(3, 220px); gap: 16px; }
  .product-card { display: flex; flex-direction: column; overflow: hidden; border: 1px solid #ddd; }
  .image-wrapper { height: 120px; }
  .discounted-price, .single-price { display: flex; align-items: baseline; gap: 6px; }
`;
const HEPSIBURADA_LIST_CSS = `
  ul { display: grid; grid-template-columns: repeat(2, 240px); gap: 16px; list-style: none; }
  .productCard-module_productCardRoot__Yf7qs { display: flex; flex-direction: column; }
  .price-module_priceAreaRoot__MG440 { display: flex; align-items: flex-end; }
  /* The trap: a fixed-height, clipped price box. */
  .price-module_priceInfo__UTCQv { display: flex; flex-direction: column; justify-content: flex-end;
    height: 40px; overflow: hidden; }
  .price-module_priceInfo__UTCQv > * { min-height: 0; overflow: hidden; }
`;
const HEPSIBURADA_DETAIL_CSS = `
  /* The trap: a stretching flex column around the price. */
  .PO95DoKzLwH3oI6s8acH { display: flex; flex-direction: column; width: 600px; }
  [data-test-id="default-price"] { display: flex; align-items: center; gap: 8px; }
`;

test('the welcome page opens on install with a working example', async ({ context, serviceWorker }) => {
  void serviceWorker;
  const welcome = context.pages().find((page) => page.url().endsWith('/welcome.html'))
    ?? (await context.waitForEvent('page', (page) => page.url().endsWith('/welcome.html')));
  await expect(welcome.locator('h1')).toHaveText('Turkish Lira prices, in your currency.');
  await expect(welcome.locator('#exampleChip .convertili-conversion')).toBeVisible();
  // The launcher converts with the extension's cached rates (EUR 32).
  await expect(welcome.locator('#launcherList [role="option"]').first()).toContainText('40.62 EUR');
  await welcome.locator('#launcherInput').fill('3.200 tnd');
  await expect(welcome.locator('#launcherList [role="option"]')).toHaveText([/400\.00 TND/]);
  await expect(welcome.locator('#shopGrid [data-shop]')).toHaveCount(6);
  // The bundled font loads from the extension, not the network.
  expect(await welcome.evaluate(async () => {
    const faces = await document.fonts.load('600 16px Inter', 'a₺');
    return faces.map((face) => face.status);
  })).toEqual(['loaded', 'loaded']);
});

test('Trendyol cards convert the price paid and keep each row aligned', async ({ context, serveShop }) => {
  await serveShop('https://www.trendyol.com/sr**', shopPage('trendyol-search', { css: TRENDYOL_CSS }));
  const page = await context.newPage();
  await page.goto('https://www.trendyol.com/sr?q=airfryer');

  await expect(page.locator('convertili-slot')).toHaveText([
    '(≈ 124.97 EUR +2)', '(≈ 78.09 EUR +2)', '(≈ 55.12 EUR +2)',
  ]);
  // Copy buttons live outside the product links, aligned with the slots.
  const buttons = page.locator('.convertili-layer .convertili-conversion');
  await expect(buttons.first()).toBeVisible();
  expect(await page.locator('a .convertili-conversion').count()).toBe(0);

  // Same-row cards stay equal height, and the sale price stays beside the
  // crossed-out price.
  const heights = await page.locator('a[data-testid="product-card"]')
    .evaluateAll((cards) => cards.map((card) => Math.round(card.getBoundingClientRect().height)));
  expect(new Set(heights).size).toBe(1);
  const [sale, struck] = await Promise.all(
    ['[data-testid="sale-price"]', '[data-testid="strikethrough-price"]']
      .map((selector) => page.locator(selector).first().boundingBox()),
  );
  expect(Math.abs(sale.y + sale.height - (struck.y + struck.height))).toBeLessThan(4);
});

test('clicking a conversion copies every currency', async ({ context, serveShop }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'https://www.trendyol.com' });
  await serveShop('https://www.trendyol.com/sr**', shopPage('trendyol-search', { css: TRENDYOL_CSS }));
  const page = await context.newPage();
  await page.goto('https://www.trendyol.com/sr?q=airfryer');

  const button = page.locator('.convertili-layer .convertili-conversion').first();
  await expect(button).toBeVisible();
  await button.click();
  await expect(button).toHaveText('✓ Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText()))
    .toBe('124.97 EUR | 249.94 USD | 499.88 TND');
});

test('Hepsiburada listings never squeeze the final price out of its fixed box', async ({ context, serveShop }) => {
  await serveShop('https://www.hepsiburada.com/ara**', shopPage('hepsiburada-search', { css: HEPSIBURADA_LIST_CSS }));
  const page = await context.newPage();
  await page.goto('https://www.hepsiburada.com/ara?q=airfryer');

  // Wait for every price to be handled, wherever the conversion went.
  await expect(page.locator('.convertili-conversion')).toHaveCount(3);
  // Both the crossed-out and the final price keep their full height inside
  // the clipped box.
  for (const price of await page.locator('li [data-test-id^="final-price-"], li [class*="price-module_originalPriceArea"]').all()) {
    const priceBox = await price.boundingBox();
    const clipBox = await price.locator('xpath=..').boundingBox();
    expect(priceBox.height).toBeGreaterThan(10);
    expect(priceBox.y + priceBox.height).toBeLessThanOrEqual(clipBox.y + clipBox.height + 1);
  }
  // Grid cards get a plain button just above the add-to-cart price box.
  await expect(page.locator('li .convertili-conversion')).toHaveText(['(≈ 226.00 EUR +2)', '(≈ 268.72 EUR +2)']);
  await expect(page.locator('li .convertili-conversion + [data-test-id^="add-to-cart-button"]')).toHaveCount(2);
});

test('Hepsiburada product page: the conversion hugs its text in a stretching column', async ({ context, serveShop }) => {
  await serveShop('https://www.hepsiburada.com/**-p-**', shopPage('hepsiburada-detail', { css: HEPSIBURADA_DETAIL_CSS }));
  const page = await context.newPage();
  await page.goto('https://www.hepsiburada.com/airfryer-p-HBCV00003MR845');

  const chip = page.locator('.convertili-conversion');
  await expect(chip).toHaveText('(≈ 109.34 EUR · 218.69 USD · 437.38 TND)');
  const [chipBox, columnBox] = await Promise.all([
    chip.boundingBox(), page.locator('.PO95DoKzLwH3oI6s8acH').boundingBox(),
  ]);
  expect(chipBox.width).toBeLessThan(columnBox.width);
  await expect(chip).not.toHaveClass(/convertili-ui--dark/);
  await expect(chip).toHaveCSS('color', 'rgb(29, 29, 31)');
  await expect(chip).toHaveCSS('background-color', 'rgb(238, 238, 240)');
});

test('conversions on a dark page use the dark theme', async ({ context, serveShop }) => {
  await serveShop('https://www.hepsiburada.com/**-p-**', shopPage('hepsiburada-detail', {
    css: HEPSIBURADA_DETAIL_CSS, bodyStyle: 'background: #111; color: #eee',
  }));
  const page = await context.newPage();
  await page.goto('https://www.hepsiburada.com/airfryer-p-HBCV00003MR845');

  const chip = page.locator('.convertili-conversion');
  await expect(chip).toHaveClass(/convertili-ui--dark/);
  await expect(chip).toHaveCSS('color', 'rgb(245, 245, 247)');
  await expect(chip).toHaveCSS('background-color', 'rgb(42, 42, 45)');
});

test('the popup shows the cached rates and its switch updates open tabs live', async ({ context, extensionId, serveShop }) => {
  await serveShop('https://www.trendyol.com/sr**', shopPage('trendyol-search', { css: TRENDYOL_CSS }));
  const shop = await context.newPage();
  await shop.goto('https://www.trendyol.com/sr?q=airfryer');
  await expect(shop.locator('convertili-slot')).toHaveCount(3);

  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(popup.locator('#exchangeRates')).toContainText('= 32.00 TRY');
  await expect(popup.locator('#exchangeRates')).toContainText('= 2.00 TND');
  await expect(popup.locator('#lastUpdated')).toContainText('Updated');

  await popup.locator('#enableToggle').uncheck({ force: true });
  await expect(shop.locator('convertili-slot')).toHaveCount(0);
  await expect(shop.locator('.convertili-conversion')).toHaveCount(0);

  await popup.locator('#enableToggle').check({ force: true });
  await expect(shop.locator('convertili-slot')).toHaveCount(3);
});

test('an accent picked in the popup recolours open tabs without moving a chip', async ({ context, extensionId, serveShop }) => {
  await serveShop('https://www.hepsiburada.com/**-p-**', shopPage('hepsiburada-detail', { css: HEPSIBURADA_DETAIL_CSS }));
  const shop = await context.newPage();
  await shop.goto('https://www.hepsiburada.com/airfryer-p-HBCV00003MR845');
  const chip = shop.locator('.convertili-conversion');
  await expect(chip).toHaveCSS('color', 'rgb(29, 29, 31)');
  const before = await chip.boundingBox();

  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.locator('.swatch:has([value="blue"])').click();
  await expect(popup.locator('#accentName')).toHaveText('Blue');
  await expect(popup.locator('#enableToggle')).toHaveCSS('background-color', 'rgb(28, 92, 192)');

  await expect(chip).toHaveCSS('color', 'rgb(28, 92, 192)');
  await expect(chip).toHaveCSS('background-color', 'rgb(232, 239, 249)');
  expect(await chip.boundingBox()).toEqual(before);

  // It is a setting like the others: still there the next time.
  await popup.reload();
  await expect(popup.locator('[name="accent"][value="blue"]')).toBeChecked();
  await popup.locator('.swatch:has([value="graphite"])').click();
  await expect(chip).toHaveCSS('color', 'rgb(29, 29, 31)');
});

test('the popup and welcome page follow the light or dark system setting', async ({ context, extensionId }) => {
  const page = await context.newPage();
  for (const [name, light, dark] of [
    ['popup', 'rgb(255, 255, 255)', 'rgb(26, 26, 28)'],
    ['welcome', 'rgb(233, 233, 236)', 'rgb(11, 11, 12)'],
  ]) {
    await page.goto(`chrome-extension://${extensionId}/${name}.html`);
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('body')).toHaveCSS('background-color', light);
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.locator('body')).toHaveCSS('background-color', dark);
    // Nothing sticks out sideways, on a wide or a narrow window.
    for (const width of name === 'popup' ? [360] : [1280, 390]) {
      await page.setViewportSize({ width, height: 700 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
  }
});

test('a starting copy of the script replaces the one already in the page', async ({ context, serveShop }) => {
  await serveShop('https://www.trendyol.com/sr**', shopPage('trendyol-search', { css: TRENDYOL_CSS }));
  const page = await context.newPage();
  await page.goto('https://www.trendyol.com/sr?q=airfryer');
  await expect(page.locator('convertili-slot')).toHaveCount(3);

  // After an extension update the old copy keeps running in its own
  // JavaScript world; the new one stops it with a DOM event. Fire it from the
  // page's world to prove it crosses that boundary.
  await page.evaluate(() => document.dispatchEvent(new CustomEvent('convertili:takeover')));
  await expect(page.locator('.convertili-ui')).toHaveCount(0);

  // It stays stopped when prices change (rescans are debounced by 300 ms).
  await page.locator('[data-testid="sale-price"]').first().evaluate((price) => { price.textContent = '999 TL'; });
  await page.waitForTimeout(600);
  await expect(page.locator('.convertili-ui')).toHaveCount(0);
});

test('a right-click conversion appears in a panel on the page', async ({ context, serveShop }) => {
  await serveShop('https://www.trendyol.com/sr**', shopPage('trendyol-search', { css: TRENDYOL_CSS }));
  const page = await context.newPage();
  await page.goto('https://www.trendyol.com/sr?q=airfryer');
  await expect(page.locator('convertili-slot')).toHaveCount(3);

  // In real use the context-menu click grants activeTab and the worker injects
  // selection.js (unit-tested in test/selection.test.js). Tests cannot click
  // a context menu, so load the same built bundle and hand it a result.
  await page.addScriptTag({ path: path.join(DIST, 'selection.js') });
  await page.evaluate((payload) => globalThis.__convertiliShowSelection(payload), {
    heading: 'Selected amount', price: 800, original: '800.00 TL', note: '',
    conversions: [{ code: 'EUR', value: 25, formatted: '25.00' }, { code: 'TND', value: 100, formatted: '100.00' }],
  });

  const panel = page.locator('.convertili-jsonld-panel');
  await expect(panel).toHaveAttribute('aria-label', 'Selected amount');
  await expect(panel.locator('.convertili-jsonld-values')).toHaveText('25.00 EUR · 100.00 TND');
  await panel.locator('.convertili-jsonld-close').click();
  await expect(panel).toHaveCount(0);
});

test('rates come from the fallback provider when the primary is down', async ({ context, extensionId, serviceWorker }) => {
  // Routes registered later win over the fixture's healthy primary.
  await context.route('https://open.er-api.com/**', (route) => route.fulfill({ status: 503, body: 'down' }));
  await context.route('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/try.json',
    (route) => route.fulfill({ json: { date: '2026-12-16', try: { eur: 0.025, usd: 0.05, tnd: 0.1, btc: 0.000001 } } }));

  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  const response = await popup.evaluate(() => chrome.runtime.sendMessage({ type: 'rates:refresh' }));
  expect(response.ok).toBe(true);
  expect(response.source).toBe('currency-api (jsDelivr)');

  const stored = await serviceWorker.evaluate(() => chrome.storage.local.get(null));
  expect(stored.convertili_rates).toEqual({ EUR: 40, USD: 20, TND: 10 });
  await expect(popup.locator('#exchangeRates')).toContainText('= 40.00 TRY');
});
