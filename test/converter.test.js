import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { PriceConverter } from '../src/content/converter.js';
import { detectSite } from '../src/shared/sites.js';

const SETTINGS = {
  enabled: true,
  currencies: ['EUR', 'USD', 'TND'],
  displayMode: 'compact',
};

const RATES = { EUR: 40, USD: 50, TND: 20 };

function setup(html, options = {}) {
  const dom = new JSDOM(`<!doctype html><html><body>${html}</body></html>`);
  const converter = new PriceConverter({
    document: dom.window.document,
    site: 'trendyol',
    settings: SETTINGS,
    rates: RATES,
    ratesPublishedAt: Date.UTC(2026, 10, 4, 12),
    locale: 'en-US',
    now: () => Date.UTC(2026, 10, 4, 12, 5),
    copyText: async () => true,
    ...options,
  });
  return { dom, document: dom.window.document, converter };
}

function conversionTexts(document) {
  return Array.from(document.querySelectorAll('.convertili-conversion')).map(
    (element) => element.textContent,
  );
}

test('a discounted price gets exactly one conversion', () => {
  const { document, converter } = setup(`
    <div class="product-card">
      <div class="price-wrapper">
        <div class="price-container">
          <span class="discounted">100 TL</span>
          <span class="original">150 TL</span>
        </div>
      </div>
    </div>
  `);

  converter.enable();

  const conversions = document.querySelectorAll('.convertili-conversion');
  assert.equal(conversions.length, 1);
  assert.match(conversions[0].textContent, /2\.50 EUR/);
  assert.ok(!conversions[0].textContent.includes('150'));
  assert.equal(conversions[0].tagName, 'BUTTON');
  assert.equal(conversions[0].parentElement.className, 'price-wrapper');
  assert.equal(conversions[0].previousElementSibling.className, 'price-container');
  assert.equal(conversions[0].getAttribute('type'), 'button');
  assert.match(conversions[0].getAttribute('aria-label'), /2\.50 EUR/);
});

test('each product card gets one conversion, not one per matched selector', () => {
  const card = (price) => `
    <div class="product-card">
      <div class="price-wrapper">
        <div class="price-container">
          <span class="discounted">${price} TL</span>
          <span class="original">999 TL</span>
        </div>
      </div>
    </div>
  `;
  const { document, converter } = setup(card(100) + card(200) + card(300));

  converter.enable();

  const texts = conversionTexts(document);
  assert.equal(texts.length, 3);
  assert.match(texts[0], /2\.50 EUR/);
  assert.match(texts[1], /5\.00 EUR/);
  assert.match(texts[2], /7\.50 EUR/);
});

test('currency-prefixed prices are converted', () => {
  const { document, converter } = setup(`
    <div class="current-price-current">₺1.234,50</div>
    <div class="current-price-current">TL 2.500</div>
  `);

  converter.enable();

  assert.equal(document.querySelectorAll('.convertili-conversion').length, 2);
});

test('nested matching elements do not produce duplicates', () => {
  const { document, converter } = setup(`
    <div class="product-price">
      <div class="current-price-current">1.000 TL</div>
    </div>
  `);

  converter.enable();

  assert.equal(document.querySelectorAll('.convertili-conversion').length, 1);
  assert.match(
    document.querySelector('.convertili-conversion').textContent,
    /25\.00 EUR/,
  );
});

test('a changed price is re-rendered and the old conversion is removed', () => {
  const { document, converter } = setup(
    '<div class="current-price-current" id="price">100 TL</div>',
  );

  converter.enable();
  const price = document.getElementById('price');
  price.textContent = '200 TL';
  converter.scan();

  const conversions = document.querySelectorAll('.convertili-conversion');
  assert.equal(conversions.length, 1);
  assert.match(conversions[0].textContent, /5\.00 EUR/);
});

test('disable removes conversions and enable restores them', () => {
  const { document, converter } = setup(
    '<div class="current-price-current">100 TL</div>',
  );

  converter.enable();
  assert.equal(document.querySelectorAll('.convertili-conversion').length, 1);
  assert.ok(document.querySelector('[data-convertili-live]'));

  converter.disable();
  assert.equal(document.querySelectorAll('.convertili-conversion').length, 0);
  assert.equal(document.querySelector('[data-convertili-live]'), null);

  converter.enable();
  assert.equal(document.querySelectorAll('.convertili-conversion').length, 1);
});

test('missing rates produce no conversion', () => {
  const { document, converter } = setup(
    '<div class="current-price-current">100 TL</div>',
    { rates: {} },
  );

  converter.enable();
  assert.equal(document.querySelectorAll('.convertili-conversion').length, 0);
});

