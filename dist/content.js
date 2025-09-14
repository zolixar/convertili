// Simple Convertili Content Script
console.log('Convertili: Simple converter loading...');

class SimpleCurrencyConverter {
  constructor() {
    // Default rates - will be replaced by API data
    this.exchangeRates = { EUR: 32.50, USD: 29.80, TND: 9.65 };
    this.targetCurrencies = ['EUR', 'USD', 'TND'];
    this.isEnabled = true;
    this.processedElements = new WeakSet();
    this.pricePattern = /(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)\s*[₺TL]/gi;
    this.init();
  }

  async init() {
    try {
      await this.loadSettings();
      if (this.isEnabled) {
        // Delay conversion start to allow page to load
        setTimeout(() => this.startConversion(), 1000);
      }
    } catch (error) {
      console.error('Convertili: Initialization error:', error);
    }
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

      // Fetch new rates asynchronously to avoid blocking page load
      this.fetchRatesAsync();
      
    } catch (error) {
      console.error('Convertili: Error loading exchange rates:', error);
      // Keep default rates if API fails
    }
  }

  async fetchRatesAsync() {
    try {
      // Use a timeout to prevent hanging
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
      
      const response = await fetch('https://api.exchangerate-api.com/v4/latest/TRY', {
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        const data = await response.json();
        this.exchangeRates = {
          EUR: parseFloat((1 / data.rates.EUR).toFixed(2)),
          USD: parseFloat((1 / data.rates.USD).toFixed(2)),
          TND: parseFloat((1 / data.rates.TND).toFixed(2))
        };
        
        // Cache the rates
        await chrome.storage.local.set({
          convertili_rates: this.exchangeRates,
          convertili_cache_time: Date.now()
        });
        
        console.log('Convertili: Fresh rates loaded:', this.exchangeRates);
      }
    } catch (error) {
      console.error('Convertili: Error fetching fresh rates:', error);
      // Continue with default/cached rates
    }
  }

  startConversion() {
    try {
      // Initial scan with delay
      setTimeout(() => this.scanAndConvert(), 500);
      
      // Throttled mutation observer to avoid performance issues
      let timeoutId = null;
      const observer = new MutationObserver(() => {
        if (timeoutId) clearTimeout(timeoutId);
        timeoutId = setTimeout(() => this.scanAndConvert(), 1000); // 1 second throttle
      });
      
      // Only observe if document.body exists
      if (document.body) {
        observer.observe(document.body, { 
          childList: true, 
          subtree: true,
          characterData: false, // Don't observe text changes
          attributes: false     // Don't observe attribute changes
        });
      }
    } catch (error) {
      console.error('Convertili: Error starting conversion:', error);
    }
  }

  scanAndConvert() {
    try {
      // Safety check
      if (!document.body || !this.isEnabled) return;
      
      const textNodes = this.getTextNodes();
      let processedCount = 0;
      
      textNodes.forEach(node => {
        try {
          if (this.processedElements.has(node)) return;
          
          const originalText = node.textContent;
          if (!originalText || originalText.length > 1000) return; // Skip very long text
          
          // Create a fresh regex to avoid state issues
          const priceRegex = /(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)\s*[₺TL]/gi;
          
          // Check if text contains Turkish prices
          if (!priceRegex.test(originalText)) return;
          
          // Reset regex and find all matches
          priceRegex.lastIndex = 0;
          const matches = [...originalText.matchAll(priceRegex)];
          if (matches.length === 0) return;
          
          console.log('Convertili: Found', matches.length, 'prices in text:', originalText.substring(0, 50));
          
          // Process the first price match only to avoid complications
          const match = matches[0];
          try {
            const priceText = match[0];
            const price = this.parsePrice(priceText);
            if (isNaN(price) || price <= 0) return;
            
            console.log('Convertili: Converting price:', priceText, '→', price);
            
            // Create conversion element
            const conversions = this.targetCurrencies.map(currency => {
              const convertedAmount = price / this.exchangeRates[currency];
              return convertedAmount.toFixed(2) + ' ' + currency;
            }).join(' | ');
            
            // Create and insert conversion span safely
            const parent = node.parentNode;
            if (!parent || !document.contains(parent)) return;
            
            // Check if conversion already exists
            let nextSibling = node.nextSibling;
            if (nextSibling && nextSibling.classList && nextSibling.classList.contains('convertili-conversion')) {
              return; // Already processed
            }
            
            const conversionSpan = document.createElement('span');
            conversionSpan.className = 'convertili-conversion';
            conversionSpan.textContent = ' (' + conversions + ')';
            
            // Insert safely
            try {
              if (node.nextSibling) {
                parent.insertBefore(conversionSpan, node.nextSibling);
              } else {
                parent.appendChild(conversionSpan);
              }
              processedCount++;
              console.log('Convertili: Successfully added conversion');
            } catch (insertError) {
              console.error('Convertili: Insert error:', insertError);
              return;
            }
            
          } catch (priceError) {
            console.error('Convertili: Price processing error:', priceError);
          }
          
          this.processedElements.add(node);
          
        } catch (error) {
          console.error('Convertili: Error processing node:', error);
        }
      });
      
      if (processedCount > 0) {
        console.log('Convertili: Processed', processedCount, 'price conversions');
      }
      
    } catch (error) {
      console.error('Convertili: Error in scanAndConvert:', error);
    }
  }

  getTextNodes() {
    try {
      if (!document.body) return [];
      
      const walker = document.createTreeWalker(
        document.body, 
        NodeFilter.SHOW_TEXT, 
        {
          acceptNode: (node) => {
            // Skip script, style, and already processed nodes
            const parent = node.parentNode;
            if (!parent) return NodeFilter.FILTER_REJECT;
            
            const tagName = parent.tagName ? parent.tagName.toLowerCase() : '';
            if (['script', 'style', 'noscript', 'iframe'].includes(tagName)) {
              return NodeFilter.FILTER_REJECT;
            }
            
            if (parent.classList && parent.classList.contains('convertili-conversion')) {
              return NodeFilter.FILTER_REJECT;
            }
            
            return NodeFilter.FILTER_ACCEPT;
          }
        },
        false
      );
      
      const textNodes = [];
      let node;
      let count = 0;
      while ((node = walker.nextNode()) && count < 1000) { // Fixed the condition
        if (node.textContent && node.textContent.trim()) {
          textNodes.push(node);
          count++;
        }
      }
      console.log('Convertili: Found', textNodes.length, 'text nodes to scan');
      return textNodes;
    } catch (error) {
      console.error('Convertili: Error getting text nodes:', error);
      return [];
    }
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

// Safe initialization with multiple fallbacks
function initializeConverter() {
  try {
    if (window.convertiliInstance) return; // Prevent multiple instances
    window.convertiliInstance = new SimpleCurrencyConverter();
  } catch (error) {
    console.error('Convertili: Failed to initialize:', error);
  }
}

// Wait for page to be ready before initializing
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeConverter);
} else if (document.readyState === 'interactive') {
  setTimeout(initializeConverter, 500);
} else {
  setTimeout(initializeConverter, 1000); // Page is already loaded
}

// Listen for settings changes
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  try {
    if (message.action === 'toggleChanged' || message.type === 'APPLY_SETTINGS') {
      // Graceful reload with delay
      setTimeout(() => {
        window.location.reload();
      }, 100);
    }
    sendResponse({ status: 'ok' });
  } catch (error) {
    console.error('Convertili: Error handling message:', error);
    sendResponse({ status: 'error', error: error.message });
  }
});
