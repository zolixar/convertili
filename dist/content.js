// Simple Convertili Content Script
console.log('Convertili: Simple converter loading...');

class SimpleCurrencyConverter {
  constructor() {
    // Default rates - will be replaced by API data
    this.exchangeRates = { 
      EUR: 32.50, 
      USD: 29.80, 
      TND: 9.65,
      TND_TO_EUR: 0.31, // 1 TND = 0.31 EUR (approximate)
      TND_TO_USD: 0.34  // 1 TND = 0.34 USD (approximate)
    };
    this.targetCurrencies = ['EUR', 'USD', 'TND'];
    this.isEnabled = true;
    this.processedElements = new WeakSet();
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
        console.log('Convertili: Using cached rates:', this.exchangeRates);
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
        console.log('Convertili: Raw API data:', data.rates);
        
        this.exchangeRates = {
          // TL to other currencies (1 EUR = X TL, 1 USD = X TL, etc.)
          EUR: parseFloat((1 / data.rates.EUR).toFixed(2)),
          USD: parseFloat((1 / data.rates.USD).toFixed(2)),
          TND: parseFloat((1 / data.rates.TND).toFixed(2)),
          // TND to other currencies (when converting TND prices)
          TND_TO_EUR: parseFloat((data.rates.TND / data.rates.EUR).toFixed(4)),
          TND_TO_USD: parseFloat((data.rates.TND / data.rates.USD).toFixed(4))
        };
        
        console.log('Convertili: Calculated exchange rates:', this.exchangeRates);
        
        // Cache the rates
        await chrome.storage.local.set({
          convertili_rates: this.exchangeRates,
          convertili_cache_time: Date.now()
        });
        
        console.log('Convertili: Fresh rates loaded and cached');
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
      
      // Additional scans to catch dynamically loaded Akakce content
      setTimeout(() => this.scanAndConvert(), 2000);  // 2 seconds for astro-island loading
      setTimeout(() => this.scanAndConvert(), 4000);  // 4 seconds for slow content
      
      // Throttled mutation observer to avoid performance issues
      let timeoutId = null;
      const observer = new MutationObserver((mutations) => {
        // Check if any mutations involve astro-island or price-related elements
        const hasRelevantChanges = mutations.some(mutation => {
          if (mutation.type === 'childList') {
            return Array.from(mutation.addedNodes).some(node => {
              if (node.nodeType === Node.ELEMENT_NODE) {
                return node.tagName === 'ASTRO-ISLAND' || 
                       node.classList.contains('pt_v8') || 
                       node.classList.contains('pb_v8') ||
                       node.querySelector && (
                         node.querySelector('.pt_v8') || 
                         node.querySelector('.pb_v8') ||
                         node.querySelector('astro-island')
                       );
              }
              return false;
            });
          }
          return false;
        });
        
        if (hasRelevantChanges) {
          console.log('Convertili: Relevant DOM changes detected, rescanning...');
          if (timeoutId) clearTimeout(timeoutId);
          timeoutId = setTimeout(() => this.scanAndConvert(), 1000); // 1 second throttle
        }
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
      
      // First, specifically look for Akakce price elements that might have been missed
      this.scanSpecificElements();
      
      const textNodes = this.getTextNodes();
      let processedCount = 0;
      let skippedCount = 0;
      
      console.log('Convertili: Starting scan with', textNodes.length, 'text nodes');
      
      textNodes.forEach(node => {
        try {
          if (this.processedElements.has(node)) return;
          
          const originalText = node.textContent;
          if (!originalText || originalText.length > 1000) return; // Skip very long text
          
          // Skip installment, insurance, and other unwanted prices
          if (this.shouldSkipText(originalText)) {
            console.log('Convertili: Skipping text pattern:', originalText.substring(0, 50));
            skippedCount++;
            return;
          }
          
          let converted = false;
          
          // Check for TL prices
          if (this.processTLPrices(node, originalText)) {
            converted = true;
            processedCount++;
          }
          
          // Check for TND prices
          if (this.processTNDPrices(node, originalText)) {
            converted = true;
            processedCount++;
          }
          
          if (!converted && (/TL|₺|TND/i.test(originalText))) {
            console.log('Convertili: Currency text not converted:', originalText.substring(0, 100));
          }
          
          this.processedElements.add(node);
          
        } catch (error) {
          console.error('Convertili: Error processing node:', error);
        }
      });
      
      console.log('Convertili: Scan complete - Converted:', processedCount, 'Skipped:', skippedCount);
      
    } catch (error) {
      console.error('Convertili: Error in scanAndConvert:', error);
    }
  }

  scanSpecificElements() {
    try {
      // Look for specific Akakce price classes
      const priceSelectors = [
        '.pt_v8',    // Main price elements in Akakce
        '.pb_v8',    // Price block elements
        '.up_v8'     // Unit price elements
      ];
      
      priceSelectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(element => {
          // Skip if already processed
          if (this.processedElements.has(element)) return;
          
          // Get the complete text content of the element (includes nested elements)
          const fullText = element.textContent || '';
          console.log('Convertili: Found price element:', selector, fullText.substring(0, 50));
          
          // Check if this looks like a price and should be converted
          if (fullText && !this.shouldSkipText(fullText)) {
            if (/\d+[\.,]\d+.*(?:TL|₺)/i.test(fullText) || /\d+\s*(?:TL|₺)/i.test(fullText)) {
              console.log('Convertili: Processing price element:', fullText);
              
              // Process the price and try to insert conversion
              if (this.processElementPrice(element, fullText)) {
                console.log('Convertili: Successfully converted price element:', selector);
                this.processedElements.add(element);
              }
            }
          }
        });
      });
    } catch (error) {
      console.error('Convertili: Error in scanSpecificElements:', error);
    }
  }

  processElementPrice(element, priceText) {
    try {
      const price = this.parsePrice(priceText);
      console.log('Convertili: Parsed element price:', priceText, '→', price);
      
      // Basic validation
      if (isNaN(price) || price <= 0 || price < 1) {
        console.log('Convertili: Skipping invalid element price:', price);
        return false;
      }
      
      // Check if conversion already exists
      let nextSibling = element.nextSibling;
      if (nextSibling && nextSibling.classList && nextSibling.classList.contains('convertili-conversion')) {
        console.log('Convertili: Element already has conversion');
        return false;
      }
      
      // Calculate conversions 
      const conversions = this.targetCurrencies.map(currency => {
        const rate = this.exchangeRates[currency];
        const convertedAmount = price / rate;
        console.log(`Convertili: Converting ${price} TL to ${currency}: ${price} / ${rate} = ${convertedAmount.toFixed(2)}`);
        return convertedAmount.toFixed(2) + ' ' + currency;
      }).join(' | ');
      
      // Insert conversion after the element
      const conversionSpan = document.createElement('span');
      conversionSpan.className = 'convertili-conversion';
      conversionSpan.textContent = ' (' + conversions + ')';
      
      const parent = element.parentNode;
      if (parent && document.contains(parent)) {
        if (element.nextSibling) {
          parent.insertBefore(conversionSpan, element.nextSibling);
        } else {
          parent.appendChild(conversionSpan);
        }
        
        console.log('Convertili: Successfully added element conversion:', conversions);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Convertili: Error processing element price:', error);
      return false;
    }
  }

  shouldSkipText(text) {
    // Skip installments, insurance, and other non-product prices
    const skipPatterns = [
      /taksit/i,           // installment
      /aylık/i,            // monthly
      /sigorta/i,          // insurance
      /garanti/i,          // warranty
      /kredi/i,            // credit
      /bonus/i,            // bonus
      /puan/i,             // points
      /kargo/i,            // shipping
      /\d+\s*x\s*\d+/i,   // like "12 x 150 TL" (installments)
      /peşin/i,            // cash payment info
      /vade/i,             // due date/term
      /\d+\s*soru/i,       // X questions
      /\d+\s*cevap/i,      // X answers
      /\d+\s*adet/i,       // quantity (like "2 adet")
      /\d+\s*stok/i,       // stock quantity
      /\d+\s*gün/i,        // days (like "3 gün")
      /\d+\s*ay/i,         // months
      /\d+\s*yıl/i,        // years
      /\d+\s*kişi/i,       // X people
      /son\s*\d+/i,        // last X items
      /\d{2}:\d{2}/i,      // time format like "18:06"
      /bugün\s*\d+/i,      // "Bugün 18:06" etc
      /güncelleme/i,       // update text
      /takip/i,            // follow/tracking
      /ml/i                // milliliters (unit price context)
    ];
    
    return skipPatterns.some(pattern => pattern.test(text));
  }

  isValidPriceFormat(priceText) {
    // Check if the price has proper Turkish formatting
    // Valid formats: 1.269 TL, 1.999,50 TL, 123,45 TL, 1234 TL
    const cleanPrice = priceText.replace(/[₺TL\s]/gi, '');
    
    // Has thousand separators (dots) and/or decimal (comma)
    if (cleanPrice.includes('.') || cleanPrice.includes(',')) return true;
    
    // Is a reasonably large whole number (likely a price)
    const num = parseInt(cleanPrice);
    return num >= 50; // 50 TL or more is likely a real price
  }

  processTLPrices(node, originalText) {
    // Enhanced regex for all Turkish price formats including Trendyol and Akakce
    // Handles: 1.999,00 TL, 2.899 TL, 123,45 TL, 1234 TL, etc.
    // Updated to better match the exact Akakce format
    const tlRegex = /(\d{1,3}(?:\.\d{3})*(?:,\d{2})?|\d{3,4}(?:,\d{1,2})?|\d+)\s*(?:TL|₺)/gi;
    
    const testResult = tlRegex.test(originalText);
    console.log('Convertili: Testing TL regex on:', originalText.substring(0, 100), '→', testResult);
    
    if (!testResult) return false;
    
    tlRegex.lastIndex = 0;
    const matches = [...originalText.matchAll(tlRegex)];
    if (matches.length === 0) return false;
    
    console.log('Convertili: Found', matches.length, 'TL prices in text:', originalText.substring(0, 100));
    
    const match = matches[0];
    const priceText = match[0];
    const price = this.parsePrice(priceText);
    
    console.log('Convertili: Parsing price:', priceText, '→', price);
    
    // Basic validation - must be a reasonable price
    if (isNaN(price) || price <= 0 || price < 1) {
      console.log('Convertili: Skipping invalid price:', price);
      return false;
    }
    
    // For Akakce single product pages, be more permissive with price detection
    // since we know the context is a product page
    const parent = node.parentNode;
    const isAkakcePrice = parent && this.isLikelyPriceElement(parent);
    
    // Only skip standalone small numbers without proper currency formatting
    // Allow any price that's properly formatted with TL/₺ or is in a price element
    if (price > 10 || isAkakcePrice || this.isValidPriceFormat(priceText)) {
      console.log('Convertili: Valid price detected:', price, isAkakcePrice ? '(Akakce price element)' : '');
    } else {
      console.log('Convertili: Skipping small number:', price);
      return false;
    }
    
    const conversions = this.targetCurrencies.map(currency => {
      const rate = this.exchangeRates[currency];
      const convertedAmount = price / rate;
      console.log(`Convertili: Converting ${price} TL to ${currency}: ${price} / ${rate} = ${convertedAmount.toFixed(2)}`);
      return convertedAmount.toFixed(2) + ' ' + currency;
    }).join(' | ');
    
    return this.insertConversion(node, conversions);
  }

  processTNDPrices(node, originalText) {
    // Enhanced regex to catch more TND price formats
    const tndRegex = /(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:,\d{1,2})?|\d+\.\d{1,2})\s*TND/gi;
    
    if (!tndRegex.test(originalText)) return false;
    
    tndRegex.lastIndex = 0;
    const matches = [...originalText.matchAll(tndRegex)];
    if (matches.length === 0) return false;
    
    console.log('Convertili: Found', matches.length, 'TND prices in text:', originalText.substring(0, 50));
    
    const match = matches[0];
    const priceText = match[0];
    const price = this.parsePrice(priceText);
    if (isNaN(price) || price <= 0) return false;
    
    // Convert TND to EUR and USD
    const conversions = [
      (price * this.exchangeRates.TND_TO_EUR).toFixed(2) + ' EUR',
      (price * this.exchangeRates.TND_TO_USD).toFixed(2) + ' USD'
    ].join(' | ');
    
    return this.insertConversion(node, conversions);
  }

  insertConversion(node, conversions) {
    try {
      const parent = node.parentNode;
      if (!parent || !document.contains(parent)) return false;
      
      // Check if conversion already exists
      let nextSibling = node.nextSibling;
      if (nextSibling && nextSibling.classList && nextSibling.classList.contains('convertili-conversion')) {
        return false; // Already processed
      }
      
      const conversionSpan = document.createElement('span');
      conversionSpan.className = 'convertili-conversion';
      conversionSpan.textContent = ' (' + conversions + ')';
      
      if (node.nextSibling) {
        parent.insertBefore(conversionSpan, node.nextSibling);
      } else {
        parent.appendChild(conversionSpan);
      }
      
      console.log('Convertili: Successfully added conversion:', conversions);
      return true;
    } catch (insertError) {
      console.error('Convertili: Insert error:', insertError);
      return false;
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
            
            // Skip nodes that are likely ratings or review counts based on DOM context
            // But allow price-related classes from Trendyol, Akakce etc.
            if (this.isLikelyRatingOrCount(node, parent) && !this.isLikelyPriceElement(parent)) {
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

  isLikelyRatingOrCount(node, parent) {
    const text = node.textContent.trim();
    const className = String(parent.className || '');
    const parentText = parent.textContent || '';
    
    // Check if it's a small decimal number (likely rating)
    const smallDecimalMatch = text.match(/^\d{1}\.\d{1,2}$/);
    if (smallDecimalMatch) {
      const num = parseFloat(smallDecimalMatch[0]);
      if (num >= 0 && num <= 5) {
        console.log('Convertili: Skipping likely rating:', text);
        return true;
      }
    }
    
    // Check if it's a count with keywords
    if (/\d+/.test(text) && 
        (parentText.includes('değerlendirme') || 
         parentText.includes('soru') || 
         parentText.includes('cevap') || 
         parentText.includes('yorum') ||
         className.includes('rating') ||
         className.includes('review') ||
         className.includes('count'))) {
      console.log('Convertili: Skipping likely count:', text);
      return true;
    }
    
    return false;
  }

  isLikelyPriceElement(parent) {
    const className = String(parent.className || '');
    const parentId = String(parent.id || '');
    
    // Check for price-related classes common in Turkish e-commerce sites
    const priceClasses = [
      'price', 'fiyat', 'amount', 'cost', 'tutar',
      'discounted', 'indirimli', 'normal-price',
      'pt_v8', 'pb_v8', 'pt_v', 'pb_v', // Akakce price classes (both old and new versions)
      'product-price', 'listing-price', 'up_v8' // unit price class for akakce
    ];
    
    const isPriceClass = priceClasses.some(priceClass => 
      className.toLowerCase().includes(priceClass.toLowerCase())
    );
    
    if (isPriceClass) {
      console.log('Convertili: Found likely price element class:', className);
      return true;
    }
    
    return false;
  }

  parsePrice(priceText) {
    // Remove currency symbols and extra spaces, also handle HTML content
    const cleanText = priceText.replace(/[₺TL\sTND]/gi, '').replace(/<[^>]*>/g, '').trim();
    
    console.log('Convertili: Parsing cleanText:', cleanText);
    
    // Handle Turkish decimal format first: 1.999,00 or 234,56
    if (cleanText.includes(',')) {
      const parts = cleanText.split(',');
      if (parts.length === 2 && parts[1].length <= 2) {
        // Has decimal part - remove thousand separators from integer part
        const integerPart = parts[0].replace(/\./g, '');
        const decimalPart = parts[1];
        const result = parseFloat(integerPart + '.' + decimalPart);
        console.log('Convertili: Decimal format result:', result);
        return result;
      }
    }
    
    // Handle whole numbers with thousand separators: 1.999 (Turkish style)
    if (cleanText.includes('.')) {
      // In Turkish format, dots are thousand separators if no comma follows
      // 1.999 = 1999, 1.234.567 = 1234567
      const result = parseFloat(cleanText.replace(/\./g, ''));
      console.log('Convertili: Thousand separator format result:', result);
      return result;
    }
    
    // Simple whole number
    const result = parseFloat(cleanText);
    console.log('Convertili: Simple number result:', result);
    return result;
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
