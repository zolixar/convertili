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
const AKAKCE_CSS = `
  * { margin: 0; padding: 0; }
  body { font: 14px/20px Arial, sans-serif; }
  ul { list-style: none; }
  em, i { font-style: normal; }
  .pt_v8 { display: block; font-weight: 700; line-height: 21px; }
  .pt_v8 i { font-size: 14px; }
`;
const AKAKCE_SEARCH_CSS = `${AKAKCE_CSS}
  #APL { width: calc(100vw - 246px); }
  /* The trap: a fixed-height row whose offers hang from the bottom edge. */
  li { position: relative; height: 234px; margin-bottom: 10px; }
  .pw_v8 { display: block; position: relative; min-height: 110px; padding: 20px 225px 104px 252px; line-height: normal; }
  figure { float: left; width: 212px; height: 175px; margin-left: -232px; }
  h3 { max-height: 35px; margin-bottom: 5px; overflow: hidden; font-size: 14px; font-weight: 400; line-height: 125.69%; }
  .sc_v9 { display: block; width: 55px; height: 11px; }
  .bro_inline_v9 { display: flex; align-items: center; margin: 25px 0 30px; font-size: 12px; }
  .ys_v9 { display: flex; align-items: center; height: 20px; }
  .bt_v8 { position: absolute; right: 25px; bottom: 20px; width: 150px; height: 34px; }
  .db_v9 { display: none; }
  /* The second trap: a copy of the lowest price for narrow windows. */
  .w_v8 > .pb_v8 .pt_v9 { display: none; }
  .p_w_v9 { position: absolute; right: 201px; bottom: 0; left: 250px; padding-left: 5px; }
  .p_w_v9 a { display: inline-block; position: relative; box-sizing: border-box; width: 45%; padding-bottom: 20px; }
  .p_w_v9 a:first-child { width: 55%; }
  .cam_w { display: inline-block; margin-bottom: 3px; padding: 2px 5px; vertical-align: top; font-size: 12px; }
  .pb_v8 > b { display: block; height: 12px; margin: 1px 0; font-size: 10.2px; line-height: 14px; }
  .p_w_v9 .pt_v8 { margin-bottom: 3px; font-size: 20px; }
  .p_w_v9 em { display: block; margin: -1px 0 10px; font-size: 12px; line-height: 17px; }
  .l { display: block; width: 85%; height: 36px; margin: 7px 0 0 -5px; }
  .l i { display: inline-block; position: relative; width: 100%; height: 36px; overflow: hidden; }
  @media (max-width: 767px) {
    #APL { width: calc(100vw - 20px); }
    li { height: auto; }
    .pw_v8 { padding: 16px 15px 16px 158px; }
    figure { width: 130px; height: 130px; margin-left: -143px; }
    .pt_v9 span { float: right; font-size: 10.2px; }
    .p_w_v9 { display: none; }
    .w_v8 > .pb_v8 .pt_v9 { display: block; height: 23px; font-size: 20px; line-height: 23px; }
  }
`;
const AKAKCE_HOME_CSS = `${AKAKCE_CSS}
  /* The trap: fixed-height cards in a carousel that clips what sticks out. */
  ul { overflow: hidden; height: 310px; margin-bottom: 20px; white-space: nowrap; }
  li { display: inline-block; position: relative; box-sizing: border-box; width: 210px; height: 310px;
    padding: 20px 15px 15px; vertical-align: middle; white-space: normal; }
  img { display: block; width: 180px; height: 165px; margin-bottom: 10px; }
  li b { display: block; height: 35px; margin-bottom: 8px; overflow: hidden; font-size: 14px; font-weight: 400; line-height: 125.69%; }
  .hpl_badge { position: absolute; top: 8px; left: 0; }
  .ps_v9 { display: block; height: 14px; margin-bottom: 2px; font-size: 11px; line-height: 12px; }
  .pt_v8 { font-size: 18px; }
  .pt_v8 span { float: right; font-size: 10px; }
  .pt_v8 + b { height: 14px; margin: 4px 0 0; font-size: 12px; }
  .bn_hpl li b { margin-bottom: 10px; }
  .bn_hpl .vdn_v9 { display: block; height: 14px; margin-bottom: 7px; font-size: 12px; }
  .bn_hpl .pt_v8 + b { margin: 4px 0 0; }
  .alert_v9, .fav_v9 { position: absolute; top: 5px; right: 5px; width: 40px; overflow: hidden; }
`;
const AKAKCE_LIST_CSS = `${AKAKCE_CSS}
  /* The trap: a fixed-height card whose unit price ends right at the edge. */
  li { display: inline-block; position: relative; box-sizing: border-box; width: 233px; height: 347px; margin-right: 10px;
    padding: 20px; vertical-align: top; }
  figure { width: 193px; height: 193px; margin-bottom: 15px; }
  h3 { height: 36px; margin-bottom: 7px; overflow: hidden; font-size: 14px; font-weight: 400; line-height: 125.69%; }
  .hpl_badge { position: absolute; top: 8px; left: 0; }
  .ps_v9 { display: block; height: 14px; margin-bottom: 2px; font-size: 11px; line-height: 14px; }
  .pt_v8 { height: 23px; font-size: 18px; }
  .pt_v8 span { float: right; font-size: 10px; }
  .up_v8 { display: block; height: 26px; margin: 4px 0 0 5px; font-size: 14px; font-weight: 400; line-height: 26px; }
`;