test('conversion respects the selected currency list', () => {
  const { document, converter } = setup(
    '<div class="current-price-current">100 TL</div>',
    { settings: { ...SETTINGS, currencies: ['EUR'] } },
  );

  converter.enable();

  const text = document.querySelector('.convertili-conversion').textContent;
  assert.match(text, /2\.50 EUR/);
  assert.ok(!text.includes('USD'));
  assert.ok(!text.includes('TND'));
});

test('compact cards show a summary while the aria-label contains every currency', () => {
  const { document, converter } = setup(`
    <div class="product-card">
      <div class="price-wrapper">
        <span class="discounted">100 TL</span>
      </div>
    </div>
  `);

  converter.enable();

  const button = document.querySelector('.convertili-conversion');
  assert.equal(button.textContent, '(≈ 2.50 EUR +2)');
  assert.match(button.getAttribute('aria-label'), /2\.50 EUR/);
  assert.match(button.getAttribute('aria-label'), /2\.00 USD/);
  assert.match(button.getAttribute('aria-label'), /5\.00 TND/);
});

test('non-compact product detail shows all selected currencies', () => {
  const { document, converter } = setup(
    '<div class="current-price-current">100 TL</div>',
  );

  converter.enable();

  const text = document.querySelector('.convertili-conversion').textContent;
  assert.equal(text, '(≈ 2.50 EUR · 2.00 USD · 5.00 TND)');
});

test('a multi-price container is skipped rather than concatenated', () => {
  const { document, converter } = setup(
    '<div class="current-price-current">100 TL 150 TL</div>',
  );

  converter.enable();
  assert.equal(document.querySelectorAll('.convertili-conversion').length, 0);
});

test('a conversion removed by the host page is restored on the next scan', () => {
  const { document, converter } = setup(
    '<div class="current-price-current">100 TL</div>',
  );

  converter.enable();
  document.querySelector('.convertili-conversion').remove();
  converter.scan();

  assert.equal(document.querySelectorAll('.convertili-conversion').length, 1);
});


test('conversion is not nested inside a product link', () => {
  const { document, converter } = setup(`
    <div class="product-card">
      <a class="product-link" href="/product">
        <div class="price-wrapper"><span class="discounted">100 TL</span></div>
      </a>
    </div>
  `);

  converter.enable();

  const button = document.querySelector('.convertili-conversion');
  assert.equal(button.closest('a'), null);
  assert.equal(button.parentElement.classList.contains('convertili-layer'), true);
  const slot = document.querySelector('.product-link convertili-slot');
  assert.equal(slot.getAttribute('aria-hidden'), 'true');
  assert.equal(slot.parentElement.className, 'price-wrapper');
  assert.equal(document.querySelector('.product-card').children.length, 1);
});


function fixture(name) {
  return readFileSync(new URL(`./fixtures/${name}.html`, import.meta.url), 'utf8');
}

test('Akakce favorites preserve merchant grid children and shipping adjacency', () => {
  const { document, converter } = setup(fixture('akakce-favorites'), { site: 'akakce' });
  const grids = [...document.querySelectorAll('.p_w_v9')];
  const children = grids.map((grid) => [...grid.children]);
  const shipping = [...document.querySelectorAll('.pt_v8 + em')];

  converter.enable();
  converter.scan();
  converter.scan();

  grids.forEach((grid, index) => assert.deepEqual([...grid.children], children[index]));
  assert.deepEqual([...document.querySelectorAll('.pt_v8 + em')], shipping);
  assert.equal(document.querySelectorAll('a .convertili-conversion').length, 0);
  assert.equal(document.querySelectorAll('.p_w_v9 > .convertili-conversion').length, 0);
  assert.equal(converter.conversionCount, document.querySelectorAll('.pt_v8, .pt_v9').length);
  // Every main/merchant price gets a slot, including the product with no offers.
  assert.equal(document.querySelectorAll('convertili-slot').length, converter.conversionCount);
  assert.match(document.querySelector('li[data-pr="1791360063"] convertili-slot').textContent, /9,374\.98 EUR/);
});

test('Trendyol favorites keep conversions in price areas and use the basket selling price', () => {
  const { document, converter } = setup(fixture('trendyol-favorites'));
  const wrappers = [...document.querySelector('.favorites-product-list').children];
  const children = wrappers.map((wrapper) => [...wrapper.children]);
  converter.enable();
  converter.scan();

  assert.equal(converter.conversionCount, 5);
  assert.equal(document.querySelectorAll('.price-info-area > convertili-slot').length, 5);
  wrappers.forEach((wrapper, index) => assert.deepEqual([...wrapper.children], children[index]));
  assert.equal(document.querySelectorAll('a .convertili-conversion').length, 0);
  const basket = document.querySelector('.basket-price-display');
  const slot = basket.closest('.price-info-area').querySelector('convertili-slot');
  assert.equal(slot.textContent, '(≈ 59.45 EUR +2)');
  const button = [...document.querySelectorAll('.convertili-conversion')]
    .find((button) => button.dataset.convertiliLabel === slot.textContent);
  assert.match(button.title, /59\.45 EUR \| 47\.56 USD \| 118\.89 TND/);
  assert.equal(basket.querySelector('.basket-price-discounted').textContent.trim(), '3.396,99 TL');
});

