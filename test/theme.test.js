import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { isDarkSurface, parseColor, relativeLuminance } from '../src/content/theme.js';

test('parseColor reads computed rgb() and rgba() values', () => {
  assert.deepEqual(parseColor('rgb(17, 17, 17)'), [17, 17, 17, 1]);
  assert.deepEqual(parseColor('rgba(0, 0, 0, 0)'), [0, 0, 0, 0]);
  assert.deepEqual(parseColor('rgb(10 20 30 / 0.5)'), [10, 20, 30, 0.5]);
  assert.equal(parseColor(''), null);
  assert.equal(parseColor('transparent'), null);
});

test('relativeLuminance matches the WCAG endpoints', () => {
  assert.equal(relativeLuminance([0, 0, 0]), 0);
  assert.equal(relativeLuminance([255, 255, 255]), 1);
});

test('isDarkSurface uses the nearest opaque background and caches ancestors', () => {
  const { window } = new JSDOM(`<body style="background: #fff">
    <section id="dark" style="background: #121212"><div><span id="a">1 TL</span></div></section>
    <section id="tint" style="background: rgba(0, 0, 0, 0.2)"><span id="b">2 TL</span></section>
    <span id="c">3 TL</span>
  </body>`);
  const { document } = window;
  const cache = new Map();
  assert.equal(isDarkSurface(document.getElementById('a'), cache), true);
  assert.equal(cache.get(document.getElementById('dark')), true);
  // A mostly transparent tint shows the white page through it.
  assert.equal(isDarkSurface(document.getElementById('b'), cache), false);
  assert.equal(isDarkSurface(document.getElementById('c'), cache), false);

  const bare = new JSDOM('<span id="x">1 TL</span>').window.document;
  assert.equal(isDarkSurface(bare.getElementById('x')), false, 'no background counts as light');
});