/**
 * Where each line of visible page text sits, by card or row. Conversions are
 * listed apart, so the page's own text can be compared with and without them.
 *
 * @param {import('@playwright/test').Page} page
 */
function textLayout(page) {
  return page.evaluate(() => Array.from(document.querySelectorAll('li'), (item) => {
    const origin = item.getBoundingClientRect();
    const box = (rect) => ({
      x: Math.round(rect.left - origin.left), y: Math.round(rect.top - origin.top),
      right: Math.round(rect.right - origin.left), bottom: Math.round(rect.bottom - origin.top),
    });
    const lines = [];
    const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.data.trim() || node.parentElement.closest('.convertili-ui')) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      // Titles clip a third line.
      const clip = node.parentElement.closest('h3, b')?.getBoundingClientRect();
      for (const rect of range.getClientRects()) {
        if (rect.width > 1 && !(clip && rect.top >= clip.bottom - 1)) lines.push({ text: node.data.trim(), ...box(rect) });
      }
    }
    const chips = Array.from(item.querySelectorAll('convertili-slot, .convertili-conversion'),
      (chip) => ({ text: chip.textContent, ...box(chip.getBoundingClientRect()) }))
      .filter((chip) => chip.right > chip.x);
    return { height: Math.round(origin.height), lines, chips };
  }));
}

/** Pairs of texts in one card or row that cover each other. */
function overlaps({ lines, chips }) {
  const all = [...lines, ...chips];
  return all.flatMap((a, index) => all.slice(index + 1)
    .filter((b) => Math.min(a.right, b.right) - Math.max(a.x, b.x) > 1 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y) > 3)
    .map((b) => `${a.text} / ${b.text}`));
}

/** Stop the extension on the page and measure what the shop drew itself. */
async function layoutWithoutConversions(page) {
  await page.evaluate(() => document.dispatchEvent(new CustomEvent('convertili:takeover')));
  await expect(page.locator('.convertili-ui')).toHaveCount(0);
  return textLayout(page);
}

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
  await expect(chip).toHaveCSS('color', 'rgb(31, 32, 37)');
  await expect(chip).toHaveCSS('background-color', 'rgb(235, 240, 248)');
});

