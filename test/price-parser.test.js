import test from 'node:test';
import assert from 'node:assert/strict';
import {
  amountTokens,
  extractPrice,
  parseAmountInput,
  parseAmountToken,
  shouldSkipPrice,
} from '../src/shared/price-parser.js';

test('extractPrice parses Turkish thousand separators and decimals', () => {
  assert.equal(extractPrice('1.299 TL'), 1299);
  assert.equal(extractPrice('29.999 TL'), 29999);
  assert.equal(extractPrice('1.234,50 TL'), 1234.5);
  assert.equal(extractPrice('1.234.567,89 TL'), 1234567.89);
  assert.equal(extractPrice('2.499,00 TL'), 2499);
  assert.equal(extractPrice('49 999 TL'), 49999);
  assert.equal(extractPrice('49\u00A0999 TL'), 49999);
  assert.equal(extractPrice('299,99 TL'), 299.99);
});

test('extractPrice accepts prefix currency symbols', () => {
  assert.equal(extractPrice('₺1.234,50'), 1234.5);
  assert.equal(extractPrice('TL 2.500'), 2500);
  assert.equal(extractPrice('TL2.500'), 2500);
  assert.equal(extractPrice('TRY 999,90'), 999.9);
  assert.equal(extractPrice('TRY999,90'), 999.9);
  assert.equal(extractPrice('1.234,50TL'), 1234.5);
  assert.equal(extractPrice('999TL'), 999);
  assert.equal(extractPrice('₺ 1.299'), 1299);
  assert.equal(extractPrice('1.234 tatlı'), null);
});

test('extractPrice supports dot decimals without treating them as thousands', () => {
  assert.equal(extractPrice('1.29 TL'), 1.29);
  assert.equal(extractPrice('1234.56 TL'), 1234.56);
  assert.equal(extractPrice('1,234.56 TL'), 1234.56);
  assert.equal(extractPrice('1.234.56 TL'), 1234.56);
});

test('extractPrice rejects multiple amounts instead of concatenating them', () => {
  assert.equal(extractPrice('1.234 TL 1.500 TL'), null);
  assert.equal(extractPrice('112,84 TL119,30 TL'), null);
  assert.equal(extractPrice('12 taksit 100 TL'), null);
  assert.equal(extractPrice('4.5'), null);
  assert.equal(extractPrice('0,50 TL'), null);
  assert.equal(extractPrice(''), null);
});

test('extractPrice rejects absurdly long text', () => {
  assert.equal(extractPrice(`${'1'.repeat(600)} TL`), null);
});

test('parseAmountInput supports manual conversion input', () => {
  assert.equal(parseAmountInput('1.234,50'), 1234.5);
  assert.equal(parseAmountInput('1,234.50'), 1234.5);
  assert.equal(parseAmountInput('₺1.299'), 1299);
  assert.equal(parseAmountInput('0,50'), 0.5);
  assert.equal(parseAmountInput('abc'), null);
  assert.equal(parseAmountInput('1.2.3'), null);
  assert.equal(parseAmountInput(''), null);
  // An amount in another currency is not a Turkish Lira amount.
  for (const text of ['$100', '100 €', '100 EUR', '100 usd', 'GBP 20']) assert.equal(parseAmountInput(text), null, text);
  // "TOP" is also the code for the Tongan paʻanga; an explicit TL wins.
  assert.equal(parseAmountInput('TOP 100 TL'), 100);
});

test('parseAmountToken handles comma and space groupings', () => {
  assert.equal(parseAmountToken('12,345'), 12345);
  assert.equal(parseAmountToken('12,34'), 12.34);
  assert.equal(parseAmountToken('1,234,567'), 1234567);
  assert.equal(parseAmountToken('1 234'), 1234);
  assert.equal(parseAmountToken('1.234'), 1234);
  assert.equal(parseAmountToken('1.29'), 1.29);
  assert.equal(parseAmountToken('0.500'), 0.5);
  assert.equal(parseAmountToken('0,500'), 0.5);
});

test('amountTokens finds one token in a normal price', () => {
  assert.deepEqual(amountTokens('KDV dahil 1.234,50 TL'), ['1.234,50']);
  assert.deepEqual(amountTokens('1.234 TL 1.500 TL'), ['1.234', '1.500']);
});

test('shouldSkipPrice filters installments and unit prices', () => {
  assert.equal(shouldSkipPrice('12 taksit x 100 TL'), true);
  assert.equal(shouldSkipPrice('1.200 TL taksitli'), true);
  assert.equal(shouldSkipPrice('500 TL peşinat'), true);
  assert.equal(shouldSkipPrice('1.234 TL / kg'), true);
  assert.equal(shouldSkipPrice('15.000 TL / m²'), true);
  assert.equal(shouldSkipPrice('100 TRY / kg'), true);
  assert.equal(shouldSkipPrice('2.000 TL / lt'), true);
  assert.equal(shouldSkipPrice('15.000 TL aylık'), true);
  assert.equal(shouldSkipPrice('299,99 TL'), false);
  assert.equal(shouldSkipPrice('Kargo 39,90 TL'), false);
  assert.equal(shouldSkipPrice('100 TL ayakkabı'), false);
});

test('a discount badge beside a price is not part of the price', () => {
  assert.equal(extractPrice('%20 1.299 TL'), 1299);
  assert.equal(extractPrice('1.299 TL %20'), 1299);
  assert.equal(extractPrice('%20 indirim 849,90 TL'), 849.9);
  assert.equal(extractPrice('20% 1.299,00 TL'), 1299);
  assert.equal(extractPrice("Sepette %100'e varan 50 TL"), 50);
  // Glued together, the two cannot be told apart, so there is no conversion.
  for (const text of ['%201.299 TL', '20%1.299,00 TL', '% 20 1.299 TL', '20 % 50 TL']) {
    assert.equal(extractPrice(text), null, text);
  }
});

test('numbers that run into each other are rejected, not merged', () => {
  for (const text of ['1.499,001.299,00 TL', '2 1.299 TL', '4,5 1.299 TL', '1. 299 TL', '12 34 TL']) {
    assert.equal(extractPrice(text), null, text);
  }
  // Real groupings, including decimals in their own element, still parse.
  assert.equal(extractPrice('1.299 ,90 TL'), 1299.9);
  assert.equal(extractPrice('1 299,90 TL'), 1299.9);
  assert.equal(extractPrice('1 234 567 TL'), 1234567);
  assert.equal(extractPrice('1,234,567.89 TL'), 1234567.89);
});

test('the English word "try" is not a currency', () => {
  assert.equal(extractPrice('Try 30 days free'), null);
  assert.equal(extractPrice('try 7 days'), null);
  assert.equal(extractPrice('100 TRY'), 100);
  assert.equal(extractPrice('100 tl'), 100);
  // Typed amounts are always lira, however the code is written.
  assert.equal(parseAmountInput('100 try'), 100);
});
