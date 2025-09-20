// Test the new parsePrice logic with various Turkish number formats

const parsePrice = function(priceText) {
  const cleanText = priceText.replace(/[₺TL\sTND]/gi, '').replace(/<[^>]*>/g, '').trim();
  
  if (cleanText.includes(',')) {
    const parts = cleanText.split(',');
    if (parts.length === 2) {
      if (parts[1].length === 2 && parts[0].length <= 3 && !parts[0].includes('.')) {
        return parseFloat(parts[0] + '.' + parts[1]);
      } else {
        return parseFloat(cleanText.replace(/,/g, ''));
      }
    } else {
      return parseFloat(cleanText.replace(/,/g, ''));
    }
  }
  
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