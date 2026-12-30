import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { findProductPriceFromJsonLd } from '../src/shared/json-ld.js';

function documentWithJsonLd(value) {
  const dom = new JSDOM(
    `<!doctype html><html><body><script type="application/ld+json">${JSON.stringify(
      value,
    )}</script></body></html>`,
  );
  return dom.window.document;
}

test('finds a Product offer in TRY', () => {
  const document = documentWithJsonLd({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'Test Product',
    offers: {
      '@type': 'Offer',
      priceCurrency: 'TRY',
      price: '1.234,50',
    },
  });

  assert.deepEqual(findProductPriceFromJsonLd(document), {
    price: 1234.5,
    currency: 'TRY',
    name: 'Test Product',
  });
});

test('finds a Product inside @graph and an offers array', () => {
  const document = documentWithJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', name: 'Shop' },
      {
        '@type': 'Product',
        name: 'Graph Product',
        offers: [
          { '@type': 'Offer', priceCurrency: 'USD', price: 10 },
          { '@type': 'Offer', priceCurrency: 'TRY', price: 432.1 },
        ],
      },
    ],
  });

  const result = findProductPriceFromJsonLd(document);
  assert.equal(result?.price, 432.1);
  assert.equal(result?.name, 'Graph Product');
});

test('falls back to a Product priceSpecification', () => {
  const document = documentWithJsonLd({
    '@type': 'Product',
    priceSpecification: {
      '@type': 'PriceSpecification',
      priceCurrency: 'TRY',
      price: 321.5,
    },
  });
  assert.equal(findProductPriceFromJsonLd(document)?.price, 321.5);
});

test('finds a price inside Offer.priceSpecification and AggregateOffer.offers', () => {
  const specDoc = documentWithJsonLd({
    '@type': 'Product',
    name: 'Nested Spec Product',
    offers: {
      '@type': 'Offer',
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        priceCurrency: 'TL',
        price: '1.450,00',
      },
    },
  });
  assert.deepEqual(findProductPriceFromJsonLd(specDoc), {
    price: 1450,
    currency: 'TRY',
    name: 'Nested Spec Product',
  });

  const aggregateDoc = documentWithJsonLd({
    '@type': 'Product',
    name: 'Aggregate Product',
    offers: {
      '@type': 'AggregateOffer',
      offers: [{ '@type': 'Offer', priceCurrency: 'TRY', price: 890 }],
    },
  });
  assert.equal(findProductPriceFromJsonLd(aggregateDoc)?.price, 890);
});

test('does not treat a foreign-currency price as Turkish Lira', () => {
  const document = documentWithJsonLd({
    '@type': 'Product',
    offers: { priceCurrency: 'EUR', price: 99 },
  });
  assert.equal(findProductPriceFromJsonLd(document), null);
});

test('accepts lowercase Product types and numeric prices', () => {
  const document = documentWithJsonLd({
    '@type': 'product',
    offers: { priceCurrency: 'try', price: 1234.5 },
  });
  assert.equal(findProductPriceFromJsonLd(document)?.price, 1234.5);
});

test('ignores malformed JSON-LD and continues to a valid block', () => {
  const dom = new JSDOM(`<!doctype html><html><body>
    <script type="application/ld+json">{not json</script>
    <script type="application/ld+json">${JSON.stringify({
      '@type': 'Product',
      offers: { priceCurrency: 'TRY', price: 55 },
    })}</script>
  </body></html>`);

  assert.equal(findProductPriceFromJsonLd(dom.window.document)?.price, 55);
});

test('returns null when there is no Product JSON-LD', () => {
  const dom = new JSDOM('<!doctype html><html><body><p>No schema</p></body></html>');
  assert.equal(findProductPriceFromJsonLd(dom.window.document), null);
});

test('reads prices printed with four or more decimals', () => {
  const document = documentWithJsonLd([{ '@type': 'Product', offers: { price: '899.0000', priceCurrency: 'TRY' } }]);
  assert.equal(findProductPriceFromJsonLd(document).price, 899);
});
