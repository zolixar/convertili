import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DICTIONARIES,
  SUPPORTED_LOCALES,
  createTranslator,
  resolveLocale,
} from '../src/shared/i18n.js';

test('all supported locales contain the English key set', () => {
  const keys = Object.keys(DICTIONARIES.en).sort();

  for (const locale of SUPPORTED_LOCALES) {
    assert.deepEqual(
      Object.keys(DICTIONARIES[locale]).sort(),
      keys,
      `locale ${locale} has missing or extra keys`,
    );
  }
});

test('resolveLocale handles regional and unsupported languages', () => {
  assert.equal(resolveLocale('tr-TR'), 'tr');
  assert.equal(resolveLocale('fr_CA'), 'fr');
  assert.equal(resolveLocale('ar-EG'), 'ar');
  assert.equal(resolveLocale('de-DE'), 'en');
  assert.equal(resolveLocale(undefined), 'en');
});

test('translator interpolates variables and falls back to English', () => {
  const en = createTranslator('en');
  assert.equal(en.t('sites.active', { site: 'Trendyol' }), 'Active on Trendyol');
  assert.equal(en.t('missing.key'), 'missing.key');
  assert.equal(en.t('conversion.copyAnnounce', { prices: '2.50 EUR' }), 'Copied 2.50 EUR');

  const tr = createTranslator('tr-TR');
  assert.equal(tr.locale, 'tr');
  assert.equal(tr.t('sites.active', { site: 'Trendyol' }), 'Trendyol üzerinde etkin');
  assert.equal(tr.t('conversion.copied'), '✓ Kopyalandı');
});

test('French and Arabic strings are present and Arabic is RTL', () => {
  const fr = createTranslator('fr');
  assert.equal(fr.rtl, false);
  assert.match(fr.t('currencies.heading'), /Devises/);

  const ar = createTranslator('ar');
  assert.equal(ar.rtl, true);
  assert.equal(ar.t('rates.refresh'), 'تحديث');
  assert.equal(ar.t('conversion.copied'), '✓ تم النسخ');
});

test('unknown locale falls back to English', () => {
  const translator = createTranslator('de-DE');
  assert.equal(translator.locale, 'en');
  assert.equal(translator.rtl, false);
});
