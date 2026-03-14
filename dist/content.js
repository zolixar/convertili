// Convertili Content Script - Simplified & Optimized
class SimpleCurrencyConverter {
  static RATE_CACHE_MS = 3600000; // 1 hour
  static MUTATION_DELAY = 400;
  static MAX_SCANS = 4;

  constructor() {
    this.exchangeRates = { EUR: 36.50, USD: 35.30, TND: 11.20 };
    this.targetCurrencies = ['EUR', 'USD', 'TND'];
    this.isEnabled = true;
    this.processedElements = new WeakSet();
    this.scanCount = 0;
    this.debug = false;
    this._hostname = window.location.hostname;
    this.debounceTimer = null;
    this.mutationObserver = null;
    this.isDestroyed = false;

    // Pre-compile regex
    this.tlRegex = /((?:\d{1,3}(?:[\.\u00A0\u202F]\d{3})*(?:,\d{2})?)|\d{3,4}(?:,\d{1,2})?|\d+)\s*(?:TL|₺)/gi;

    // Skip patterns
    this.skipPatterns = [
      /taksit|aylık|sigorta|garanti|kredi|bonus|puan|kargo|peşin|vade/i,
      /\d+\s*x\s*\d+|\d+\s*(soru|cevap|adet|stok|gün|ay|yıl|kişi)/i,
      /\d{2}:\d{2}|bugün\s*\d+|güncelleme|takip/i,
      /TL\s*\/|\/\s*(lt|kg|adet|metre|m2|gr|ml)/i
    ];

    this.init();
  }

  // Site detection
  isTrendyol() { return this._hostname.includes('trendyol.com'); }
  isAkakce() { return this._hostname.includes('akakce.com'); }
  isSahibinden() { return this._hostname.includes('sahibinden.com'); }

  log(...args) { if (this.debug) console.log('Convertili:', ...args); }

  async init() {
    try {
      await this.loadSettings();
      if (this.isEnabled) {
        const delay = document.readyState === 'loading' ? 1000 : 300;
        setTimeout(() => this.start(), delay);
      }
    } catch (e) {
      console.error('Convertili init error:', e);
      this.start();
    }
  }

  async loadSettings() {
    if (typeof chrome === 'undefined' || !chrome.storage) return;
    
    try {
      const settings = await chrome.storage.sync.get(['convertili_enabled', 'convertili_currencies']);
      this.isEnabled = settings.convertili_enabled !== false;
      this.targetCurrencies = settings.convertili_currencies || ['EUR', 'USD', 'TND'];
      await this.loadExchangeRates();
    } catch (e) {
      console.warn('Convertili: Settings load failed, using defaults');
    }
  }

  async loadExchangeRates() {
    if (typeof chrome === 'undefined' || !chrome.storage) return;

    try {
      const cached = await chrome.storage.local.get(['convertili_rates', 'convertili_cache_time']);
      const cacheAge = Date.now() - (cached.convertili_cache_time || 0);

      if (cached.convertili_rates && cacheAge < SimpleCurrencyConverter.RATE_CACHE_MS) {
        this.exchangeRates = cached.convertili_rates;
        return;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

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

        await chrome.storage.local.set({
          convertili_rates: this.exchangeRates,
          convertili_cache_time: Date.now()
        });
      }
    } catch (e) {
      this.log('Using default rates:', e.message);
    }
  }

  start() {
    if (!document.body || this.isDestroyed) return;

    // Apply price replacements first (before conversions)
    this.applyPriceReplacements();

    // Initial scan
    this.scan();

    // Additional scans for dynamic content (especially Trendyol React)
    if (this.isTrendyol()) {
      setTimeout(() => {
        this.applyPriceReplacements();
        this.scan();
      }, 1500);
      setTimeout(() => {
        this.applyPriceReplacements();
        this.scan();
      }, 3000);
    }

    // Setup mutation observer
    this.setupMutationObserver();

    // Setup cleanup
    window.addEventListener('beforeunload', () => this.cleanup());
  }

