import test from 'node:test';
import assert from 'node:assert/strict';
import { browserName, buildReport, pageForReport } from '../src/popup/report.js';

test('the report page drops query strings and fragments', () => {
  assert.equal(pageForReport('https://shop.example.com/p/1?session=abc&q=me#reviews'), 'https://shop.example.com/p/1');
  assert.equal(pageForReport('chrome://extensions/'), 'chrome: page');
  assert.equal(pageForReport(undefined), 'unknown');
});

test('the report lists counts and settings, never page content', () => {
  const report = buildReport({
    version: '2.2.0',
    url: 'https://www.trendyol.com/sr?q=private+search',
    status: { site: 'trendyol', candidates: 36, conversions: 0, fallbackPanel: false },
    settings: { enabled: true, currencies: ['EUR', 'TND'], displayMode: 'compact' },
    rates: { updatedAt: Date.UTC(2026, 11, 17, 9), providerUpdatedAt: Date.UTC(2026, 11, 17), source: 'open.er-api.com' },
    browser: 'Chrome 143',
    locale: 'tr',
  });
  assert.match(report, /^Convertili 2\.2\.0 page report$/m);
  assert.match(report, /^Page: https:\/\/www\.trendyol\.com\/sr$/m);
  assert.match(report, /^Price elements matched: 36$/m);
  assert.match(report, /^Conversions shown: 0$/m);
  assert.match(report, /^Rates: published 2026-12-17T00:00:00Z, checked 2026-12-17T09:00:00Z, open\.er-api\.com$/m);
  assert.doesNotMatch(report, /private/);
});

test('a page where Convertili is not running still produces a useful report', () => {
  const report = buildReport({
    version: '2.2.0', url: 'https://example.com/', status: null,
    settings: { enabled: false, currencies: ['EUR'], displayMode: 'full' },
    rates: { source: '' }, browser: 'unknown', locale: 'en',
  });
  assert.match(report, /^Site: not running$/m);
  assert.match(report, /^Conversion: off · EUR · full cards$/m);
  assert.match(report, /^Price elements matched: n\/a$/m);
});

test('browserName reports Chrome or Edge with the major version', () => {
  assert.equal(browserName('Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36'), 'Chrome 143');
  assert.equal(browserName('Mozilla/5.0 Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0'), 'Edge 143');
  assert.equal(browserName(''), 'unknown');
});
