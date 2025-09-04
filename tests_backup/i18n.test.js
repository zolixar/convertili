const { tstr, announce } = require('../dist/src/i18n');

describe('i18n tstr()', () => {
  test('returns English strings and formats params', () => {
    expect(tstr('en', 'refreshing')).toBe('🔄 Refreshing...');
    expect(tstr('en', 'providerMovedTo', { pos: 2 })).toBe('Provider moved to position 2');
    expect(tstr('en', 'providersCount', { count: 3 })).toBe('3 providers configured');
  });

  test('returns Turkish strings and formats params', () => {
    expect(tstr('tr', 'refreshing')).toBe('🔄 Yenileniyor...');
    expect(tstr('tr', 'providerMovedTo', { pos: 1 })).toBe('Sağlayıcı 1 konumuna taşındı');
    expect(tstr('tr', 'providersCount', { count: 5 })).toBe('5 sağlayıcı yapılandırıldı');
  });

  test('falls back to English when missing', () => {
    expect(tstr('xx', 'refreshing')).toBe('🔄 Refreshing...');
  });
});

describe('announce()', () => {
  test('writes localized announcement text to announcer element', (done) => {
    document.body.innerHTML = '<div id="ann"></div>';
    const ann = document.getElementById('ann');
    announce(ann, 'en', { key: 'providerMovedTo', params: { pos: 4 } });
    // Wait slightly longer than the announce timeout
    setTimeout(() => {
      expect(ann.textContent).toBe('Provider moved to position 4');
      done();
    }, 20);
  });

  test('accepts raw string messages', (done) => {
    document.body.innerHTML = '<div id="ann2"></div>';
    const ann = document.getElementById('ann2');
    announce(ann, 'en', 'Custom message');
    setTimeout(() => {
      expect(ann.textContent).toBe('Custom message');
      done();
    }, 20);
  });
});
