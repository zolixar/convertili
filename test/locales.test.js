import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DICTIONARIES } from '../src/shared/i18n.js';
import { MANIFEST_MESSAGES, chromeMessages } from '../scripts/locales.mjs';

const manifest = JSON.parse(readFileSync(new URL('../src/manifest.json', import.meta.url), 'utf8'));

test('every locale produces Chrome messages within store limits', () => {
  const messages = chromeMessages(DICTIONARIES);
  assert.deepEqual(Object.keys(messages).sort(), ['ar', 'en', 'fr', 'tr']);
  for (const [locale, entries] of Object.entries(messages)) {
    assert.deepEqual(Object.keys(entries).sort(), Object.values(MANIFEST_MESSAGES).sort(), locale);
    assert.ok(entries.extDescription.message.length <= 132, `${locale} description too long`);
  }
  assert.equal(messages.tr.actionTitle.message, 'Convertili ayarları');
});

test('manifest.json uses only messages that are generated', () => {
  const used = [...JSON.stringify(manifest).matchAll(/__MSG_(\w+)__/g)].map((match) => match[1]);
  assert.ok(used.includes('extName') && used.includes('extDescription'));
  for (const name of used) assert.ok(Object.values(MANIFEST_MESSAGES).includes(name), name);
  assert.ok(manifest.default_locale in DICTIONARIES);
});

test('a missing or overlong manifest string fails the build', () => {
  assert.throws(() => chromeMessages({ en: {} }), /missing manifest\.name/);
  const long = Object.fromEntries(Object.keys(MANIFEST_MESSAGES).map((key) => [key, 'x']));
  long['manifest.description'] = 'x'.repeat(133);
  assert.throws(() => chromeMessages({ en: long }), /Chrome allows 132/);
});