test('Trendyol home carousel converts the price each card is sold at', () => {
  const { document, converter } = setup(fixture('trendyol-home-carousel'), {
    settings: { ...SETTINGS, currencies: ['USD'] },
  });
  converter.enable();

  const cards = [...document.querySelectorAll('[data-testid="product-card"]')];
  assert.equal(cards.length, 8);
  assert.equal(converter.conversionCount, cards.length);
  for (const card of cards) {
    const slots = card.querySelectorAll('convertili-slot');
    assert.equal(slots.length, 1, card.dataset.contentid);
    const expected = (Number(card.dataset.productdiscountedprice) / RATES.USD).toFixed(2);
    assert.equal(slots[0].textContent, `(≈ ${expected} USD)`, card.dataset.contentid);
  }
  // .ty-plus-price is a clipped fixed-height row; the slot must sit below it.
  assert.equal(document.querySelectorAll('.ty-plus-price convertili-slot').length, 0);
  assert.equal(
    document.querySelectorAll('.sanitized-ty-plus-price-wrapper > convertili-slot').length,
    4,
  );
  assert.equal(document.querySelectorAll('a .convertili-conversion').length, 0);
});

test('Akakce home lists ignore the offer counter, unit prices and savings badges', () => {
  const { document, converter } = setup(fixture('akakce-home'), { site: 'akakce' });
  converter.enable();

  const items = [...document.querySelectorAll('li[data-pr]')];
  assert.equal(converter.conversionCount, document.querySelectorAll('li').length);
  const expected = {
    232516433: 36000, 431828371: 767.04, 299214625: 26600, 4103874: 1536.54,
    1121694207: 3683.82, 1000186179: 89999, 547420663: 1963,
  };
  for (const item of items) {
    const slot = item.querySelector('convertili-slot');
    const eur = (expected[item.dataset.pr] / RATES.EUR).toLocaleString('en-US', {
      minimumFractionDigits: 2, maximumFractionDigits: 2,
    });
    assert.equal(slot?.textContent, `(≈ ${eur} EUR +2)`, item.dataset.pr);
  }
});

test('Akakce home cards with a line under the price float the conversion above the title', () => {
  const { document, converter } = setup(fixture('akakce-home'), {
    site: 'akakce', settings: { ...SETTINGS, displayMode: 'full' },
  });
  const full = [...document.querySelectorAll('.pt_v8 + b')];
  assert.equal(full.length, 3);
  converter.enable();

  // The line keeps its place (and its styling) right after the price.
  assert.deepEqual([...document.querySelectorAll('.pt_v8 + b')], full);
  const floating = [...document.querySelectorAll('.convertili-floating')];
  assert.equal(floating.length, full.length);
  floating.forEach((chip, index) => {
    const title = chip.nextElementSibling;
    assert.equal(title.localName, 'b');
    assert.equal(title.closest('li'), full[index].closest('li'));
    assert.notEqual(title, full[index]);
    // One line at most, whatever the display mode.
    assert.match(chip.textContent, /^\(≈ [\d.,]+ EUR \+2\)$/);
  });
  // Coupon cards are not links, so theirs is the button itself.
  assert.deepEqual(floating.map((chip) => chip.localName), ['convertili-slot', 'convertili-slot', 'button']);
  // Cards with room keep the conversion under the price.
  const roomy = document.querySelectorAll('.pt_v8 + convertili-slot:not(.convertili-floating)');
  assert.equal(roomy.length, document.querySelectorAll('li').length - full.length);
});

test('Akakce list cards with a unit price show the conversion on the picture', () => {
  const { document, converter } = setup(fixture('akakce-list'), { site: 'akakce' });
  converter.enable();
  const [roomy, full] = document.querySelectorAll('li');
  assert.equal(roomy.querySelector('.convertili-floating'), null);
  assert.equal(full.querySelector('convertili-slot.convertili-floating').nextElementSibling.localName, 'h3');
  assert.equal(document.querySelectorAll('convertili-slot').length, 2);
});

test('a price the page hides takes no room until the page shows it', () => {
  const { dom, document, converter } = setup(fixture('akakce-search'), { site: 'akakce' });
  let wide = true;
  dom.window.Element.prototype.checkVisibility = function () {
    return !(wide && this.matches('.w_v8 > .pb_v8 .pt_v9'));
  };
  converter.enable();

  const collapsed = () => [...document.querySelectorAll('.convertili-collapsed')]
    .map((slot) => slot.previousElementSibling.className);
  assert.equal(document.querySelectorAll('convertili-slot').length, 6);
  assert.deepEqual(collapsed(), ['pt_v9', 'pt_v9 vdcamp']);

  wide = false;
  dom.window.dispatchEvent(new dom.window.Event('resize'));
  assert.deepEqual(collapsed(), []);
});

