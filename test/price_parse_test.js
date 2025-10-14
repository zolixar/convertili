// Lightweight test harness for Convertili parsing/validation logic
// This script is Node-only and does not load the extension file or browser APIs.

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

const tests = [
  '49.999 TL',
  '49\u00A0999 TL', // NBSP
  '49\u202F999 TL', // narrow no-break
  '599,00 TL',
  '439 TL',
  '1.234,50 TL',
  '6.221',
  '6221 TL'
];

for (const t of tests) {
  const parsed = normalizeAndParsePrice(t);
  const skip = shouldSkipTextFast(t);
  const validFormat = isValidPriceFormat(t);
  console.log(JSON.stringify({ input: t, parsed, skip, validFormat }));
}
