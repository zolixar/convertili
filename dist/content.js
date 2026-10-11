class SimpleCurrencyConverter {
  static RATE_CACHE_MS = 3600000;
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

    this.tlRegex = /((?:\d{1,3}(?:[\.\u00A0\u202F]\d{3})*(?:,\d{2})?)|\d{3,4}(?:,\d{1,2})?|\d+)\s*(?:TL|₺)/gi;

    this.skipPatterns = [
      /taksit|aylık|sigorta|garanti|kredi|bonus|puan|kargo|peşin|vade/i,
      /\d+\s*x\s*\d+|\d+\s*(soru|cevap|adet|stok|gün|ay|yıl|kişi)/i,
      /\d{2}:\d{2}|bugün\s*\d+|güncelleme|takip/i,
      /TL\s*\/|\/\s*(lt|kg|adet|metre|m2|gr|ml)/i
    ];

    this.init();
  }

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

    this.scan();

    if (this.isTrendyol()) {
      setTimeout(() => this.scan(), 1500);
      setTimeout(() => this.scan(), 3000);
    }

    this.setupMutationObserver();
    window.addEventListener('beforeunload', () => this.cleanup());
  }

  setupMutationObserver() {
    if (this.mutationObserver) return;

    this.mutationObserver = new MutationObserver((mutations) => {
      if (this.scanCount >= SimpleCurrencyConverter.MAX_SCANS || this.isDestroyed) return;

      const hasRelevantChanges = mutations.some(m => 
        m.addedNodes.length > 0 && Array.from(m.addedNodes).some(node => {
          if (node.nodeType !== Node.ELEMENT_NODE) return false;
          const text = node.textContent || '';
          return (text.includes('TL') || text.includes('₺')) && /\d/.test(text);
        })
      );

      if (hasRelevantChanges) {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => this.scan(), SimpleCurrencyConverter.MUTATION_DELAY);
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

  getSelectors() {
    if (this.isTrendyol()) {
      return [
        '.price-container span.discounted',
        '.price-container span.original', 
        '.price-wrapper .discounted',
        '.discounted:not(.convertili-processed)',
        '.normal-price .price-container span',
        '[data-testid="normal-price"] .price-container span',
        '.ty-plus-price-discounted-price',
        '.ty-plus-price-original-price',
        '[data-testid="ty-plus-price"] .ty-plus-price-discounted-price',
        '[data-testid="ty-plus-price"] .ty-plus-price-original-price',
        '.ty-plus-price-content .ty-plus-price-discounted-price',
        '.basket-product-price-text',
        '.summary-item .price-container .price',
        '.order-total .price',
        '.savings-price',
        '.basket-price-original span',
        '.basket-price-discounted span',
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
        '.campaign-price-content .new-price',
        '.campaign-price-content .old-price',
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

          if (!this.tlRegex.test(text)) return;
          this.tlRegex.lastIndex = 0;

          if (this.shouldSkip(text)) return;

          if (this.processPrice(el, text)) {
            this.processedElements.add(el);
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
    
    if (lower.includes('taksit') || lower.includes('aylık') || 
        lower.includes('kargo') || lower.includes('puan') ||
        lower.includes('bonus') || lower.includes('kredi')) {
      return true;
    }

    if (this.isAkakce() && (text.includes('/') || lower.includes('fiyat alarm'))) {
      return true;
    }

    return this.skipPatterns.some(p => p.test(text));
  }

  processPrice(el, text) {
    let priceText = text;
    
    const tlMatches = text.match(/(?:TL|₺)/gi);
    if (tlMatches && tlMatches.length > 1) {
      this.log('Skipping multi-price container:', text.substring(0, 60));
      return false;
    }

    if (this.isTrendyol()) {
      const discountedSpan = el.querySelector?.('.discounted') ||
                             el.closest?.('.price-container')?.querySelector('.discounted');
      if (discountedSpan && discountedSpan !== el) {
        priceText = discountedSpan.textContent?.trim() || text;
      }
      priceText = priceText.replace(/[\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim();
    }

    if (this.isAkakce()) {
      priceText = priceText.replace(/\+?\d*\s*F[İI]YAT\b/gi, '').trim();
    }

    const price = this.parsePrice(priceText);
    
    if (!price || isNaN(price) || price < 1 || !isFinite(price)) {
      return false;
    }

    if (this.hasConversion(el)) {
      return false;
    }

    const conversions = this.calculateConversions(price);
    if (!conversions) return false;

    return this.insertConversion(el, conversions);
  }

  parsePrice(text) {
    let clean = text.replace(/<[^>]*>/g, '').trim();
    clean = clean.replace(/[\u00A0\u202F\u2007\u2009]/g, ' ');
    clean = clean.replace(/[₺TL\s]/gi, '').trim();

    if (clean.includes('.') && clean.includes(',')) {
      const commaIdx = clean.lastIndexOf(',');
      const before = clean.substring(0, commaIdx).replace(/\./g, '');
      const after = clean.substring(commaIdx + 1);
      if (after.length <= 2) {
        return parseFloat(before + '.' + after);
      }
    }

    if (clean.includes(',')) {
      const parts = clean.split(',');
      if (parts[1]?.length === 2 && parts[0].length <= 3 && !parts[0].includes('.')) {
        return parseFloat(parts[0] + '.' + parts[1]);
      }
      return parseFloat(clean.replace(/,/g, ''));
    }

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
    const next = el.nextElementSibling;
    if (next?.classList?.contains('convertili-conversion')) return true;

    const parent = el.parentNode;
    if (parent) {
      const existing = parent.querySelector('.convertili-conversion');
      if (existing) {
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

      const span = document.createElement('span');
      span.className = 'convertili-conversion';
      span.setAttribute('role', 'complementary');
      span.setAttribute('aria-label', `Converted prices: ${conversions}`);
      span.setAttribute('title', conversions);

      // Check if we're in a narrow product card context
      const isInProductCard = this.isTrendyol() && !!(
        el.closest('.product-card') || 
        el.closest('.product-card-wrapper') ||
        el.closest('.favorites-product-list') ||
        el.closest('.price-info-area')
      );

      if (isInProductCard) {
        // Show only primary currency inline for compact display
        const currencies = conversions.split(' | ');
        const primary = currencies[0] || conversions;
        const secondary = currencies.length > 1 ? currencies.slice(1).join(' | ') : '';
        span.textContent = `(${primary}${secondary ? ' · ' + secondary : ''})`;
      } else {
        span.textContent = `(${conversions})`;
      }

      span.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.copyToClipboard(conversions, span);
      });

      let insertParent = parent;
      if (this.isTrendyol()) {
        const priceWrapper = el.closest('.price-wrapper');
        if (priceWrapper) insertParent = priceWrapper;
      }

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
        const textarea = document.createElement('textarea');
        textarea.value = clean;
        textarea.style.cssText = 'position:fixed;left:-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }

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

function initConverter() {
  if (window.convertiliInstance) {
    window.convertiliInstance.cleanup();
  }
  window.convertiliInstance = new SimpleCurrencyConverter();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => setTimeout(initConverter, 500));
} else {
  setTimeout(initConverter, 300);
}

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