test('a conversion next to a hidden price hides with it, linked or not', () => {
  const { dom, document, converter } = setup(
    '<div id="a" class="pt_v8">1.234 TL</div><div id="b" class="pt_v8">2.345 TL</div>'
    + '<div id="c" class="pt_v8" style="display: contents">3.456 TL</div>', { site: 'akakce' },
  );
  let hidden = '#a, #c';
  dom.window.Element.prototype.checkVisibility = function () { return !this.matches(hidden); };
  const collapsed = () => [...document.querySelectorAll('button.convertili-collapsed')]
    .map((button) => button.previousElementSibling.id);

  converter.enable();
  assert.equal(document.querySelectorAll('.convertili-conversion').length, 3);
  // The third has no box of its own, but its text shows.
  assert.deepEqual(collapsed(), ['a']);

  hidden = '#b';
  dom.window.dispatchEvent(new dom.window.Event('resize'));
  assert.deepEqual(collapsed(), ['b']);
  hidden = '#a, #b';
  converter.scan();
  assert.deepEqual(collapsed(), ['a', 'b']);

  converter.disable();
  assert.equal(converter.hidden.conversions.size, 0);
  assert.equal(document.querySelectorAll('.convertili-conversion').length, 0);
});

test('linked conversions update, copy without navigation, and clean up on disable', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { document, converter } = setup(fixture('trendyol-favorites'));
  converter.enable();
  const price = document.querySelector('.current-price__current');
  price.textContent = '200 TL';
  converter.scan();
  assert.equal(converter.conversionCount, 5);
  assert.equal(document.querySelector('convertili-slot').textContent, '(≈ 5.00 EUR +2)');
  const button = [...document.querySelectorAll('.convertili-conversion')]
    .find((button) => button.dataset.convertiliLabel === '(≈ 5.00 EUR +2)');
  let linkClicks = 0;
  document.querySelector('.product-card').addEventListener('click', () => { linkClicks += 1; });
  button.click();
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(button.textContent, '✓ Copied');
  assert.equal(linkClicks, 0);

  converter.setSettings({ ...SETTINGS, displayMode: 'full' });
  assert.equal(document.querySelector('convertili-slot').textContent, '(≈ 5.00 EUR · 4.00 USD · 10.00 TND)');
  converter.disable();
  assert.equal(document.querySelector('convertili-slot, .convertili-layer, .convertili-conversion'), null);
});

test('removing a linked product or its slot does not leave a detached conversion', () => {
  const { document, converter } = setup(fixture('trendyol-favorites'));
  converter.enable();
  document.querySelector('convertili-slot').remove();
  converter.scan();
  assert.equal(converter.conversionCount, 5);
  assert.equal(document.querySelectorAll('convertili-slot').length, 5);

  document.querySelector('.favorites-product-list > div').remove();
  converter.scan();
  assert.equal(converter.conversionCount, 4);
  assert.equal(document.querySelectorAll('convertili-slot').length, 4);
});

test('invalidated prices remove their stale conversions', () => {
  const { document, converter } = setup('<div class="current-price-current">100 TL</div>');
  converter.enable();
  document.querySelector('.current-price-current').textContent = 'Sold out';
  converter.scan();
  assert.equal(converter.conversionCount, 0);
});

test('copy feedback is exposed through the button and a live region', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let copied = '';
  const { document, converter } = setup(
    '<div class="current-price-current">100 TL</div>',
    {
      copyText: async (text) => {
        copied = text;
        return true;
      },
    },
  );

  converter.enable();
  const button = document.querySelector('.convertili-conversion');
  button.click();

  await Promise.resolve();
  await Promise.resolve();

  assert.equal(copied, '2.50 EUR | 2.00 USD | 5.00 TND');
  assert.equal(button.textContent, '✓ Copied');
  assert.match(
    document.querySelector('[data-convertili-live]').textContent,
    /^Copied /,
  );

  t.mock.timers.tick(1300);
  assert.equal(button.textContent, '(≈ 2.50 EUR · 2.00 USD · 5.00 TND)');
});


test('Akakce and Sahibinden selectors are wired to their sites', () => {
  const akakce = setup('<div class="pt_v8">1.234 TL</div>', { site: 'akakce' });
  akakce.converter.enable();
  assert.equal(akakce.document.querySelectorAll('.convertili-conversion').length, 1);
  assert.match(
    akakce.document.querySelector('.convertili-conversion').textContent,
    /30\.85 EUR/,
  );

  const sahibinden = setup(
    '<div class="classified-price-wrapper">2.500 TL</div>',
    { site: 'sahibinden' },
  );
  sahibinden.converter.enable();
  assert.equal(sahibinden.document.querySelectorAll('.convertili-conversion').length, 1);
  assert.match(
    sahibinden.document.querySelector('.convertili-conversion').textContent,
    /62\.50 EUR/,
  );
});

