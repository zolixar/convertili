// Lightweight test harness for Convertili parsing/validation logic
// Run with: npm test

const assert = require('assert');

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m'
};

let passCount = 0;
let failCount = 0;

function test(description, fn) {
  try {
    fn();
    passCount++;
    console.log(`${colors.green}✓${colors.reset} ${colors.gray}${description}${colors.reset}`);
  } catch (error) {
    failCount++;
    console.log(`${colors.red}✗${colors.reset} ${description}`);
    console.log(`  ${colors.red}${error.message}${colors.reset}`);
  }
}

function assertEquals(actual, expected, message) {
  assert.strictEqual(actual, expected, message || `Expected ${expected}, got ${actual}`);
}

function assertAlmostEqual(actual, expected, tolerance = 0.01, message) {
  const diff = Math.abs(actual - expected);
  assert.ok(
    diff <= tolerance,
    message || `Expected ${expected} ± ${tolerance}, got ${actual} (diff: ${diff})`
  );
}

function normalizeAndParsePrice(priceText) {
  // Emulate the parsePrice normalization and parsing from dist/content.js
  let cleanText = priceText.replace(/<[^>]*>/g, '').trim();
  cleanText = cleanText.replace(/[\u00A0\u202F\u2007\u2009]/g, ' ');
  cleanText = cleanText.replace(/[₺TLTND\s]/gi, '').trim();

  // Case 1: mixed dots and commas
  if (cleanText.includes('.') && cleanText.includes(',')) {
    const commaIndex = cleanText.lastIndexOf(',');
    const beforeComma = cleanText.substring(0, commaIndex);
    const afterComma = cleanText.substring(commaIndex + 1);
    if (afterComma.length <= 2) {
      const integerPart = beforeComma.replace(/\./g, '');
      const result = parseFloat(integerPart + '.' + afterComma);
      return result;
    }
  }

  if (cleanText.includes(',')) {
    const commaIndex = cleanText.indexOf(',');
    const beforeComma = cleanText.substring(0, commaIndex);
    const afterComma = cleanText.substring(commaIndex + 1);
    if (afterComma.length === 2 && beforeComma.length <= 3 && !beforeComma.includes('.')) {
      return parseFloat(beforeComma + '.' + afterComma);
    } else {
      return parseFloat(cleanText.replace(/,/g, ''));
    }
  }

  if (cleanText.includes('.')) {
    return parseFloat(cleanText.replace(/\./g, ''));
  }

  return parseFloat(cleanText);
}

function shouldSkipTextFast(text) {
  if (text.length < 3 || text.length > 200) return true;

  if (text.includes('TL/') || text.includes('₺/') || text.includes('/lt') || text.includes('/kg')) return true;

  let cleanText = text.replace(/[\u00A0\u202F\u2007\u2009]/g, ' ');
  cleanText = cleanText.replace(/[₺TL\s]/gi, '').trim();
  const numericCandidate = cleanText.replace(/[\.\u00A0\u202F\u2007\u2009]/g, '').replace(/,/g, '.');
  if (numericCandidate.length <= 5 && !cleanText.includes(',') && parseFloat(numericCandidate) < 100) {
    return true;
  }

  const lowerText = text.toLowerCase();
  if (lowerText.includes('taksit') || lowerText.includes('aylık')) return true;

  return false;
}

function isValidPriceFormat(priceText) {
  const cleanPrice = priceText.replace(/[₺TL\s]/gi, '');
  if (cleanPrice.includes('.') || cleanPrice.includes(',')) return true;
  const num = parseInt(cleanPrice);
  return !isNaN(num) && num >= 1;
}

// ========== TEST SUITES ==========

console.log(`\n${colors.cyan}Running Convertili Price Parser Tests${colors.reset}\n`);

// Test Suite 1: Price Parsing
console.log(`${colors.yellow}Price Parsing Tests:${colors.reset}`);

test('Parse large price with dots as thousand separators', () => {
  assertEquals(normalizeAndParsePrice('49.999 TL'), 49999);
});

test('Parse price with NBSP (non-breaking space)', () => {
  assertEquals(normalizeAndParsePrice('49\u00A0999 TL'), 49999);
});

test('Parse price with narrow no-break space', () => {
  assertEquals(normalizeAndParsePrice('49\u202F999 TL'), 49999);
});

test('Parse price with comma decimal separator', () => {
  assertAlmostEqual(normalizeAndParsePrice('599,00 TL'), 599.00);
});

test('Parse simple price without separators', () => {
  assertEquals(normalizeAndParsePrice('439 TL'), 439);
});

test('Parse price with mixed dots and comma (1.234,50)', () => {
  assertAlmostEqual(normalizeAndParsePrice('1.234,50 TL'), 1234.50);
});

test('Parse price without TL suffix', () => {
  assertEquals(normalizeAndParsePrice('6.221'), 6221);
});

test('Parse price with space before TL', () => {
  assertEquals(normalizeAndParsePrice('6221 TL'), 6221);
});

test('Parse very large price (1.044,90)', () => {
  assertAlmostEqual(normalizeAndParsePrice('1.044,90 TL'), 1044.90);
});

test('Parse price with TND currency', () => {
  assertAlmostEqual(normalizeAndParsePrice('123,45 TND'), 123.45);
});

test('Parse price with Turkish lira symbol (₺)', () => {
  assertEquals(normalizeAndParsePrice('999₺'), 999);
});

test('Parse price with HTML tags', () => {
  assertEquals(normalizeAndParsePrice('<span>1.234</span> TL'), 1234);
});

