// Simple Convertili Content Script
console.log('Convertili: Simple converter loading...');

class SimpleCurrencyConverter {
  constructor() {
    this.exchangeRates = { EUR: 32.50, USD: 29.80, TND: 9.65 };
    this.targetCurrencies = ['EUR', 'USD', 'TND'];
    this.isEnabled = true;
    this.processedElements = new WeakSet();
    this.pricePattern = /(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)\s*[₺TL]/g;
    this.init();
  }

  async init() {
    await this.loadSettings();
    if (this.isEnabled) this.startConversion();
  }

  async loadSettings() {
    try {
      const settings = await chrome.storage.sync.get(['convertili_enabled', 'convertili_currencies']);
      this.isEnabled = settings.convertili_enabled !== false;
      this.targetCurrencies = settings.convertili_currencies || ['EUR', 'USD', 'TND'];
      
      // Load exchange rates
      await this.loadExchangeRates();
    } catch (error) {
      console.error('Convertili: Error loading settings:', error);
    }
  }

  async loadExchangeRates() {
    try {
      // Try to get cached rates first
      const cached = await chrome.storage.local.get(['convertili_rates', 'convertili_cache_time']);
      const now = Date.now();
      
      if (cached.convertili_rates && cached.convertili_cache_time && 
          (now - cached.convertili_cache_time) < 3600000) { // 1 hour cache
        this.exchangeRates = cached.convertili_rates;
        return;
      }

      // Fetch new rates
      const response = await fetch('https://api.exchangerate-api.com/v4/latest/TRY');
      if (response.ok) {
        const data = await response.json();
        this.exchangeRates = {
          EUR: 1 / data.rates.EUR,
          USD: 1 / data.rates.USD,
          TND: 1 / data.rates.TND
        };
        
        // Cache the rates
        await chrome.storage.local.set({
          convertili_rates: this.exchangeRates,
          convertili_cache_time: now
        });
      }
    } catch (error) {
      console.error('Convertili: Error loading exchange rates:', error);
      // Keep default rates if API fails
    }
  }

  startConversion() {
    this.scanAndConvert();
    const observer = new MutationObserver(() => this.scanAndConvert());
    observer.observe(document.body, { childList: true, subtree: true });
  }

  scanAndConvert() {
    const textNodes = this.getTextNodes();
    textNodes.forEach(node => {
      if (this.processedElements.has(node)) return;
      const originalText = node.textContent;
      const convertedText = originalText.replace(this.pricePattern, (match) => {
        const price = this.parsePrice(match);
        return this.createConversionDisplay(match, price);
      });
      if (convertedText !== originalText) {
        node.parentNode.innerHTML = node.parentNode.innerHTML.replace(originalText, convertedText);
        this.processedElements.add(node);
      }
    });
  }

  getTextNodes() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    const textNodes = [];
    let node;
    while (node = walker.nextNode()) {
      if (node.textContent.trim() && !node.parentNode.classList.contains('convertili-conversion')) {
        textNodes.push(node);
      }
    }
    return textNodes;
  }

  parsePrice(priceText) {
    const cleanText = priceText.replace(/[₺TL\s]/g, '');
    const parts = cleanText.split(',');
    if (parts.length === 2) {
      return parseFloat(parts[0].replace(/\./g, '') + '.' + parts[1]);
    }
    return parseFloat(parts[0].replace(/\./g, ''));
  }

  createConversionDisplay(originalPrice, price) {
    const conversions = this.targetCurrencies.map(currency => {
      const convertedAmount = price / this.exchangeRates[currency];
      return convertedAmount.toFixed(2) + ' ' + currency;
    }).join(' | ');
    return originalPrice + ' <span class="convertili-conversion">' + conversions + '</span>';
  }
}

// Initialize
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new SimpleCurrencyConverter());
} else {
  new SimpleCurrencyConverter();
}

// Listen for settings changes
chrome.runtime.onMessage.addListener((message) => {
  if (message.action === 'toggleChanged' || message.type === 'APPLY_SETTINGS') {
    window.location.reload();
  }
});
