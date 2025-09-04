const { parseTurkishPrice } = require('../dist/content');

test('parses Turkish formatted price 1.234,56 ₺', () => {
  expect(parseTurkishPrice('1.234,56 ₺')).toBeCloseTo(1234.56, 2);
});

test('parses English formatted price 1,234.56 ₺', () => {
  expect(parseTurkishPrice('1,234.56 ₺')).toBeCloseTo(1234.56, 2);
});

test('parses simple integer 1000 TL', () => {
  expect(parseTurkishPrice('1000 TL')).toBe(1000);
});