test('Akakce search rows: offers never run into the brand line, rating or title', async ({ context, serveShop }) => {
  await serveShop('https://www.akakce.com/arama/**', shopPage('akakce-search', { css: AKAKCE_SEARCH_CSS }));
  const page = await context.newPage();
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.goto('https://www.akakce.com/arama/?q=airfryer');

  const chips = page.locator('.convertili-layer .convertili-conversion');
  const shown = chips.filter({ visible: true });
  await expect(shown).toHaveText(['(≈ 624.97 EUR +2)', '(≈ 640.59 EUR +2)', '(≈ 237.47 EUR +2)', '(≈ 238.09 EUR +2)']);
  // The copy of the lowest price is hidden here, and so is its slot.
  await expect(page.locator('.w_v8 convertili-slot').filter({ visible: true })).toHaveCount(0);
  // Only the second row, with its two-line title, is out of room.
  await expect(page.locator('li:nth-child(1) .convertili-slot--tucked')).toHaveCount(0);
  await expect(page.locator('li:nth-child(2) .convertili-slot--tucked')).toHaveCount(2);
  const [brandRow, fullRow] = await textLayout(page);

  // With a one-line title there is room again; the chips return to the price.
  await page.setViewportSize({ width: 1360, height: 900 });
  await expect(page.locator('.convertili-slot--tucked')).toHaveCount(0);
  await expect(shown).toHaveCount(4);
  const wide = await textLayout(page);

  // Narrow windows show the copy instead of the offers.
  await page.setViewportSize({ width: 600, height: 900 });
  await expect(shown).toHaveText(['(≈ 624.97 EUR +2)', '(≈ 237.47 EUR +2)']);
  const narrow = await textLayout(page);

  for (const row of [brandRow, fullRow, ...wide, ...narrow]) expect(overlaps(row)).toEqual([]);
  for (const row of [brandRow, fullRow, ...wide]) {
    expect(row.height).toBe(234);
    // The offers' prices stay level, and chips stay inside the row.
    const prices = row.lines.filter((line) => /^[\d.]+$/.test(line.text));
    expect(new Set(prices.map((line) => line.bottom)).size).toBe(1);
    for (const chip of row.chips) expect(chip.bottom).toBeLessThanOrEqual(row.height);
  }

  await page.setViewportSize({ width: 1000, height: 900 });
  const [brandRowBefore, fullRowBefore] = await layoutWithoutConversions(page);
  const lineOf = (row, text) => row.lines.find((line) => line.text === text);
  expect(lineOf(brandRow, 'Yetkili Satıcılı')).toEqual(lineOf(brandRowBefore, 'Yetkili Satıcılı'));
  expect(fullRow.lines).toEqual(fullRowBefore.lines);
});

test('Akakce search rows that are not links hide the conversion of the hidden price copy', async ({ context, serveShop }) => {
  // Seen live on 31 December 2026: the price copy had no link around it.
  const html = shopPage('akakce-search', { css: AKAKCE_SEARCH_CSS })
    .replace(/<a ([^>]*class="pw_v8")>(.*?)<\/a>(?=<div class="p_w_v9")/g, '<div $1>$2</div>');
  expect(html).toContain('<div href="#"');
  await serveShop('https://www.akakce.com/arama/**', html);
  const page = await context.newPage();
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.goto('https://www.akakce.com/arama/?q=airfryer');

  const shown = page.locator('.convertili-conversion').filter({ visible: true });
  const offers = ['(≈ 624.97 EUR +2)', '(≈ 640.59 EUR +2)', '(≈ 237.47 EUR +2)', '(≈ 238.09 EUR +2)'];
  await expect(page.locator('.p_w_v9 convertili-slot')).toHaveCount(4);
  await expect(shown).toHaveText(offers);
  await expect(page.locator('.convertili-slot--tucked')).toHaveCount(0);

  // Narrow windows show the copy instead of the offers, and the other way round.
  await page.setViewportSize({ width: 600, height: 900 });
  await expect(shown).toHaveText(['(≈ 624.97 EUR +2)', '(≈ 237.47 EUR +2)']);
  await page.setViewportSize({ width: 1360, height: 900 });
  await expect(shown).toHaveText(offers);
});