test('Akakce unit prices remain filtered', () => {
  const { document, converter } = setup('<div class="pt_v8">1.234 TL / kg</div>', {
    site: 'akakce',
  });
  converter.enable();
  assert.equal(document.querySelectorAll('.convertili-conversion').length, 0);
});


test('full display mode keeps every currency on product cards', () => {
  const { document, converter } = setup(
    '<div class="product-card"><div class="price-wrapper"><span class="discounted">100 TL</span></div></div>',
    { settings: { ...SETTINGS, displayMode: 'full' } },
  );

  converter.enable();

  const text = document.querySelector('.convertili-conversion').textContent;
  assert.equal(text, '(≈ 2.50 EUR · 2.00 USD · 5.00 TND)');
});

test('the generic site selector converts a plain price block', () => {
  const { document, converter } = setup('<div class="price">100 TL</div>', {
    site: 'generic',
  });

  converter.enable();
  assert.equal(document.querySelectorAll('.convertili-conversion').length, 1);
});

test('a Turkish locale localizes copy/aria and uses Turkish number formatting', async () => {
  const { document, converter } = setup(
    '<div class="current-price-current">100 TL</div>',
    { locale: 'tr-TR' },
  );

  converter.enable();
  const button = document.querySelector('.convertili-conversion');
  assert.equal(button.dir, 'ltr');
  assert.match(button.getAttribute('aria-label'), /Dönüştürülen fiyatlar:/);
  assert.match(button.textContent, /2,50 EUR/);
  assert.equal(button.textContent.startsWith('(≈ 2,50 EUR'), true);
});

test('Arabic locale marks the conversion as RTL', () => {
  const { document, converter } = setup(
    '<div class="current-price-current">100 TL</div>',
    { locale: 'ar' },
  );

  converter.enable();
  assert.equal(document.querySelector('.convertili-conversion').dir, 'rtl');
});

test('detectSite matches only the supported hosts', () => {
  assert.equal(detectSite('www.trendyol.com'), 'trendyol');
  assert.equal(detectSite('trendyol.com'), 'trendyol');
  assert.equal(detectSite('www.akakce.com'), 'akakce');
  assert.equal(detectSite('www.sahibinden.com'), 'sahibinden');
  assert.equal(detectSite('example.com'), null);
  assert.equal(detectSite('nottrendyol.com'), null);
});

test('Sahibinden search results convert each listing price compactly', () => {
  const { document, converter } = setup(fixture('sahibinden-search'), {
    site: 'sahibinden',
  });

  converter.enable();

  assert.deepEqual(conversionTexts(document), [
    '(≈ 343.75 EUR +2)',
    '(≈ 872.50 EUR +2)',
    '(≈ 1,250.00 EUR +2)',
    '(≈ 1,497.50 EUR +2)',
    '(≈ 1,499.98 EUR +2)',
  ]);
  for (const button of document.querySelectorAll('.convertili-conversion')) {
    // On its own line under the price, inside the price cell.
    assert.equal(button.parentElement.className, 'searchResultsPriceValue');
    assert.equal(button.previousElementSibling.className.trim(), 'classified-price-container');
  }
  assert.equal(document.querySelector('.searchResultsAdItem .convertili-conversion'), null);
});

test('Sahibinden listing detail converts the price once, even with the offer dialog open', () => {
  const { document, converter } = setup(fixture('sahibinden-detail'), {
    site: 'sahibinden',
  });

  converter.enable();

  assert.deepEqual(conversionTexts(document), [
    '(≈ 1,300.00 EUR · 1,040.00 USD · 2,600.00 TND)',
  ]);
  const button = document.querySelector('.convertili-conversion');
  assert.equal(button.previousElementSibling.className, 'classifiedPriceValue');

  // Opening "Teklif ver" clones its template, which repeats the price.
  document.body.append(document.querySelector('#cod-give-offer').content.cloneNode(true));
  converter.scan();
  assert.equal(converter.conversionCount, 1);
});

test('Trendyol search cards (2026 markup) convert the price the buyer pays', () => {
  const { document, converter } = setup(fixture('trendyol-search'));

  converter.enable();

  const slots = [...document.querySelectorAll('convertili-slot')];
  assert.deepEqual(slots.map((slot) => slot.textContent), [
    '(≈ 99.98 EUR +2)', '(≈ 62.48 EUR +2)', '(≈ 44.10 EUR +2)',
  ]);
  // One line under the whole price block, after the Plus strip, so the
  // sale and crossed-out prices stay side by side.
  for (const slot of slots) {
    assert.equal(slot.parentElement.dataset.testid, 'price-div');
    assert.equal(slot.parentElement.lastElementChild, slot);
  }
  assert.equal(document.querySelectorAll('a .convertili-conversion').length, 0);
});

