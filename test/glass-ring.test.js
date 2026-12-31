import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { RATE_PROVIDER_STALE_MS, RATE_STALE_MS } from '../src/shared/constants.js';
import { createGlassRing } from '../src/shared/glass-ring.js';
import { formatShortAge, freshnessLeft } from '../src/shared/rates.js';

test('the ring fills with its share, empties at nothing and stays out of the way of screen readers', () => {
  const { document } = new JSDOM('').window;
  const { element, set } = createGlassRing(document, { size: 112, stroke: 13 });
  const rest = () => Number(element.style.getPropertyValue('--_rest'));

  assert.equal(element.getAttribute('aria-hidden'), 'true');
  assert.equal(element.hasAttribute('data-empty'), true);
  set(1);
  assert.equal(element.hasAttribute('data-empty'), false);
  // The round ends meet at the top instead of overlapping.
  assert.ok(rest() > 0 && rest() < 10, String(rest()));
  const full = rest();
  set(0.5, 'warning');
  assert.ok(Math.abs(rest() - full - 50) < 0.1);
  assert.equal(element.dataset.tone, 'warning');
  set(NaN);
  assert.equal(element.hasAttribute('data-empty'), true);
});

test('two rings on a page never share a gradient', () => {
  const { document } = new JSDOM('').window;
  const ids = [1, 2].flatMap(() =>
    [...createGlassRing(document, { size: 34, stroke: 4 }).element.querySelectorAll('[id]')].map((node) => node.id));
  assert.equal(new Set(ids).size, ids.length);
});

test('freshness runs from just published to stale, whichever clock runs out first', () => {
  const now = Date.now();
  const left = (checked, published) => freshnessLeft(
    { rates: {}, source: '', updatedAt: now - checked, providerUpdatedAt: now - published }, now,
  );
  assert.equal(left(0, 0), 1);
  assert.equal(left(0, RATE_PROVIDER_STALE_MS / 4), 0.75);
  assert.equal(left(RATE_STALE_MS / 2, 0), 0.5);
  assert.equal(left(0, RATE_PROVIDER_STALE_MS * 2), 0);
  assert.equal(freshnessLeft({ rates: {}, source: '' }, now), 0);
});

test('a short age fits in the hub of a ring', () => {
  const now = Date.now();
  const age = (minutes, locale) => formatShortAge(now - minutes * 60_000, now, locale);
  assert.deepEqual([age(5), age(130), age(60 * 50)], ['5m', '2h', '2d']);
  assert.ok(age(130, 'tr-TR').length <= 5);
  assert.equal(formatShortAge(undefined, now), '');
});