// Test Suite 2: Skip Logic
console.log(`\n${colors.yellow}Skip Logic Tests:${colors.reset}`);

test('Skip text that is too short', () => {
  assertEquals(shouldSkipTextFast('12'), true);
});

test('Skip text that is too long', () => {
  const longText = 'A'.repeat(201) + ' TL';
  assertEquals(shouldSkipTextFast(longText), true);
});

test('Skip unit prices (TL/kg)', () => {
  assertEquals(shouldSkipTextFast('12 TL/kg'), true);
});

test('Skip unit prices (TL/lt)', () => {
  assertEquals(shouldSkipTextFast('15 TL/lt'), true);
});

test('Skip unit prices with lira symbol', () => {
  assertEquals(shouldSkipTextFast('10 ₺/kg'), true);
});

test('Skip installment text (taksit)', () => {
  assertEquals(shouldSkipTextFast('12 taksit'), true);
});

test('Skip monthly payment text (aylık)', () => {
  assertEquals(shouldSkipTextFast('50 TL aylık'), true);
});

test('Skip small numbers without formatting (ratings)', () => {
  assertEquals(shouldSkipTextFast('4.5'), true);
});

test('Do not skip valid large prices', () => {
  assertEquals(shouldSkipTextFast('1.234,50 TL'), false);
});

test('Do not skip valid medium prices', () => {
  assertEquals(shouldSkipTextFast('599,00 TL'), false);
});

test('Do not skip valid simple prices', () => {
  assertEquals(shouldSkipTextFast('439 TL'), false);
});

// Test Suite 3: Format Validation
console.log(`\n${colors.yellow}Format Validation Tests:${colors.reset}`);

test('Validate price with dot separator', () => {
  assertEquals(isValidPriceFormat('1.234 TL'), true);
});

test('Validate price with comma separator', () => {
  assertEquals(isValidPriceFormat('599,00 TL'), true);
});

test('Validate simple integer price', () => {
  assertEquals(isValidPriceFormat('439 TL'), true);
});

test('Validate price without TL', () => {
  assertEquals(isValidPriceFormat('1.234'), true);
});

test('Validate price with TND', () => {
  assertEquals(isValidPriceFormat('123,45 TND'), true);
});

test('Reject zero prices', () => {
  assertEquals(isValidPriceFormat('0 TL'), false);
});

test('Reject negative prices (if cleaned to valid number)', () => {
  // This is a parser limitation - it doesn't handle negatives
  // Just ensuring current behavior is consistent
  const result = isValidPriceFormat('-50 TL');
  // Clean price removes TL and spaces, leaving '-50'
  // parseInt('-50') = -50, which fails >= 1 check
  assertEquals(result, false);
});

// Test Suite 4: Edge Cases
console.log(`\n${colors.yellow}Edge Case Tests:${colors.reset}`);

test('Handle empty string', () => {
  const result = normalizeAndParsePrice('');
  assertEquals(isNaN(result), true);
});

test('Handle whitespace only', () => {
  const result = normalizeAndParsePrice('   ');
  assertEquals(isNaN(result), true);
});

test('Handle multiple spaces between number and currency', () => {
  assertEquals(normalizeAndParsePrice('599    TL'), 599);
});

test('Handle price with leading zeros', () => {
  assertEquals(normalizeAndParsePrice('0599 TL'), 599);
});

test('Handle very large price (millions)', () => {
  assertEquals(normalizeAndParsePrice('1.234.567 TL'), 1234567);
});

test('Handle decimal-only price (0,50)', () => {
  assertAlmostEqual(normalizeAndParsePrice('0,50 TL'), 0.50);
});

// Test Suite 5: Multi-price container detection
console.log(`\n${colors.yellow}Multi-Price Container Tests:${colors.reset}`);

test('Detect multi-price text (concatenated selling + discount)', () => {
  const text = '112,84 TL119,30 TL';
  const tlMatches = text.match(/(?:TL|₺)/gi);
  assertEquals(tlMatches.length > 1, true); // Should be rejected
});

test('Detect multi-price text with spaces', () => {
  const text = '112,84 TL 119,30 TL';
  const tlMatches = text.match(/(?:TL|₺)/gi);
  assertEquals(tlMatches.length > 1, true);
});

test('Single price passes multi-price check', () => {
  const text = '112,84 TL';
  const tlMatches = text.match(/(?:TL|₺)/gi);
  assertEquals(tlMatches.length === 1, true);
});

test('Single price with lira symbol passes check', () => {
  const text = '112,84 ₺';
  const tlMatches = text.match(/(?:TL|₺)/gi);
  assertEquals(tlMatches.length === 1, true);
});

test('Concatenated prices parse to absurd number (the bug)', () => {
  // This demonstrates the bug: "112,84 TL119,30 TL" with TL stripped 
  // becomes "112,84119,30" = 1128411930 — a billion instead of 112.84
  const parsed = normalizeAndParsePrice('112,84 TL119,30 TL');
  // The parsed value would be wildly wrong (over a billion)
  assertEquals(parsed > 1000000, true);
});

// ========== TEST SUMMARY ==========

console.log(`\n${colors.cyan}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${colors.reset}`);
if (failCount === 0) {
  console.log(`${colors.green}✓ All ${passCount} tests passed!${colors.reset}\n`);
  process.exit(0);
} else {
  console.log(`${colors.red}✗ ${failCount} test(s) failed${colors.reset}`);
  console.log(`${colors.green}✓ ${passCount} test(s) passed${colors.reset}\n`);
  process.exit(1);
}