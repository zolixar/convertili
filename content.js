/**
 * Convertili - TRY to TND Price Converter Content Script
 * Converts Turkish Lira prices to Tunisian Dinar on Turkish e-commerce websites
 */

class PriceConverter {
  constructor() {
    this.exchangeRate = null;
    this.apiKey = 'YOUR_API_KEY_HERE'; // Replace with actual API key if needed
    this.apiUrl = 'https://api.exchangerate-api.com/v4/latest/TRY';
    this.cacheKey = 'convertili_exchange_rate';
    this.cacheTimestampKey = 'convertili_cache_timestamp';
    this.cacheValidityHours = 1; // Refresh every hour
    this.convertedPrices = new Set(); // Track converted elements to avoid duplicates
    
    // Turkish price patterns - handles various formats
    this.pricePatterns = [
      /(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)\s*₺/g,           // 1.234,56 ₺
      /₺\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)/g,           // ₺ 1.234,56
      /(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)\s*TL/gi,         // 1.234,56 TL
      /(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)\s*lira/gi,       // 1.234,56 lira
      /TL\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)/gi          // TL 1.234,56
    ];
    
    this.init();
  }
  
  async init() {
    try {
      // Load exchange rate from cache or fetch new one
      await this.loadExchangeRate();
      
      // Convert existing prices
      this.convertPricesOnPage();
      
      // Set up mutation observer for dynamic content
      this.setupMutationObserver();
      
      console.log('Convertili: Price converter initialized');
    } catch (error) {
      console.error('Convertili: Initialization failed:', error);
    }
  }
  
  /**
   * Load exchange rate from cache or fetch from API
   */
  async loadExchangeRate() {
    try {
      const cachedData = await this.getCachedExchangeRate();
      
      if (cachedData && this.isCacheValid(cachedData.timestamp)) {
        this.exchangeRate = cachedData.rate;
        console.log('Convertili: Using cached exchange rate:', this.exchangeRate);
        return;
      }
      
      // Fetch new rate from API
      await this.fetchExchangeRate();
    } catch (error) {
      console.error('Convertili: Failed to load exchange rate:', error);
      // Try to use cached rate as fallback even if expired
      const cachedData = await this.getCachedExchangeRate();
      if (cachedData) {
        this.exchangeRate = cachedData.rate;
        console.log('Convertili: Using expired cached rate as fallback:', this.exchangeRate);
      }
    }
  }
  
  /**
   * Fetch exchange rate from API
   */
  async fetchExchangeRate() {
    try {
      const response = await fetch(this.apiUrl);
      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.rates && data.rates.TND) {
        this.exchangeRate = data.rates.TND;
        
        // Cache the rate
        await this.cacheExchangeRate(this.exchangeRate);
        console.log('Convertili: Fetched new exchange rate:', this.exchangeRate);
      } else {
        throw new Error('TND rate not found in API response');
      }
    } catch (error) {
      console.error('Convertili: Failed to fetch exchange rate:', error);
      throw error;
    }
  }
  
  /**
   * Get cached exchange rate from Chrome storage
   */
  async getCachedExchangeRate() {
    return new Promise((resolve) => {
      chrome.storage.local.get([this.cacheKey, this.cacheTimestampKey], (result) => {
        if (result[this.cacheKey] && result[this.cacheTimestampKey]) {
          resolve({
            rate: result[this.cacheKey],
            timestamp: result[this.cacheTimestampKey]
          });
        } else {
          resolve(null);
        }
      });
    });
  }
  
  /**
   * Cache exchange rate in Chrome storage
   */
  async cacheExchangeRate(rate) {
    const timestamp = Date.now();
    chrome.storage.local.set({
      [this.cacheKey]: rate,
      [this.cacheTimestampKey]: timestamp
    });
  }
  
  /**
   * Check if cached data is still valid
   */
  isCacheValid(timestamp) {
    const now = Date.now();
    const cacheAge = now - timestamp;
    const maxAge = this.cacheValidityHours * 60 * 60 * 1000; // Convert to milliseconds
    return cacheAge < maxAge;
  }
  
  /**
   * Parse Turkish number format to standard number
   * Handles formats like "1.234,56" (dot as thousand separator, comma as decimal)
   */
  parseTurkishNumber(numberStr) {
    // Remove spaces and handle Turkish formatting
    let cleanStr = numberStr.replace(/\s/g, '');
    
    // Check if it has both dot and comma (Turkish format: 1.234,56)
    if (cleanStr.includes('.') && cleanStr.includes(',')) {
      // Remove thousand separators (dots) and replace decimal comma with dot
      cleanStr = cleanStr.replace(/\./g, '').replace(',', '.');
    } else if (cleanStr.includes(',') && !cleanStr.includes('.')) {
      // Only comma present, treat as decimal separator
      cleanStr = cleanStr.replace(',', '.');
    }
    // If only dots present, assume they're thousand separators unless it's the last 3 digits
    else if (cleanStr.includes('.')) {
      const parts = cleanStr.split('.');
      if (parts.length > 1 && parts[parts.length - 1].length <= 2) {
        // Last part has 1-2 digits, treat as decimal
        cleanStr = parts.slice(0, -1).join('') + '.' + parts[parts.length - 1];
      } else {
        // All dots are thousand separators
        cleanStr = cleanStr.replace(/\./g, '');
      }
    }
    
    return parseFloat(cleanStr);
  }
  
  /**
   * Convert TRY amount to TND
   */
  convertPrice(tryAmount) {
    if (!this.exchangeRate) {
      return null;
    }
    return tryAmount * this.exchangeRate;
  }
  
  /**
   * Format TND price for display
   */
  formatTndPrice(tndAmount) {
    return tndAmount.toLocaleString('fr-TN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }) + ' TND';
  }
  
  /**
   * Create converted price element
   */
  createConvertedPriceElement(originalPrice, convertedPrice) {
    const element = document.createElement('span');
    element.className = 'convertili-converted-price';
    element.textContent = ` (≈ ${this.formatTndPrice(convertedPrice)})`;
    element.setAttribute('data-convertili', 'true');
    return element;
  }
  
  /**
   * Process a text node for price conversion
   */
  processTextNode(textNode) {
    if (!this.exchangeRate || !textNode.textContent.trim()) {
      return;
    }
    
    const parent = textNode.parentNode;
    if (!parent || parent.hasAttribute('data-convertili-processed')) {
      return;
    }
    
    let text = textNode.textContent;
    let hasMatches = false;
    
    // Check all price patterns
    for (const pattern of this.pricePatterns) {
      pattern.lastIndex = 0; // Reset regex
      let match;
      
      while ((match = pattern.exec(text)) !== null) {
        const priceStr = match[1];
        const tryAmount = this.parseTurkishNumber(priceStr);
        
        if (isNaN(tryAmount) || tryAmount <= 0) {
          continue;
        }
        
        const convertedAmount = this.convertPrice(tryAmount);
        if (convertedAmount) {
          const convertedElement = this.createConvertedPriceElement(tryAmount, convertedAmount);
          
          // Insert after the parent element if possible
          if (parent.nextSibling) {
            parent.parentNode.insertBefore(convertedElement, parent.nextSibling);
          } else {
            parent.parentNode.appendChild(convertedElement);
          }
          
          hasMatches = true;
          break; // Only convert first match per text node
        }
      }
      
      if (hasMatches) break;
    }
    
    if (hasMatches) {
      parent.setAttribute('data-convertili-processed', 'true');
    }
  }
  
  /**
   * Find and convert all prices on the page
   */
  convertPricesOnPage() {
    if (!this.exchangeRate) {
      console.warn('Convertili: No exchange rate available');
      return;
    }
    
    // Get all text nodes that might contain prices
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          // Skip already processed nodes and script/style elements
          const parent = node.parentNode;
          if (parent.hasAttribute('data-convertili-processed') ||
              parent.tagName === 'SCRIPT' ||
              parent.tagName === 'STYLE' ||
              parent.className?.includes('convertili-converted-price')) {
            return NodeFilter.FILTER_REJECT;
          }
          
          // Only process nodes that might contain prices
          return /[₺TL]|\d/.test(node.textContent) ? 
            NodeFilter.FILTER_ACCEPT : 
            NodeFilter.FILTER_REJECT;
        }
      }
    );
    
    const textNodes = [];
    let node;
    while (node = walker.nextNode()) {
      textNodes.push(node);
    }
    
    // Process text nodes
    textNodes.forEach(textNode => {
      this.processTextNode(textNode);
    });
    
    console.log(`Convertili: Processed ${textNodes.length} text nodes`);
  }
  
  /**
   * Set up mutation observer for dynamic content
   */
  setupMutationObserver() {
    const observer = new MutationObserver((mutations) => {
      let shouldProcess = false;
      
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          // Check if any added nodes contain text that might have prices
          for (const node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) {
              const text = node.textContent || '';
              if (/[₺TL]|\d/.test(text)) {
                shouldProcess = true;
                break;
              }
            }
          }
        }
      });
      
      if (shouldProcess) {
        // Debounce processing to avoid excessive calls
        clearTimeout(this.processTimeout);
        this.processTimeout = setTimeout(() => {
          this.convertPricesOnPage();
        }, 500);
      }
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
    
    console.log('Convertili: Mutation observer set up');
  }
}

// Error handling wrapper
try {
  // Initialize the price converter when the DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      new PriceConverter();
    });
  } else {
    new PriceConverter();
  }
} catch (error) {
  console.error('Convertili: Failed to initialize:', error);
}
