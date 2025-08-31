// Lightweight parser utilities extracted for unit testing
function parseTurkishPrice(priceText) {
  if (!priceText || typeof priceText !== 'string') return null;
  let cleanText = priceText.replace(/[₺TLTürk Lirası<>]/gi, '').trim();

  if (cleanText.includes(',') && cleanText.includes('.')) {
    const lastDotIndex = cleanText.lastIndexOf('.');
    const lastCommaIndex = cleanText.lastIndexOf(',');
    if (lastCommaIndex > lastDotIndex) {
      cleanText = cleanText.replace(/\./g, '').replace(',', '.');
    } else {
      cleanText = cleanText.replace(/,/g, '');
    }
  } else if (cleanText.includes(',')) {
    const parts = cleanText.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      cleanText = cleanText.replace(',', '.');
    } else {
      cleanText = cleanText.replace(/,/g, '');
    }
  } else if (cleanText.includes('.')) {
    const parts = cleanText.split('.');
    if (!(parts.length === 2 && parts[1].length <= 2)) {
      cleanText = cleanText.replace(/\./g, '');
    }
  }

  const price = parseFloat(cleanText);
  return isNaN(price) ? null : price;
}

module.exports = { parseTurkishPrice };
