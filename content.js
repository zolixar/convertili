/**
 * Convertili - Turkish Lira Price Converter
 * Content script for detecting and converting TRY prices to multiple currencies
 */

class CurrencyConverter {
  constructor() {
    this.exchangeRates = {};
    this.targetCurrencies = ['EUR', 'TND', 'USD'];
    this.apiUrl = 'https://api.exchangerate-api.com/v4/latest/TRY';
    this.cacheKey = 'convertili_rates';
    this.cacheTimeKey = 'convertili_cache_time';
    this.cacheTimeout = 3600000; // 1 hour in milliseconds
    this.processedElements = new WeakSet();
    
    // Turkish price patterns
    this.pricePatterns = [
      /(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)\s*[₺]/g, // 1.234,56 ₺
      /[₺]\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)/g, // ₺ 1.234,56
      /(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)\s*TL/gi, // 1.234,56 TL
      /(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)\s*Türk\s*Lirası/gi // 1.234,56 Türk Lirası
    ];
    
    this.init();
  }
  async init() {
    try {
      await this.loadExchangeRates();
      this.scanAndConvertPrices();
      this.setupMutationObserver();
    } catch (error) {
      console.error('Convertili initialization failed:', error);
    }
  }

  async loadExchangeRates() {
    try {
      // Check cache first
      const cached = await this.getCachedRates();
      if (cached && this.isCacheValid(cached.timestamp)) {
        this.exchangeRates = cached.rates;
        return;
      }

      // Fetch fresh rates
      const response = await fetch(this.apiUrl);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      
      // Extract only the currencies we need
      const relevantRates = {};
      this.targetCurrencies.forEach(currency => {
        if (data.rates[currency]) {
          relevantRates[currency] = data.rates[currency];
        }
      });

      this.exchangeRates = relevantRates;
      
      // Cache the rates
      await this.cacheRates(relevantRates);
      
    } catch (error) {
      console.warn('Failed to fetch exchange rates:', error);
      
      // Fallback to cached rates if available
      const cached = await this.getCachedRates();
      if (cached) {
        this.exchangeRates = cached.rates;
        console.log('Using cached exchange rates');
      } else {
        // Fallback rates (approximate)
        this.exchangeRates = {
          'EUR': 0.029,
          'TND': 0.094,
          'USD': 0.030
        };
        console.warn('Using fallback exchange rates');
      }
    }
  }

  async getCachedRates() {
    return new Promise((resolve) => {
      chrome.storage.local.get([this.cacheKey, this.cacheTimeKey], (result) => {
        if (result[this.cacheKey] && result[this.cacheTimeKey]) {
          resolve({
            rates: result[this.cacheKey],
            timestamp: result[this.cacheTimeKey]
          });
        } else {
          resolve(null);
        }
      });
    });
  }

  async cacheRates(rates) {
    const timestamp = Date.now();
    chrome.storage.local.set({
      [this.cacheKey]: rates,
      [this.cacheTimeKey]: timestamp
    });
  }

  isCacheValid(timestamp) {
    return Date.now() - timestamp < this.cacheTimeout;
  }
  parseTurkishPrice(priceText) {
    // Remove currency symbols and clean text
    let cleanText = priceText.replace(/[₺TLTürk Lirası]/gi, '').trim();
    
    // Handle Turkish number format: 1.234,56 (dot for thousands, comma for decimal)
    if (cleanText.includes(',') && cleanText.includes('.')) {
      // Format: 1.234,56
      cleanText = cleanText.replace(/\./g, '').replace(',', '.');
    } else if (cleanText.includes(',')) {
      // Format: 1234,56
      cleanText = cleanText.replace(',', '.');
    }
    // If only dots, assume it's thousands separator: 1.234
    else if (cleanText.split('.').length > 2 || (cleanText.includes('.') && cleanText.split('.')[1].length === 3)) {
      cleanText = cleanText.replace(/\./g, '');
    }

    const price = parseFloat(cleanText);
    return isNaN(price) ? null : price;
  }

  convertPrice(tryAmount) {
    const conversions = {};
    
    this.targetCurrencies.forEach(currency => {
      if (this.exchangeRates[currency]) {
        const convertedAmount = tryAmount * this.exchangeRates[currency];
        conversions[currency] = convertedAmount;
      }
    });

    return conversions;
  }

  formatCurrency(amount, currency) {
    const symbols = {
      'EUR': '€',
      'TND': 'د.ت',
      'USD': '$'
    };

    const formatted = amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

    return `${formatted} ${symbols[currency] || currency}`;
  }

  createConversionElement(conversions) {
    const container = document.createElement('span');
    container.className = 'convertili-conversion';
    
    const conversionTexts = Object.entries(conversions).map(([currency, amount]) => {
      return this.formatCurrency(amount, currency);
    });

    container.textContent = ` (≈ ${conversionTexts.join(' • ')})`;
    container.setAttribute('data-convertili', 'true');
    
    return container;
  }
  
  processTextNode(textNode) {
    if (!textNode.textContent || textNode.textContent.trim() === '') return;
    
    const parent = textNode.parentElement;
    if (!parent || this.processedElements.has(parent)) return;

    let foundPrices = false;
    let newContent = textNode.textContent;

    this.pricePatterns.forEach(pattern => {
      const matches = [...textNode.textContent.matchAll(pattern)];
      
      matches.forEach(match => {
        const fullMatch = match[0];
        const priceValue = this.parseTurkishPrice(match[1]);
        
        if (priceValue && priceValue > 0) {
          const conversions = this.convertPrice(priceValue);
          
          if (Object.keys(conversions).length > 0) {
            const conversionElement = this.createConversionElement(conversions);
            const conversionText = conversionElement.textContent;
            
            // Replace the price with price + conversion
            newContent = newContent.replace(fullMatch, fullMatch + conversionText);
            foundPrices = true;
          }
        }
      });
    });

    if (foundPrices) {
      // Create a new text node with the converted content
      const newTextNode = document.createTextNode(newContent);
      parent.replaceChild(newTextNode, textNode);
      this.processedElements.add(parent);
    }
  }

  scanAndConvertPrices() {
    // Use TreeWalker to find all text nodes
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          // Skip if already processed or if parent has conversion
          if (node.parentElement && 
              (this.processedElements.has(node.parentElement) ||
               node.parentElement.querySelector('[data-convertili]'))) {
            return NodeFilter.FILTER_REJECT;
          }
          
          // Check if text contains Turkish currency indicators
          const text = node.textContent;
          const hasTurkishCurrency = /[₺]|TL|Türk\s*Lirası/i.test(text);
          
          return hasTurkishCurrency ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
      }
    );

    const textNodes = [];
    let node;
    while (node = walker.nextNode()) {
      textNodes.push(node);
    }

    // Process all found text nodes
    textNodes.forEach(textNode => {
      this.processTextNode(textNode);
    });
  }

  setupMutationObserver() {
    const observer = new MutationObserver((mutations) => {
      let shouldScan = false;
      
      mutations.forEach(mutation => {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach(node => {
            if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) {
              // Check if the added content might contain prices
              const text = node.textContent || '';
              if (/[₺]|TL|Türk\s*Lirası|\d+/i.test(text)) {
                shouldScan = true;
              }
            }
          });
        } else if (mutation.type === 'characterData') {
          const text = mutation.target.textContent || '';
          if (/[₺]|TL|Türk\s*Lirası/i.test(text)) {
            shouldScan = true;
          }
        }
      });

      if (shouldScan) {
        // Debounce the scanning to avoid excessive processing
        clearTimeout(this.scanTimeout);
        this.scanTimeout = setTimeout(() => {
          this.scanAndConvertPrices();
        }, 100);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }
}

// Initialize the converter when the DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new CurrencyConverter();
  });
} else {
  new CurrencyConverter();
}