test('N11 cards convert the final price under it, inside the price column', () => {
  const { document, converter } = setup(fixture('n11-search'), { site: 'n11' });

  converter.enable();

  const slots = [...document.querySelectorAll('convertili-slot')];
  assert.deepEqual(slots.map((slot) => slot.textContent), [
    '(≈ 203.73 EUR +2)', '(≈ 749.98 EUR +2)', '(≈ 84.98 EUR +2)',
  ]);
  assert.equal(slots[0].previousElementSibling.className, 'price-currency');
  assert.equal(slots[0].parentElement.className, 'price-area');
  assert.equal(slots[2].previousElementSibling.className, 'product-card__detail-prices-price');
  assert.equal(document.querySelectorAll('a .convertili-conversion').length, 0);
  assert.equal(detectSite('www.n11.com'), 'n11');
});

test('N11 product page converts the main price only', () => {
  const { document, converter } = setup(fixture('n11-detail'), { site: 'n11' });

  converter.enable();

  assert.deepEqual(conversionTexts(document), ['(≈ 203.73 EUR · 162.98 USD · 407.45 TND)']);
  assert.equal(document.querySelector('.convertili-conversion').previousElementSibling.className, 'price-wrapper');
  assert.equal(document.querySelector('.unifiedProduct convertili-slot, .unifiedProduct .convertili-conversion'), null);
});

test('Hepsiburada listings convert the final price above the price box, never inside it', () => {
  const { document, converter } = setup(fixture('hepsiburada-search'), { site: 'hepsiburada' });

  converter.enable();

  // Grid cards: a plain in-flow button right before the add-to-cart price
  // box (a fixed-height, overflow-hidden control that must stay untouched).
  const inline = [...document.querySelectorAll('li .convertili-conversion')];
  assert.deepEqual(inline.map((button) => button.textContent), ['(≈ 180.80 EUR +2)', '(≈ 214.98 EUR +2)']);
  for (const button of inline) {
    assert.match(button.nextElementSibling.dataset.testId, /^add-to-cart-button-/);
  }
  assert.equal(document.querySelectorAll('[role="button"] .convertili-conversion, [role="button"] convertili-slot').length, 0);

  // Sponsored horizontal card: the price box sits inside the product link, so
  // a slot reserves the space before it and the copy button stays outside the link.
  const slot = document.querySelector('article[class^="horizontalProductCard"] convertili-slot');
  assert.equal(slot.textContent, '(≈ 99.98 EUR +2)');
  assert.match(slot.nextElementSibling.dataset.testId, /^add-to-cart-button-/);
  assert.equal(document.querySelectorAll('a .convertili-conversion').length, 0);

  assert.equal(converter.conversionCount, 3);
  assert.equal(document.querySelector('[data-test-id="vertical-scroll-filter"] .convertili-conversion'), null);
});

test('Hepsiburada product detail converts the effective price once', () => {
  const { document, converter } = setup(fixture('hepsiburada-detail'), { site: 'hepsiburada' });

  converter.enable();

  assert.deepEqual(conversionTexts(document), ['(≈ 87.48 EUR · 69.98 USD · 174.95 TND)']);
  const button = document.querySelector('.convertili-conversion');
  // After the whole price block, so the crossed-out price stays next to it.
  assert.equal(button.previousElementSibling.dataset.testId, 'default-price');
  assert.equal(detectSite('www.hepsiburada.com'), 'hepsiburada');
});