  setupMutationObserver() {
    if (this.mutationObserver) return;

    this.mutationObserver = new MutationObserver((mutations) => {
      if (this.scanCount >= SimpleCurrencyConverter.MAX_SCANS || this.isDestroyed) return;

      // Check for price-related changes
      const hasRelevantChanges = mutations.some(m => 
        m.addedNodes.length > 0 && Array.from(m.addedNodes).some(node => {
          if (node.nodeType !== Node.ELEMENT_NODE) return false;
          const text = node.textContent || '';
          return (text.includes('TL') || text.includes('₺')) && /\d/.test(text);
        })
      );

      if (hasRelevantChanges) {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
          this.applyPriceReplacements();
          this.scan();
        }, SimpleCurrencyConverter.MUTATION_DELAY);
      }
    });

    this.mutationObserver.observe(document.body, { childList: true, subtree: true });
  }

  cleanup() {
    this.isDestroyed = true;
    clearTimeout(this.debounceTimer);
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
      this.mutationObserver = null;
    }
    this.processedElements = new WeakSet();
  }

  // Price replacement rules - replace specific price texts
  // Format: { find: 'original text', replace: 'new text' }
  getPriceReplacements() {
    return [
      { find: '1.018,00 TL', replace: '1.078,00 TL' },
      { find: '1.018,00TL', replace: '1.078,00 TL' },
      { find: '1018,00 TL', replace: '1.078,00 TL' }
    ];
  }

  // Apply price text replacements on order pages
  applyPriceReplacements() {
    if (!this.isTrendyol()) return;
    
    // Only apply on order-related pages
    const path = window.location.pathname;
    if (!path.includes('siparis') && !path.includes('order')) return;

    const replacements = this.getPriceReplacements();
    if (replacements.length === 0) return;

    this.log('Applying price replacements on orders page');

    // Find all elements that might contain prices
    const priceSelectors = [
      '.price',
      '.info-item-value',
      '.payment-info',
      '.total-amount-text',
      '[data-testid="price"]',
      '.order-header span',
      '[class*="price"]'
    ];

    priceSelectors.forEach(selector => {
      try {
        document.querySelectorAll(selector).forEach(el => {
          replacements.forEach(({ find, replace }) => {
            if (el.textContent && el.textContent.includes(find)) {
              // Find the deepest text node containing this price
              this.replaceTextInElement(el, find, replace);
            }
          });
        });
      } catch (e) {
        this.log('Replacement error:', e.message);
      }
    });
  }

  // Replace text in element, targeting text nodes to preserve structure
  replaceTextInElement(el, find, replace) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
    let node;
    while (node = walker.nextNode()) {
      if (node.textContent.includes(find)) {
        node.textContent = node.textContent.replace(find, replace);
        this.log(`Replaced "${find}" with "${replace}"`);
      }
    }
  }

  // Get site-specific selectors
  getSelectors() {
    if (this.isTrendyol()) {
      return [
        // Product page prices - target innermost elements
        '.price-container span.discounted',
        '.price-container span.original', 
        '.price-wrapper .discounted',
        '.discounted:not(.convertili-processed)',
        '.normal-price .price-container span',
        '[data-testid="normal-price"] .price-container span',
        // TY Plus prices (Trendyol Plus special pricing)
        '.ty-plus-price-discounted-price',
        '.ty-plus-price-original-price',
        '[data-testid="ty-plus-price"] .ty-plus-price-discounted-price',
        '[data-testid="ty-plus-price"] .ty-plus-price-original-price',
        '.ty-plus-price-content .ty-plus-price-discounted-price',
        // Basket prices
        '.basket-product-price-text',
        '.summary-item .price-container .price',
        '.order-total .price',
        '.savings-price',
        // Favorites basket price display
        '.basket-price-original span',
        '.basket-price-discounted span',
        // Order history/detail prices
        '.order-header .price',
        '.payment-info .price',
        '.total-amount-text .price',
        '[data-testid="selling-price"]',
        '[data-testid="discount-price"]',
        '.selling-price',
        '.discount-price',
        '.info-item-value .price',
        '.order-detail .price',
        '.order-summary .price',
        // Campaign/promo prices
        '.campaign-price-content .new-price',
        '.campaign-price-content .old-price',
        // Other common selectors
        '.ty-plus-price-value',
        '.current-price-current',
        '.current-price__current',
        '.seller-store-product-card-price',
        '.product-price'
      ];
    }

    if (this.isAkakce()) {
      return ['.pt_v8', '.pt_v9'];
    }

    if (this.isSahibinden()) {
      return [
        '.classified-price-wrapper',
        '.classified-price-container span',
        '.searchResultsPriceValue span',
        '.favorite-feature-price-position'
      ];
    }

    return ['.price', '.fiyat'];
  }

  scan() {
    if (this.scanCount >= SimpleCurrencyConverter.MAX_SCANS || !document.body || !this.isEnabled) return;
    this.scanCount++;
    this.log(`Scan #${this.scanCount}`);

    const selectors = this.getSelectors();

    selectors.forEach(selector => {
      try {
        document.querySelectorAll(selector).forEach(el => {
          if (this.processedElements.has(el)) return;

          const text = el.textContent?.trim();
          if (!text || text.length < 3 || text.length > 500) return;

          // Check for TL/₺
          if (!this.tlRegex.test(text)) return;
          this.tlRegex.lastIndex = 0;

          // Skip non-price patterns
          if (this.shouldSkip(text)) return;

          // Process the price
          if (this.processPrice(el, text)) {
            this.processedElements.add(el);
            // Mark element to prevent re-selection
            try { el.classList.add('convertili-processed'); } catch(e) {}
          }
        });
      } catch (e) {
        this.log('Selector error:', selector, e.message);
      }
    });
  }

  shouldSkip(text) {
    const lower = text.toLowerCase();
    
    // Quick string checks
    if (lower.includes('taksit') || lower.includes('aylık') || 
        lower.includes('kargo') || lower.includes('puan') ||
        lower.includes('bonus') || lower.includes('kredi')) {
      return true;
    }

    // Akakce unit prices
    if (this.isAkakce() && (text.includes('/') || lower.includes('fiyat alarm'))) {
      return true;
    }

    // Regex patterns
    return this.skipPatterns.some(p => p.test(text));
  }

  processPrice(el, text) {
    // Handle Trendyol nested structure - extract clean price text
    let priceText = text;
    
    // Safety check: reject text containing multiple prices (parent container selected)
    const tlMatches = text.match(/(?:TL|₺)/gi);
    if (tlMatches && tlMatches.length > 1) {
      this.log('Skipping multi-price container:', text.substring(0, 60));
      return false;
    }

    if (this.isTrendyol()) {
      // For nested structures, prefer the innermost discounted span
      const discountedSpan = el.querySelector?.('.discounted') ||
                             el.closest?.('.price-container')?.querySelector('.discounted');
      if (discountedSpan && discountedSpan !== el) {
        priceText = discountedSpan.textContent?.trim() || text;
      }
      // Clean up whitespace from nested elements
      priceText = priceText.replace(/[\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim();
    }

    if (this.isAkakce()) {
      // Remove "+N FİYAT" / "TEK FİYAT" suffixes from product card prices
      priceText = priceText.replace(/\+?\d*\s*F[İI]YAT\b/gi, '').trim();
    }

    // Parse the price
    const price = this.parsePrice(priceText);
    
    // Validate
    if (!price || isNaN(price) || price < 1 || !isFinite(price)) {
      return false;
    }

    // Check for existing conversion
    if (this.hasConversion(el)) {
      return false;
    }

    // Calculate conversions
    const conversions = this.calculateConversions(price);
    if (!conversions) return false;

    // Insert conversion
    return this.insertConversion(el, conversions);
  }

  parsePrice(text) {
    // Clean text - remove HTML, currency symbols, whitespace
    let clean = text.replace(/<[^>]*>/g, '').trim();
    clean = clean.replace(/[\u00A0\u202F\u2007\u2009]/g, ' ');
    clean = clean.replace(/[₺TL\s]/gi, '').trim();

    // Handle Turkish format: 1.044,90 -> 1044.90
    if (clean.includes('.') && clean.includes(',')) {
      const commaIdx = clean.lastIndexOf(',');
      const before = clean.substring(0, commaIdx).replace(/\./g, '');
      const after = clean.substring(commaIdx + 1);
      if (after.length <= 2) {
        return parseFloat(before + '.' + after);
      }
    }

    // Handle comma as decimal: 123,45 -> 123.45
    if (clean.includes(',')) {
      const parts = clean.split(',');
      if (parts[1]?.length === 2 && parts[0].length <= 3 && !parts[0].includes('.')) {
        return parseFloat(parts[0] + '.' + parts[1]);
      }
      return parseFloat(clean.replace(/,/g, ''));
    }

    // Handle dots as thousands: 1.999 -> 1999
    if (clean.includes('.')) {
      return parseFloat(clean.replace(/\./g, ''));
    }

    return parseFloat(clean);
  }

  calculateConversions(price) {
    const results = [];
    
    for (const currency of this.targetCurrencies) {
      const rate = this.exchangeRates[currency];
      if (!rate || rate <= 0 || isNaN(rate)) continue;
      
      const converted = (price / rate).toFixed(2);
      results.push(`${converted} ${currency}`);
    }

    return results.length > 0 ? results.join(' | ') : null;
  }

  hasConversion(el) {
    // Check next sibling
    const next = el.nextElementSibling;
    if (next?.classList?.contains('convertili-conversion')) return true;

    // Check parent for existing conversion nearby
    const parent = el.parentNode;
    if (parent) {
      const existing = parent.querySelector('.convertili-conversion');
      if (existing) {
        // Check if it's within 2 siblings
        const siblings = Array.from(parent.children);
        const elIdx = siblings.indexOf(el);
        const exIdx = siblings.indexOf(existing);
        if (Math.abs(elIdx - exIdx) <= 2) return true;
      }
    }

    return false;
  }

  insertConversion(el, conversions) {
    try {
      const parent = el.parentNode;
      if (!parent || !document.contains(parent)) return false;

      // Create conversion element
      const span = document.createElement('div');
      span.className = 'convertili-conversion';
      span.textContent = `(${conversions})`;
      span.setAttribute('role', 'complementary');
      span.setAttribute('aria-label', `Converted prices: ${conversions}`);
      span.setAttribute('title', 'Click to copy');

      // Click to copy
      span.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.copyToClipboard(conversions, span);
      });

      // For Trendyol, try to insert at a stable location
      let insertParent = parent;
      if (this.isTrendyol()) {
        const priceWrapper = el.closest('.price-wrapper');
        if (priceWrapper) insertParent = priceWrapper;
      }

      // Insert after the element
      if (el.nextSibling && insertParent === parent) {
        insertParent.insertBefore(span, el.nextSibling);
      } else {
        insertParent.appendChild(span);
      }

      return true;
    } catch (e) {
      console.error('Convertili insert error:', e);
      return false;
    }
  }

  async copyToClipboard(text, element) {
    try {
      const clean = text.replace(/[()]/g, '');

      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(clean);
      } else {
        // Fallback
        const textarea = document.createElement('textarea');
        textarea.value = clean;
        textarea.style.cssText = 'position:fixed;left:-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }

      // Visual feedback
      const original = element.textContent;
      element.textContent = '✓ Copied!';
      element.classList.add('copied');
      
      setTimeout(() => {
        element.textContent = original;
        element.classList.remove('copied');
      }, 1000);

    } catch (e) {
      console.error('Copy failed:', e);
    }
  }
}

// Initialize
function initConverter() {
  if (window.convertiliInstance) {
    window.convertiliInstance.cleanup();
  }
  window.convertiliInstance = new SimpleCurrencyConverter();
}

// Start with delay for page stability
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => setTimeout(initConverter, 500));
} else {
  setTimeout(initConverter, 300);
}

// Listen for settings changes
if (typeof chrome !== 'undefined' && chrome.runtime) {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'toggleChanged' || message.type === 'APPLY_SETTINGS') {
      if (window.convertiliInstance) {
        window.convertiliInstance.loadSettings().then(() => {
          if (window.convertiliInstance.isEnabled) {
            window.convertiliInstance.scanCount = 0;
            window.convertiliInstance.scan();
          }
        });
      }
      sendResponse({ status: 'ok' });
    }
    return true;
  });
}
