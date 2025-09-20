// Test the new parsePrice logic with various Turkish number formats

const parsePrice = function(priceText) {
  const cleanText = priceText.replace(/[₺TL\sTND]/gi, '').replace(/<[^>]*>/g, '').trim();
  
  // Handle Turkish number formats correctly
  
  // Case 1: Mixed format with dots and commas (1.044,90)
  if (cleanText.includes('.') && cleanText.includes(',')) {
    // In Turkish format: dots are thousands separators, comma is decimal
    // 1.044,90 -> 1044.90
    const parts = cleanText.split(',');
    if (parts.length === 2) {
      const integerPart = parts[0].replace(/\./g, ''); // Remove dots (thousands separators)
      const decimalPart = parts[1];
      return parseFloat(integerPart + '.' + decimalPart);
    }
  }
  
  // Case 2: Only comma present
  if (cleanText.includes(',')) {
    const parts = cleanText.split(',');
    if (parts.length === 2) {
      // If the part after comma has exactly 2 digits AND the part before has 3 or fewer digits,
      // it's likely a decimal (like 123,45)
      // Otherwise, it's likely a thousands separator (like 29,999)
      if (parts[1].length === 2 && parts[0].length <= 3 && !parts[0].includes('.')) {
        // This is a decimal: 123,45 -> 123.45
        return parseFloat(parts[0] + '.' + parts[1]);
      } else {
        // This is a thousands separator: 29,999 -> 29999
        return parseFloat(cleanText.replace(/,/g, ''));
      }
    } else {
      // Multiple commas, treat as thousands separators
      return parseFloat(cleanText.replace(/,/g, ''));
    }
  }
  
  // Case 3: Only dots present (Turkish style thousands: 1.999.000)
  if (cleanText.includes('.')) {
    return parseFloat(cleanText.replace(/\./g, ''));
  }
  
  return parseFloat(cleanText);
};

console.log('Testing Turkish number parsing:');
console.log('29,999 TL ->', parsePrice('29,999 TL'), '(should be 29999)');
console.log('1,999 TL ->', parsePrice('1,999 TL'), '(should be 1999)');
console.log('123,45 TL ->', parsePrice('123,45 TL'), '(should be 123.45)');
console.log('99,99 TL ->', parsePrice('99,99 TL'), '(should be 99.99)');
console.log('1.999.000 TL ->', parsePrice('1.999.000 TL'), '(should be 1999000)');
console.log('500000 TL ->', parsePrice('500000 TL'), '(should be 500000)');
console.log('5,678 TL ->', parsePrice('5,678 TL'), '(should be 5678)');
console.log('12,34 TL ->', parsePrice('12,34 TL'), '(should be 12.34)');
console.log('1.044,90 TL ->', parsePrice('1.044,90 TL'), '(should be 1044.90)');
console.log('2.500,99 TL ->', parsePrice('2.500,99 TL'), '(should be 2500.99)');
console.log('15.999,00 TL ->', parsePrice('15.999,00 TL'), '(should be 15999)');