test('Akakce home cards keep every line of text in place', async ({ context, serveShop }) => {
  await serveShop('https://www.akakce.com/', shopPage('akakce-home', { css: AKAKCE_HOME_CSS }));
  const page = await context.newPage();
  await page.setViewportSize({ width: 1700, height: 900 });
  await page.goto('https://www.akakce.com/');

  // Three cards have a line under the price; one of them is not a link.
  await expect(page.locator('.convertili-floating')).toHaveCount(3);
  await expect(page.locator('.convertili-conversion').filter({ visible: true })).toHaveCount(8);
  const cards = await textLayout(page);
  for (const card of cards) {
    expect(overlaps(card)).toEqual([]);
    expect(card.chips).toHaveLength(1);
    expect(card.chips[0].bottom).toBeLessThanOrEqual(card.height);
  }

  const before = await layoutWithoutConversions(page);
  expect(cards.map(({ height, lines }) => ({ height, lines }))).toEqual(before.map(({ height, lines }) => ({ height, lines })));
});

test('Akakce lists keep the unit price inside the card', async ({ context, serveShop }) => {
  await serveShop('https://www.akakce.com/sepette-indirimle-en-ucuz/', shopPage('akakce-list', { css: AKAKCE_LIST_CSS }));
  const page = await context.newPage();
  await page.goto('https://www.akakce.com/sepette-indirimle-en-ucuz/');
  await expect(page.locator('.convertili-layer .convertili-conversion').filter({ visible: true })).toHaveCount(2);

  const cards = await textLayout(page);
  for (const card of cards) expect(overlaps(card)).toEqual([]);
  const plain = await layoutWithoutConversions(page);
  expect(cards.map((card) => card.lines)).toEqual(plain.map((card) => card.lines));
});

test('conversions on a dark page use the dark theme', async ({ context, serveShop }) => {
  await serveShop('https://www.hepsiburada.com/**-p-**', shopPage('hepsiburada-detail', {
    css: HEPSIBURADA_DETAIL_CSS, bodyStyle: 'background: #111; color: #eee',
  }));
  const page = await context.newPage();
  await page.goto('https://www.hepsiburada.com/airfryer-p-HBCV00003MR845');

  const chip = page.locator('.convertili-conversion');
  await expect(chip).toHaveClass(/convertili-ui--dark/);
  await expect(chip).toHaveCSS('color', 'rgb(235, 240, 248)');
  await expect(chip).toHaveCSS('background-color', 'rgb(35, 38, 48)');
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
  await expect(chip).toHaveCSS('color', 'rgb(31, 32, 37)');
  const before = await chip.boundingBox();

  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.locator('.swatch:has([value="blue"])').click();
  await expect(popup.locator('#accentName')).toHaveText('Blue');
  await expect(popup.locator('#enableToggle')).toHaveCSS('background-color', 'rgb(50, 79, 217)');

  await expect(chip).toHaveCSS('color', 'rgb(50, 79, 217)');
  await expect(chip).toHaveCSS('background-color', 'rgb(237, 239, 252)');
  expect(await chip.boundingBox()).toEqual(before);

  // It is a setting like the others: still there the next time.
  await popup.reload();
  await expect(popup.locator('[name="accent"][value="blue"]')).toBeChecked();
  await popup.locator('.swatch:has([value="graphite"])').click();
  await expect(chip).toHaveCSS('color', 'rgb(31, 32, 37)');
});

test('the popup and welcome page follow the light or dark system setting', async ({ context, extensionId }) => {
  const page = await context.newPage();
  for (const [name, light, dark] of [
    ['popup', 'rgb(244, 246, 250)', 'rgb(18, 19, 24)'],
    ['welcome', 'rgb(255, 255, 255)', 'rgb(18, 19, 24)'],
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