test('a linked full label that wraps past its card falls back to the one-line summary', () => {
  const { dom, document, converter } = setup(`
    <ul id="Hpl_69_17">
      <li style="overflow-x: hidden; overflow-y: hidden"><a href="#">
        <span class="pt_v8">2.000<i>,00 TL</i> <span>+122 FİYAT</span></span></a></li>
      <li style="overflow-x: hidden; overflow-y: hidden"><a href="#">
        <span class="pt_v8">100<i>,00 TL</i> <span>+7 FİYAT</span></span></a></li>
    </ul>
  `, { site: 'akakce', settings: { ...SETTINGS, displayMode: 'full' } });

  // Geometry stubs: each card is 110px tall and the slot starts at 80px. A
  // full label longer than 36 characters wraps to two lines (40px) and
  // overflows; anything else is one line.
  const win = dom.window;
  const frames = [];
  win.requestAnimationFrame = (callback) => frames.push(callback);
  const flush = () => { while (frames.length) frames.shift()(); };
  // Cards sit side by side, 200px apart.
  const cards = Array.from(document.querySelectorAll('li'));
  const box = (node, top, height) => {
    const left = cards.indexOf(node.closest('li')) * 200;
    return { left, right: left + 180, width: 180, top, height, bottom: top + height };
  };
  const wraps = (slot) =>
    !slot.classList.contains('convertili-conversion--compact') && slot.textContent.length > 36;
  win.Element.prototype.getBoundingClientRect = function () {
    if (this.localName !== 'convertili-slot') return box(this, 0, 110);
    return wraps(this) ? box(this, 80, 40) : box(this, 80, 24);
  };
  win.Element.prototype.getClientRects = function () { return [this.getBoundingClientRect()]; };
  win.Range.prototype.getClientRects = function () {
    const slot = this.startContainer;
    return wraps(slot) ? [box(slot, 80, 20), box(slot, 100, 20)] : [box(slot, 80, 20)];
  };
  document.elementsFromPoint = (x) => [cards[Math.floor(x / 200)].querySelector('.pt_v8')];

  converter.enable();
  flush();

  const buttons = Array.from(document.querySelectorAll('.convertili-conversion'));
  assert.deepEqual(buttons.map((button) => button.textContent), [
    '(≈ 50.00 EUR +2)',
    '(≈ 2.50 EUR · 2.00 USD · 5.00 TND)',
  ]);
  assert.ok(buttons.every((button) => button.style.getPropertyValue('visibility') === 'visible'));
  assert.ok(buttons[0].classList.contains('convertili-conversion--compact'));
  assert.ok(document.querySelector('convertili-slot').classList.contains('convertili-conversion--compact'));
  // The summary still copies and announces every currency.
  assert.match(buttons[0].getAttribute('aria-label'), /50\.00 EUR \| 40\.00 USD \| 100\.00 TND/);
});

test('linked layout measures only slots near the viewport', () => {
  const { dom, document, converter } = setup(`
    <ul id="Hpl_1">
      <li><a href="#"><span class="pt_v8">100 TL</span></a></li>
      <li><a href="#"><span class="pt_v8">200 TL</span></a></li>
    </ul>
  `, { site: 'akakce' });

  const win = dom.window;
  const frames = [];
  win.requestAnimationFrame = (callback) => frames.push(callback);
  const flush = () => { while (frames.length) frames.shift()(); };
  let notify = () => {};
  const observed = new Set();
  win.IntersectionObserver = class {
    constructor(callback) { notify = (target, isIntersecting) => callback([{ target, isIntersecting }]); }
    observe(target) { observed.add(target); }
    unobserve(target) { observed.delete(target); }
    disconnect() { observed.clear(); }
  };
  const measured = [];
  win.Element.prototype.getBoundingClientRect = function () {
    if (this.localName === 'convertili-slot') measured.push(this.textContent);
    return { left: 0, right: 100, width: 100, top: 10, bottom: 30, height: 20 };
  };
  win.Element.prototype.getClientRects = function () { return [this.getBoundingClientRect()]; };
  document.elementsFromPoint = () => [document.querySelector('a')];

  converter.enable();
  flush();
  const [first, second] = document.querySelectorAll('convertili-slot');
  const [firstPrice, secondPrice] = document.querySelectorAll('.pt_v8');
  assert.deepEqual([...observed], [firstPrice, secondPrice]);
  assert.deepEqual(measured, [], 'nothing is measured before the observer reports');

  notify(firstPrice, true);
  flush();
  assert.deepEqual(measured, [first.textContent]);
  const buttons = [...document.querySelectorAll('.convertili-conversion')];
  assert.equal(buttons[0].style.getPropertyValue('visibility'), 'visible');
  assert.equal(buttons[1].style.getPropertyValue('visibility'), 'hidden');

  measured.length = 0;
  notify(firstPrice, false);
  notify(secondPrice, true);
  flush();
  assert.deepEqual(measured, [second.textContent]);
  assert.equal(buttons[0].style.getPropertyValue('visibility'), 'hidden');

  converter.disable();
  assert.equal(observed.size, 0, 'the observer is disconnected with the layer');
});

test('conversions on a dark page use the dark theme', () => {
  const { document, converter } = setup(`
    <div class="product-card" style="background: #18181b">
      <div class="price-wrapper"><div class="price-container"><span class="discounted">100 TL</span></div></div>
    </div>
    <div class="product-card" style="background: #ffffff">
      <div class="price-wrapper"><div class="price-container"><span class="discounted">200 TL</span></div></div>
    </div>
  `);

  converter.enable();

  const [dark, light] = document.querySelectorAll('.convertili-conversion');
  assert.ok(dark.classList.contains('convertili-ui--dark'));
  assert.equal(light.classList.contains('convertili-ui--dark'), false);
});

