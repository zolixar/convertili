import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { findProductPriceFromMeta } from '../src/shared/meta-price.js';

const page = (head, body = '') => new JSDOM(`<!doctype html><html><head>${head}</head><body>${body}</body></html>`).window.document;

test('Open Graph product tags in TRY give a product price', () => {
  const document = page(`
    <meta property="og:title" content="Kahve makinesi">
    <meta property="product:price:amount" content="2499.90">
    <meta property="product:price:currency" content="TRY">`);
  assert.deepEqual(findProductPriceFromMeta(document), { price: 2499.9, currency: 'TRY', name: 'Kahve makinesi' });
});

test('microdata prices read the content attribute or the text', () => {
  const withContent = page('', `
    <div itemscope itemtype="https://schema.org/Product">
      <h1 itemprop="name">Airfryer</h1>
      <div itemprop="offers" itemscope itemtype="https://schema.org/Offer">
        <span itemprop="price" content="3499.00">3.499,00 TL</span>
        <meta itemprop="priceCurrency" content="TRY">
      </div>
    </div>`);
  assert.deepEqual(findProductPriceFromMeta(withContent), { price: 3499, currency: 'TRY', name: 'Airfryer' });

  const textOnly = page('', `
    <div itemscope itemtype="https://schema.org/Offer">
      <span itemprop="price">1.250,50</span><span itemprop="priceCurrency">TL</span>
    </div>`);
  assert.equal(findProductPriceFromMeta(textOnly).price, 1250.5);
});

test('prices in other currencies or without a currency are ignored', () => {
  assert.equal(findProductPriceFromMeta(page(`
    <meta property="product:price:amount" content="99">
    <meta property="product:price:currency" content="EUR">`)), null);
  assert.equal(findProductPriceFromMeta(page('', '<span itemprop="price" content="99"></span>')), null);
  assert.equal(findProductPriceFromMeta(page('')), null);
});