test('the accent colours conversions, and changing it leaves the buttons in place', () => {
  const { document, converter } = setup(`
    <div class="price-wrapper"><div class="price-container"><span class="discounted">100 TL</span></div></div>
  `, { settings: { ...SETTINGS, accent: 'blue' } });

  converter.enable();

  const button = document.querySelector('.convertili-conversion');
  assert.ok(button.classList.contains('convertili-ui--accent-blue'));

  converter.setSettings({ ...SETTINGS, accent: 'pink' });
  assert.equal(document.querySelector('.convertili-conversion'), button, 'no re-render, so nothing flickers or moves');
  assert.ok(button.classList.contains('convertili-ui--accent-pink'));
  assert.equal(button.classList.contains('convertili-ui--accent-blue'), false);

  converter.setSettings({ ...SETTINGS, accent: 'graphite' });
  assert.doesNotMatch(button.className, /--accent-/);
});

test('a card fee raises conversions and is named in the title and label', () => {
  const { document, converter } = setup(`
    <div class="price-wrapper"><div class="price-container"><span class="discounted">100 TL</span></div></div>
  `, { settings: { ...SETTINGS, displayMode: 'full', feePercent: 2.5 } });

  converter.enable();

  const button = document.querySelector('.convertili-conversion');
  assert.equal(button.textContent, '(≈ 2.56 EUR · 2.05 USD · 5.13 TND)');
  assert.match(button.title, / · incl\. 2\.5% card fee$/);
  assert.match(button.getAttribute('aria-label'), /incl\. 2\.5% card fee/);

  converter.setSettings({ ...SETTINGS, displayMode: 'full', feePercent: 0 });
  assert.equal(document.querySelector('.convertili-conversion').textContent, '(≈ 2.50 EUR · 2.00 USD · 5.00 TND)');
});

test('generic pages fall back to prices found in the text', () => {
  const { document, converter } = setup(`
    <article>
      <h2>Kahve makinesi</h2>
      <div class="pdp-box"><b>1.299<sup>,90</sup> TL</b></div>
      <p>Kargo: <em>₺49</em></p>
      <p>Bu ürün için 12 taksit seçeneği ve 250 TL üzeri ücretsiz kargo sunuyoruz.</p>
      <script>window.price = "999 TL";</script>
      <input value="500 TL">
      <span hidden>777 TL</span>
    </article>
  `, { site: 'generic', settings: { ...SETTINGS, displayMode: 'full' } });

  converter.enable();

  assert.deepEqual(conversionTexts(document), [
    '(≈ 32.50 EUR · 26.00 USD · 65.00 TND)',
    '(≈ 1.23 EUR · 0.98 USD · 2.45 TND)',
  ]);
  assert.equal(document.querySelector('b + .convertili-conversion, b .convertili-conversion') !== null, true);
});

test('generic pages skip the text scan when a known price selector already converts', () => {
  const { document, converter } = setup(`
    <span class="price">200 TL</span>
    <div><b>1.299,90 TL</b></div>
  `, { site: 'generic', settings: { ...SETTINGS, displayMode: 'full' } });

  converter.enable();

  assert.equal(converter.conversionCount, 1);
  assert.equal(document.querySelector('.convertili-conversion').previousElementSibling.className, 'price');
});

test('a text price that is itself a link or button survives repeated scans', () => {
  // The conversion's slot sits inside the link, so its own text must not
  // count as a second amount on the next scan.
  const { document, converter } = setup(`
    <p><a href="/p/1">1.299 TL</a></p>
    <p><button type="button">₺2.500</button></p>
  `, { site: 'generic', settings: { ...SETTINGS, displayMode: 'full' } });

  converter.enable();
  const buttons = [...document.querySelectorAll('.convertili-conversion')];
  assert.equal(buttons.length, 2);
  for (let scan = 0; scan < 3; scan += 1) assert.equal(converter.scan(), 2);
  assert.deepEqual([...document.querySelectorAll('.convertili-conversion')], buttons, 'conversions are kept, not rebuilt');
});

test('generic pages never convert a crossed-out price', () => {
  const cases = {
    WooCommerce: `<p class="price"><del><span class="woocommerce-Price-amount amount">1.500,00 TL</span></del>
      <ins><span class="woocommerce-Price-amount amount">1.000,00 TL</span></ins></p>`,
    's element': '<div><s>1.500 TL</s> <b>1.000 TL</b></div>',
    'line-through style': '<div><span style="text-decoration: line-through"><i>1.500 TL</i></span> <b>1.000 TL</b></div>',
    'both prices in one box': '<span class="price"><s>1.500 TL</s>1.000 TL</span>',
  };
  for (const [name, html] of Object.entries(cases)) {
    const { document, converter } = setup(html, { site: 'generic', settings: { ...SETTINGS, currencies: ['EUR'] } });
    converter.enable();
    assert.deepEqual(conversionTexts(document), ['(≈ 25.00 EUR)'], name);
    converter.scan();
    assert.equal(converter.conversionCount, 1, `${name}, rescanned`);
  }
});
