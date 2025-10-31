// High-Performance Convertili Content Script
class SimpleCurrencyConverter {
  // Performance and configuration constants
  static CACHE_TTL_MS = 500; // Selector cache TTL
  static CACHE_MAX_AGE_MS = 1000; // Selector cache cleanup threshold
  static MUTATION_DELAY_MIN = 200; // Minimum mutation observer delay
  static MUTATION_DELAY_MAX = 400; // Maximum mutation observer delay
  static RATE_CACHE_DURATION_MS = 3600000; // 1 hour in milliseconds
  static MAX_PENDING_CONVERSIONS = 1000; // Cap for pendingConversions array
  static MAX_PENDING_ELEMENTS_MIN = 200; // Minimum pending elements limit
  static MAX_PENDING_ELEMENTS_MAX = 1000; // Maximum pending elements limit
  static DEBOUNCE_CLEANUP_MS = 1000; // Cleanup debounce interval
  static MAX_TEXT_NODES = 1000; // TreeWalker node limit
  static FETCH_TIMEOUT_MS = 4000; // Exchange rate API timeout
  static FETCH_RETRY_ATTEMPTS = 2; // Number of retry attempts
  static FETCH_RETRY_BASE_DELAY_MS = 700; // Base delay for exponential backoff
  static COPY_FEEDBACK_DURATION_MS = 600; // Copy feedback animation duration
  static SELECTOR_CLEANUP_INTERVAL_MS = 5000; // Periodic selector cache cleanup interval
  
  constructor() {
    // Default rates - these represent TRY per other currency (for division)
    this.exchangeRates = { 
      EUR: 32.50, // 32.50 TRY per 1 EUR
      USD: 29.80, // 29.80 TRY per 1 USD  
      TND: 9.65,  // 9.65 TRY per 1 TND
      TND_TO_EUR: 0.31,
      TND_TO_USD: 0.34
    };
    this.targetCurrencies = ['EUR', 'USD', 'TND'];
    this.isEnabled = true;
    this.processedElements = new WeakSet();
    this.processedURLs = new Set();
    this.scanCount = 0;
    this.maxScans = 3; // Will be overridden by adaptive settings
    
    // Performance analytics
    this.analytics = {
      conversionsCount: 0,
      copiesCount: 0,
      sessionStartTime: Date.now(),
      sitesVisited: new Set()
    };
    
    // Smart performance adaptation based on site characteristics
    this.siteProfile = this.detectSiteProfile();
    this.adaptedSettings = this.getAdaptedSettings();
    
    // Cleanup tracking for memory leak prevention
    this.activeTimers = new Set();
    this.mutationObserver = null;
    this.intersectionObserver = null;
    this.pendingElements = new Set();
    this.pendingConversions = [];
    this.batchUpdateScheduled = false;
    this.priceCache = new WeakMap(); // Cache for parsed prices
    this.isDestroyed = false;
    this.lastCleanupTime = 0; // Debounce cleanup calls
    this.conversionCheckCache = new WeakMap(); // Cache hasExistingConversion results
    
    // Pre-compile regex patterns for better performance
  // Accept normal dot thousands and also non-breaking spaces (\u00A0, \u202F) as separators
  this.tlRegex = /((?:\d{1,3}(?:[\.\u00A0\u202F]\d{3})*(?:,\d{2})?)|\d{3,4}(?:,\d{1,2})?|\d+)\s*(?:TL|₺)/gi;
    this.tndRegex = /(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:,\d{1,2})?|\d+\.\d{1,2})\s*TND/gi;

    // Helper: normalize and compare conversion strings (used for dedupe)
    this._normalizeConversions = (s) => {
      try {
        return (s || '').toString().replace(/\s+/g, ' ').trim();
      } catch (e) {
        return String(s || '').trim();
      }
    };

    this._conversionsEqual = (a, b) => {
      try {
        return this._normalizeConversions(a) === this._normalizeConversions(b);
      } catch (e) {
        return String(a) === String(b);
      }
    };

    // Factory for conversion element creation
    this._createConversionElement = (conversions) => {
      const span = document.createElement('div');
      span.className = 'convertili-conversion';
      span.textContent = '(' + conversions + ')';
      try { span.dataset.conversions = conversions; } catch(e) {}
      span.setAttribute('role', 'complementary');
      span.setAttribute('aria-label', `Converted prices: ${conversions}`);
      span.setAttribute('title', 'Click to copy converted prices');
      span.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.copyToClipboard(conversions, span);
      });
      return span;
    };
    
    // Pre-compile skip patterns
    this.skipPatterns = [
      /taksit|aylık|sigorta|garanti|kredi|bonus|puan|kargo|peşin|vade/i,
      /\d+\s*x\s*\d+|\d+\s*(soru|cevap|adet|stok|gün|ay|yıl|kişi)/i,
      /\d{2}:\d{2}|bugün\s*\d+|güncelleme|takip|ml/i,
      /son\s*\d+/i,
      // Enhanced unit price patterns for Akakce
      /TL\s*\/\s*(lt|kg|adet|metre|m2|m3|gr|ml|cl|litre|kilogram|gram)/i,
      /\d+[\.,]\d+\s*TL\s*\/\s*(lt|kg|adet|metre|m2|m3|gr|ml|cl|litre|kilogram|gram)/i,
      /\/\s*(lt|kg|adet|metre|m2|m3|gr|ml|cl|litre|kilogram|gram)\s*$/i
    ];
    
    // Cache optimized selectors for better performance - prioritize complete prices
    this.priceSelectors = [
      '.pb_v8, .pt_v8, .up_v8', // Akakce selectors - pb_v8 first (complete prices)
      '.discounted, .price-container, .normal-price', // Trendyol selectors - added price-container
      '.price-view span.discounted, .price-view span.original, .price-view span', // Trendyol price-view selectors
      '.ty-plus-price-discounted-price, .ty-plus-price-original-price', // Trendyol Plus selectors
      '.classified-price-wrapper, .classified-price-container span', // Sahibinden selectors
      '.price, .fiyat, .lowest-price .price-view, .price-wrapper .price', // Generic selectors
      // Trendyol basket-specific selectors
      '#sd-basket .basket-product-price-text, #sd-basket .basket-product-price, .basket-product-price-text, .basket-product-price, .basket-item-saving-badge-wrapper .savings-price, .savings-price'
    ];
    
    // Debug flag - set true during development to enable verbose logs
    this.debug = false;
    // Lightweight logging wrapper to avoid composing log args in production
    this._log = (...args) => {
      try {
        if (this.debug && console && console.log) console.log(...args);
      } catch (e) {}
    };
    
    // Warning wrapper - always logs warnings
    this._warn = (...args) => {
      try {
        if (console && console.warn) console.warn(...args);
      } catch (e) {}
    };
    
    // Error wrapper - always logs errors
    this._error = (...args) => {
      try {
        if (console && console.error) console.error(...args);
      } catch (e) {}
    };

    this.init();
    
    // Setup cleanup listeners
    this.setupCleanup();
    
    // Initialize intersection observer for performance optimization
    this.initIntersectionObserver();
  }

  // Simple selector cache: Map<selector, { ts, result }>
  _selectorCache = new Map();
  _selectorCacheCleanupInterval = null;
  
  _cachedQuery(selector, ttl = SimpleCurrencyConverter.CACHE_TTL_MS) {
    try {
      const now = Date.now();
      const entry = this._selectorCache.get(selector);
      if (entry && (now - entry.ts) < ttl) return entry.result;
      const nodes = Array.from(document.querySelectorAll(selector));
      this._selectorCache.set(selector, { ts: now, result: nodes });
      return nodes;
    } catch (e) {
      // Document being destroyed or selector invalid - return empty array
      this._log('Convertili: _cachedQuery error:', e.message);
      return [];
    }
  }
  
  // Validate exchange rate to prevent divide-by-zero and NaN errors
  _isValidRate(rate) {
    return rate && typeof rate === 'number' && rate > 0 && !isNaN(rate) && isFinite(rate);
  }
  
  // Add pending conversion with size limit to prevent unbounded memory growth
  _addPendingConversion(node, conversions) {
    const MAX_PENDING = SimpleCurrencyConverter.MAX_PENDING_CONVERSIONS;
    
    // If at capacity, remove oldest entries (FIFO)
    if (this.pendingConversions.length >= MAX_PENDING) {
      const toRemove = this.pendingConversions.length - MAX_PENDING + 1;
      this.pendingConversions.splice(0, toRemove);
      this._log(`Convertili: Trimmed ${toRemove} oldest pending conversions (max: ${MAX_PENDING})`);
    }
    
    this.pendingConversions.push({ node, conversions });
  }
  
  // Safely get adapted settings with fallback to prevent crashes if detection fails
  _getSettings() {
    return this.adaptedSettings || {
      initialDelay: 500,
      maxScans: 3,
      mutationDelay: 800,
      maxNodes: 500
    };
  }
  
  _startSelectorCacheCleanup() {
    // Periodically clean up stale cache entries to prevent memory bloat
    if (this._selectorCacheCleanupInterval) return;
    
    this._selectorCacheCleanupInterval = setInterval(() => {
      if (this.isDestroyed) {
        clearInterval(this._selectorCacheCleanupInterval);
        this._selectorCacheCleanupInterval = null;
        return;
      }
      
      const now = Date.now();
      const maxAge = SimpleCurrencyConverter.CACHE_MAX_AGE_MS; // Remove entries older than 1 second
      const toDelete = [];
      
      for (const [key, entry] of this._selectorCache.entries()) {
        if (now - entry.ts > maxAge) {
          toDelete.push(key);
        }
      }
      
      toDelete.forEach(key => this._selectorCache.delete(key));
      
      // Log cleanup if debug enabled
      if (toDelete.length > 0) {
        this._log(`Convertili: Cleaned ${toDelete.length} stale selector cache entries`);
      }
    }, SimpleCurrencyConverter.SELECTOR_CLEANUP_INTERVAL_MS); // Run every 5 seconds
  }

  // Initialize Intersection Observer for visible-only price processing
  initIntersectionObserver() {
    if (!('IntersectionObserver' in window)) {
      // Fallback for older browsers
  this._log('Convertili: IntersectionObserver not supported, using traditional scanning');
      return;
    }

    this.intersectionObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && this.pendingElements.has(entry.target)) {
          // Process element when it becomes visible
          const element = entry.target;
          const text = element.textContent;
          
          if (text && !this.shouldSkipTextFast(text) && !this.processedElements.has(element)) {
            if (this.tlRegex.test(text)) {
              this.tlRegex.lastIndex = 0;
              if (this.processElementPrice(element, text)) {
                this.processedElements.add(element);
              }
            }
          }
          
          // Remove from pending and stop observing
          this.pendingElements.delete(element);
          this.intersectionObserver.unobserve(element);
        }
      });
    }, {
      // Be more aggressive on Trendyol (large React pages) to prefetch offscreen prices
      rootMargin: window.location.hostname.includes('trendyol.com') ? '200px' : '50px',
      threshold: 0.1      // Process when 10% of element is visible
    });
  }

  // Batch DOM updates for better performance
  scheduleBatchUpdate(node, conversions) {
    // Add to pending conversions queue with size limit
    this._addPendingConversion(node, conversions);
    
    // Schedule batch update if not already scheduled
    if (!this.batchUpdateScheduled) {
      this.batchUpdateScheduled = true;
      requestAnimationFrame(() => {
        this.processBatchUpdates();
      });
    }
  }

  // Process all pending conversions in a single frame
  processBatchUpdates() {
    if (this.isDestroyed) return;
    
    // Process all pending conversions
    const conversionsToProcess = [...this.pendingConversions];
    this.pendingConversions = [];
    this.batchUpdateScheduled = false;
    
    // Filter out duplicates and invalid elements with enhanced checking
    const validConversions = conversionsToProcess.filter(({ node, conversions }) => {
      const parent = node.parentNode;
      if (!parent || !document.contains(parent)) return false;
      
      // Enhanced duplicate detection
      if (this.hasExistingConversion(node)) return false;
      
      // Additional check: don't process if node's text content is already processed
      const nodeText = node.textContent?.trim();
      if (!nodeText) return false;
      
      // Enhanced check for Trendyol: prevent processing same price-wrapper twice
      if (window.location.hostname.includes('trendyol.com')) {
        const priceWrapper = node.closest('.price-wrapper');
        if (priceWrapper) {
          // Check if this price-wrapper was already processed in this batch
          const alreadyInBatch = conversionsToProcess.some(other => 
            other.node !== node && 
            other.node.closest('.price-wrapper') === priceWrapper
          );
          if (alreadyInBatch) {
            this._log('Convertili: Trendyol price-wrapper already in batch, skipping duplicate');
            return false;
          }
        }
      }
      
      // Check if any ancestor already has this exact conversion
      let ancestor = parent;
      for (let i = 0; i < 3 && ancestor; i++) {
        const existingConversions = ancestor.querySelectorAll('.convertili-conversion');
        for (const existing of existingConversions) {
          if (existing.textContent === `(${conversions})`) {
            return false; // Same conversion already exists
          }
        }
        ancestor = ancestor.parentNode;
      }
      
      return true;
    });
    
    // Group conversions by parent to minimize DOM manipulation
    const groupedByParent = new Map();
    
    validConversions.forEach(({ node, conversions }) => {
      let parent = node.parentNode;

      // For Trendyol prefer the broader .price-wrapper as the insertion parent so
      // conversions live beside the full price block and avoid being swallowed by
      // very small inner containers.
      if (window.location.hostname.includes('trendyol.com')) {
        const pw = node.closest && node.closest('.price-wrapper');
        if (pw) parent = pw;
      }

      // Use a more specific key to avoid conflicts
      const parentKey = parent.outerHTML?.substring(0, 100) || parent.textContent?.substring(0, 50) || 'unknown';

      if (!groupedByParent.has(parentKey)) {
        groupedByParent.set(parentKey, { parent, conversions: [] });
      }
      groupedByParent.get(parentKey).conversions.push({ node, conversions });
    });
    
    // Process each parent group (limit to one conversion per parent)
    groupedByParent.forEach(({ parent, conversions }) => {
      if (conversions.length > 0) {
        // Only use the first conversion to avoid duplicates
        const { node, conversions: conversionText } = conversions[0];
        const conversionElement = this.createConversionElement(conversionText);
        
        if (conversionElement && parent && document.contains(parent)) {
          // Smart insertion - find the best place to insert
          if (node.nextSibling) {
            parent.insertBefore(conversionElement, node.nextSibling);
          } else {
            parent.appendChild(conversionElement);
          }
          
          // Invalidate cache for affected nodes after insertion
          this.conversionCheckCache.delete(node);
          if (parent !== node.parentNode) {
            this.conversionCheckCache.delete(node.parentNode);
          }
        }
      }
    });
  }

  // Check for existing conversion to prevent duplicates
  // NOTE: This is a simple version. The comprehensive version with site-specific
  // logic is defined at line ~1095. Remove this duplicate in next refactor.
  hasExistingConversion(node) {
    if (!node) return false;
    
    // Check cache first
    const cached = this.conversionCheckCache.get(node);
    if (cached !== undefined) return cached;
    
    const parent = node.parentNode;
    if (!parent) {
      this.conversionCheckCache.set(node, false);
      return false;
    }
    
    // Check the node itself and its immediate area
    if (node.querySelector && node.querySelector('.convertili-conversion')) {
      this.conversionCheckCache.set(node, true);
      return true;
    }
    
    // Check next sibling
    if (node.nextSibling && node.nextSibling.classList && 
        node.nextSibling.classList.contains('convertili-conversion')) {
      this.conversionCheckCache.set(node, true);
      return true;
    }
    
    // Check parent and its children for existing conversions
    if (parent.querySelector('.convertili-conversion')) {
      this.conversionCheckCache.set(node, true);
      return true;
    }
    
    // Check parent's next sibling (for nested structures)
    if (parent.nextSibling && parent.nextSibling.classList && 
        parent.nextSibling.classList.contains('convertili-conversion')) {
      this.conversionCheckCache.set(node, true);
      return true;
    }
    
    // Check ancestors up to 3 levels for existing conversions (with short-circuit)
    let ancestor = parent;
    for (let i = 0; i < 3 && ancestor; i++) {
      if (ancestor.querySelector && ancestor.querySelector('.convertili-conversion')) {
        this.conversionCheckCache.set(node, true);
        return true;
      }
      ancestor = ancestor.parentNode;
    }
    
    this.conversionCheckCache.set(node, false);
    return false;
  }

  // Create conversion element without immediately inserting it
  createConversionElement(conversions) {
    const conversionSpan = document.createElement('div');
    conversionSpan.className = 'convertili-conversion';
    conversionSpan.textContent = '(' + conversions + ')';
    
    // Add accessibility attributes
    conversionSpan.setAttribute('role', 'complementary');
    conversionSpan.setAttribute('aria-label', `Converted prices: ${conversions}`);
    conversionSpan.setAttribute('title', 'Click to copy converted prices');
    
    // Add click-to-copy functionality
    conversionSpan.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.copyToClipboard(conversions, conversionSpan);
    });
    
    return conversionSpan;
  }

  // Setup automatic cleanup to prevent memory leaks
  setupCleanup() {
    // Cleanup when page unloads
    window.addEventListener('beforeunload', () => this.cleanup());
    window.addEventListener('pagehide', () => this.cleanup());
    
    // Cleanup when extension is disabled
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.cleanup();
      }
    });
  }

  // Comprehensive cleanup method
  cleanup() {
    if (this.isDestroyed) return;
    
    this.isDestroyed = true;
    
    // Clear selector cache cleanup interval
    if (this._selectorCacheCleanupInterval) {
      clearInterval(this._selectorCacheCleanupInterval);
      this._selectorCacheCleanupInterval = null;
    }
    
    // Clear selector cache
    this._selectorCache.clear();
    
    // Clear all active timers
    this.activeTimers.forEach(timerId => {
      clearTimeout(timerId);
      clearInterval(timerId);
    });
    this.activeTimers.clear();
    
    // Disconnect mutation observer
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
      this.mutationObserver = null;
    }
    
    // Disconnect intersection observer
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
      this.intersectionObserver = null;
    }
    
    // Clear processed elements WeakSet (helps with garbage collection)
    this.processedElements = new WeakSet();
    this.processedURLs.clear();
    this.pendingElements.clear();
    this.pendingConversions = [];
    this.batchUpdateScheduled = false;
    this.priceCache = new WeakMap();
    this.conversionCheckCache = new WeakMap();
  }

  // Enhanced setTimeout with cleanup tracking
  safeSetTimeout(callback, delay) {
    if (this.isDestroyed) return null;
    
    const timerId = setTimeout(() => {
      this.activeTimers.delete(timerId);
      if (!this.isDestroyed) {
        callback();
      }
    }, delay);
    
    this.activeTimers.add(timerId);
    return timerId;
  }

  async init() {
    try {
      // Check if we've already processed this URL
      const currentURL = location.href;
      if (this.processedURLs.has(currentURL)) return;
      this.processedURLs.add(currentURL);
      
      // Start periodic selector cache cleanup
      this._startSelectorCacheCleanup();
      
      // Wait for Chrome APIs to be available with retry logic
      let apiRetries = 0;
      const maxApiRetries = 5;
      
      const waitForChromeAPI = () => {
        if (typeof chrome !== 'undefined' && chrome.storage) {
          // Chrome APIs are available, proceed with settings load
          this.loadSettings().then(() => {
            if (this.isEnabled) {
              // Start conversion with adaptive delay
              const settings = this._getSettings();
              this.safeSetTimeout(() => {
                this.startConversion();
              }, settings.initialDelay);
            }
          }).catch((error) => {
            this._log('Convertili: Settings load failed, continuing with defaults');
            // Continue with defaults if settings fail
            this.startConversion();
          });
        } else {
          apiRetries++;
          if (apiRetries < maxApiRetries) {
            this._log(`Convertili: Chrome APIs not ready, retry ${apiRetries}/${maxApiRetries}`);
            setTimeout(waitForChromeAPI, 100 * apiRetries); // Increasing delay
          } else {
            this._log('Convertili: Chrome APIs not available after retries, using standalone mode');
            // Continue without Chrome APIs (standalone mode)
            this.isEnabled = true;
            this.startConversion();
          }
        }
      };
      
      // Start checking for Chrome APIs
      waitForChromeAPI();
      
    } catch (error) {
      this._error('Convertili: Init error:', error);
      // Fallback: start conversion anyway
      this.isEnabled = true;
      this.startConversion();
    }
  }

  async loadSettings() {
    try {
      // Check if Chrome APIs are available
      if (typeof chrome === 'undefined' || !chrome.storage) {
        this._log('Convertili: Chrome APIs not available, using defaults');
        this.isEnabled = true;
        this.targetCurrencies = ['EUR', 'USD', 'TND'];
        const settings = this._getSettings();
        this.maxScans = settings.maxScans;
        return;
      }
      
      const settings = await chrome.storage.sync.get(['convertili_enabled', 'convertili_currencies']);
      this.isEnabled = settings.convertili_enabled !== false;
      this.targetCurrencies = settings.convertili_currencies || ['EUR', 'USD', 'TND'];
      
      // Load exchange rates
      await this.loadExchangeRates();
      
      // Track site visit
      this.trackSiteVisit();
      
      // Apply adaptive settings
      const adaptedSettings = this._getSettings();
      this.maxScans = adaptedSettings.maxScans;
    } catch (error) {
      this._error('Convertili: Error loading settings:', error);
      // Fallback to defaults
      this.isEnabled = true;
      this.targetCurrencies = ['EUR', 'USD', 'TND'];
      const settings = this._getSettings();
      this.maxScans = settings.maxScans;
    }
  }

  // Simple usage analytics
  trackSiteVisit() {
    const hostname = window.location.hostname;
    this.analytics.sitesVisited.add(hostname);
    this.saveAnalytics();
  }

  trackConversion() {
    this.analytics.conversionsCount++;
    this.saveAnalytics();
  }

  trackCopy() {
    this.analytics.copiesCount++;
    this.saveAnalytics();
  }

  saveAnalytics() {
    try {
      // Only save analytics if Chrome APIs are available
      if (typeof chrome === 'undefined' || !chrome.storage) {
        return; // Skip analytics if Chrome APIs not available
      }
      
      // Save analytics to local storage (non-blocking)
      chrome.storage.local.set({
        convertili_analytics: {
          conversions: this.analytics.conversionsCount,
          copies: this.analytics.copiesCount,
          sessionTime: Date.now() - this.analytics.sessionStartTime,
          sitesCount: this.analytics.sitesVisited.size,
          lastActive: Date.now()
        }
      }).catch(() => {}); // Silent fail
    } catch (error) {
      // Silent error handling
    }
  }

  // Smart site profiling for adaptive performance
  detectSiteProfile() {
    const hostname = window.location.hostname;
    const currentPage = window.location.pathname;
    
    if (hostname.includes('akakce.com')) {
      return {
        site: 'akakce',
        complexity: currentPage.includes('/hesabim/') ? 'medium' : 'low',
        dynamicContent: currentPage.includes('/arama/') || currentPage.includes('/hesabim/'),
        priceSelector: '.pt_v8, .pb_v8, .up_v8'
      };
    } else if (hostname.includes('trendyol.com')) {
      return {
        site: 'trendyol',
        complexity: 'high', // Always high due to React/dynamic content
        dynamicContent: true,
        priceSelector: '.ty-plus-price, .discounted, .price-wrapper'
      };
    } else if (hostname.includes('sahibinden.com')) {
      return {
        site: 'sahibinden',
        complexity: currentPage.includes('/arama/') ? 'medium' : 'low',
        dynamicContent: currentPage.includes('/arama/'),
        priceSelector: '.classified-price-wrapper, .searchResultsPriceValue'
      };
    }
    
    return {
      site: 'unknown',
      complexity: 'medium',
      dynamicContent: false,
      priceSelector: '.price, .fiyat'
    };
  }

  // Get adaptive settings based on site profile
  getAdaptedSettings() {
    const profile = this.siteProfile;
    
    switch (profile.complexity) {
      case 'low':
        return {
          initialDelay: 300,
          maxScans: 2,
          mutationDelay: 500,
          maxNodes: 300
        };
      case 'medium':
        return {
          initialDelay: 500,
          maxScans: 3,
          mutationDelay: 800,
          maxNodes: 500
        };
      case 'high':
        return {
          initialDelay: 800,
          maxScans: 4,
          mutationDelay: 1200,
          maxNodes: 800
        };
      default:
        return {
          initialDelay: 500,
          maxScans: 3,
          mutationDelay: 800,
          maxNodes: 500
        };
    }
  }

  async loadExchangeRates() {
    try {
      // Check if Chrome APIs are available
      if (typeof chrome === 'undefined' || !chrome.storage) {
        this._log('Convertili: Chrome APIs not available, using default exchange rates');
        return; // Use default rates from constructor
      }
      
      const cached = await chrome.storage.local.get(['convertili_rates', 'convertili_cache_time']);
      const now = Date.now();
      
      if (cached.convertili_rates && cached.convertili_cache_time && 
          (now - cached.convertili_cache_time) < SimpleCurrencyConverter.RATE_CACHE_DURATION_MS) {
        this.exchangeRates = cached.convertili_rates;
        this.lastRateUpdate = cached.convertili_cache_time; // Store timestamp for freshness indicator
        return;
      }

      // Non-blocking API fetch
      this.fetchRatesAsync();
      
    } catch (error) {
      this._log('Convertili: Error loading exchange rates, using defaults:', error.message);
      // Silent fallback to default rates
    }
  }

  async fetchRatesAsync() {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      
      const response = await fetch('https://api.exchangerate-api.com/v4/latest/TRY', {
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        const data = await response.json();
        
        // API returns rates FROM TRY: 1 TRY = X other currency
        // We want: how many TRY per 1 other currency (for division)
        this.exchangeRates = {
          EUR: parseFloat((1 / data.rates.EUR).toFixed(2)),
          USD: parseFloat((1 / data.rates.USD).toFixed(2)),
          TND: parseFloat((1 / data.rates.TND).toFixed(2)),
          TND_TO_EUR: parseFloat((data.rates.TND / data.rates.EUR).toFixed(4)),
          TND_TO_USD: parseFloat((data.rates.TND / data.rates.USD).toFixed(4))
        };
        
        // Only save if Chrome APIs are available
        if (typeof chrome !== 'undefined' && chrome.storage) {
          await chrome.storage.local.set({
            convertili_rates: this.exchangeRates,
            convertili_cache_time: Date.now()
          });
        }
      }
    } catch (error) {
      this._log('Convertili: Error fetching exchange rates:', error.message);
      // Silent error handling - keep using default rates
    }
  }

  startConversion() {
    try {
      // Additional safety check - ensure page is stable
      if (document.readyState === 'loading') {
        this.safeSetTimeout(() => this.startConversion(), 1000);
        return;
      }
      
      // Clean up any existing duplicate conversions first
      this.cleanupDuplicateConversions();
      
      // Special handling for Trendyol's React app
      if (window.location.hostname.includes('trendyol.com')) {
        this._log('Convertili: Detected Trendyol, setting up React monitoring...');
        
        // Set up React content monitoring first
        this.handleTrendyolReactContent();
        
        // Trendyol needs extra time for React components to render
        this.safeSetTimeout(() => {
          this._log('Convertili: Starting Trendyol initial scan...');
          this.performQuickScan();
          // Additional delayed scan for Trendyol
          this.safeSetTimeout(() => {
            this._log('Convertili: Starting Trendyol delayed scan...');
            this.performQuickScan();
          }, 2000);
          // Final safety scan in case React mounts later than expected
          this.safeSetTimeout(() => {
            this._log('Convertili: Starting Trendyol final safety scan...');
            this.performQuickScan();
          }, 5000);
        }, 1500);
      } else {
        // Wait for page stability before starting
        requestIdleCallback(() => {
          if (this.scanCount < this.maxScans && document.body) {
            this.performQuickScan();
          }
        }, { timeout: 5000 });
      }
      
      // Set up mutation observer for dynamic content
      this.setupMutationObserver();
      
    } catch (error) {
      this._error('Convertili: Conversion error:', error);
    }
  }

  cleanupDuplicateConversions() {
    try {
      // Debounce: max once per second to reduce expensive DOM queries
      const now = Date.now();
      if (now - this.lastCleanupTime < SimpleCurrencyConverter.DEBOUNCE_CLEANUP_MS) {
        this._log('Convertili: Skipping cleanup (debounced)');
        return;
      }
      this.lastCleanupTime = now;
      
      const conversions = document.querySelectorAll('.convertili-conversion');
      const seen = new Set();
      let removedCount = 0;
      
      conversions.forEach(conversion => {
        const parent = conversion.parentNode;
        if (!parent) return;
        
        const parentKey = parent.outerHTML || parent.textContent;
        if (seen.has(parentKey)) {
          // This is a duplicate, remove it
          conversion.remove();
          removedCount++;
        } else {
          seen.add(parentKey);
        }
      });
      
      if (removedCount > 0) {
        this._log(`Convertili: Cleaned up ${removedCount} duplicate conversions`);
      }
    } catch (error) {
      // Silent cleanup
    }
  }

  setupMutationObserver() {
    if (this.isDestroyed) return;
    
    let timeoutId = null;
    this.mutationObserver = new MutationObserver((mutations) => {
      if (this.scanCount >= this.maxScans || this.isDestroyed) return;
      
      // Smart filtering for price-related changes only
      const hasRelevantChanges = mutations.some(mutation => {
        // Only care about added nodes
        if (mutation.addedNodes.length === 0) return false;
        
        return Array.from(mutation.addedNodes).some(node => {
          if (node.nodeType !== Node.ELEMENT_NODE) return false;
          
          // Check for price-related class names - safely handle className
          const className = (typeof node.className === 'string') ? node.className : (node.className?.baseVal || '');
          const priceClassPatterns = [
            'pt_v8', 'pb_v8', 'up_v8', 'price', 'fiyat', 'discounted',
            'ty-plus-price', 'lowest-price', 'price-wrapper', 'price-container', 'normal-price',
            'classified-price', 'searchResultsPriceValue', 'favorite-feature-price'
          ];
          
          // Fast string-based check for performance
          if (className && priceClassPatterns.some(pattern => className.includes(pattern))) return true;
          
          // Check text content for price indicators (TL, ₺, TND)
          const textContent = node.textContent || '';
          if (textContent.includes('TL') || textContent.includes('₺') || textContent.includes('TND')) {
            // Additional check to avoid false positives
            if (/\d+[\.,]\d+/.test(textContent)) return true;
          }
          
          // Special check for Trendyol React components
          if (window.location.hostname.includes('trendyol.com')) {
            if (node.tagName === 'DIV' && (className.includes('price') || className.includes('product'))) {
              return node.querySelector('.discounted, .price-container, .normal-price') !== null;
            }
          }
          
          // Check for React components that might contain prices
          if (node.tagName === 'ASTRO-ISLAND' || node.tagName === 'DIV') {
            return node.querySelector('.pt_v8, .pb_v8, .price, .fiyat, .discounted') !== null;
          }
          
          return false;
        });
      });
      
      if (hasRelevantChanges) {
        if (timeoutId) {
          clearTimeout(timeoutId);
          this.activeTimers.delete(timeoutId);
        }
        
        // Shorter delay for Trendyol due to React updates, but clamp to a safe range
        const settings = this._getSettings();
        const rawDelay = window.location.hostname.includes('trendyol.com') ?
          (Number(settings.mutationDelay) || 800) / 2 : (Number(settings.mutationDelay) || 800);
        const delay = Math.max(
          SimpleCurrencyConverter.MUTATION_DELAY_MIN, 
          Math.min(rawDelay, SimpleCurrencyConverter.MUTATION_DELAY_MAX)
        );

        timeoutId = this.safeSetTimeout(() => this.performQuickScan(), delay);
      }
    });
    
    if (document.body && !this.isDestroyed) {
      this.mutationObserver.observe(document.body, { 
        childList: true, 
        subtree: true,
        characterData: false, // Don't watch text changes for performance
        attributes: false     // Don't watch attribute changes for performance
      });
    }
  }

  // Special method to handle Trendyol's React content loading
  handleTrendyolReactContent() {
    if (!window.location.hostname.includes('trendyol.com')) return;
    
    this._log('Convertili: Setting up Trendyol React content monitoring...');
    
    // More aggressive approach for Trendyol
    const forceTrendyolScan = () => {
  this._log('Convertili: Force scanning Trendyol...');
      
      // Try all possible Trendyol price selectors with detailed logging
      const trendyolSelectors = [
        // Specific patterns for your HTML structure
        '.price-wrapper .price-container .discounted',
        '.price-wrapper .normal-price .price-container .discounted',
        '[data-testid="normal-price"] .price-container .discounted',
        '.price-wrapper .price-container span',
        '[data-testid="normal-price"] .price-container span',
        // Existing patterns
        '.price-wrapper .discounted',
        '.price-container .discounted', 
        '.discounted',
        '.normal-price',
        '.ty-plus-price',
        '.price-wrapper span',
        '.price-container span',
        '.price-view span.discounted',     // NEW: Specific for price-view discounted
        '.price-view span.original',       // NEW: For original prices in price-view
        '.price-view span',                // NEW: All spans in price-view
        '[data-testid*="price"] span',
        '[data-testid="normal-price"] span',
        '[data-testid="normal-price"] .discounted',
        '[data-testid="lowest-price"] span', // NEW: For lowest-price test ID
        '.prc-box-dscntd',
        '.prc-box-nrml'
      ];
      
      let found = 0;
      let processed = 0;
      
      trendyolSelectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
  this._log(`Convertili: Selector "${selector}" found ${elements.length} elements`);
        
        elements.forEach((element, index) => {
          const text = element.textContent?.trim();
          this._log(`  Element ${index + 1}:`, {
            text: text,
            className: element.className,
            tagName: element.tagName,
            testId: element.getAttribute('data-testid'),
            processed: this.processedElements.has(element)
          });
          
          if (text && (text.includes('TL') || text.includes('₺'))) {
            this._log('Convertili: Found price text:', text, 'in element:', element.className);
            found++;
            
            // Force process this element
            if (!this.processedElements.has(element)) {
              this._log('Convertili: Attempting to process element...');
              const success = this.processElementPrice(element, text);
              if (success) {
                this.processedElements.add(element);
                processed++;
                this._log('Convertili: ✅ Successfully processed Trendyol price');
              } else {
                this._log('Convertili: ❌ Failed to process Trendyol price');
              }
            } else {
              this._log('Convertili: Element already processed, skipping');
            }
          }
        });
      });
      
      this._log(`Convertili: Scan complete - Found: ${found}, Processed: ${processed}`);
      return found > 0;
    };
    
    // Initial immediate scan
    if (!forceTrendyolScan()) {
      this._log('Convertili: No prices found immediately, setting up monitoring...');
      
      // Watch for React component mounting indicators
      const checkForReactMount = () => {
        // Look for React root elements and price containers
  const reactContainers = this._cachedQuery('[data-reactroot], #__next, .react-root, .product-detail, .srp-container', 500);
  const priceContainers = this._cachedQuery('.price-container, .normal-price, .discounted, .ty-plus-price', 500);
        
        this._log('Convertili: React containers found:', reactContainers.length);
        this._log('Convertili: Price containers found:', priceContainers.length);
        
        if (reactContainers.length > 0 || priceContainers.length > 0) {
          this._log('Convertili: React content detected, forcing scan...');
          return forceTrendyolScan();
        }
        return false;
      };
      
      // Setup monitoring with retries
      let attempts = 0;
      const maxAttempts = 15; // Increased attempts
      
      const waitForReact = () => {
        attempts++;
        this._log('Convertili: Monitoring attempt', attempts);
        
        if (attempts > maxAttempts) {
          this._log('Convertili: Max attempts reached, final force scan');
          forceTrendyolScan();
          return;
        }
        
        if (!checkForReactMount()) {
          const timeoutId = this.safeSetTimeout(waitForReact, 300);
        }
      };
      
      // Start monitoring immediately
      const timeoutId = this.safeSetTimeout(waitForReact, 100);
    }
    
    // Also watch for specific Trendyol navigation events
    if (window.history && window.history.pushState) {
      const originalPushState = window.history.pushState;
      window.history.pushState = (...args) => {
        originalPushState.apply(window.history, args);
        this._log('Convertili: Trendyol navigation detected, forcing scan...');
        const timeoutId = this.safeSetTimeout(() => forceTrendyolScan(), 1000);
      };
    }
  }

  hasExistingConversion(element) {
    if (!element) return false;
    
    // Check cache first for quick return
    const cached = this.conversionCheckCache.get(element);
    if (cached !== undefined) return cached;
    
    // Check if element itself has conversion
    if (element.querySelector('.convertili-conversion')) {
      this.conversionCheckCache.set(element, true);
      return true;
    }
    
    // Check immediate siblings
    if (element.nextSibling && element.nextSibling.classList?.contains('convertili-conversion')) {
      this.conversionCheckCache.set(element, true);
      return true;
    }
    
    // Special handling for Trendyol multiple prices in same container
    if (window.location.hostname.includes('trendyol.com')) {
      // Enhanced Trendyol duplicate detection
      if (element.classList.contains('discounted') || element.classList.contains('original')) {
        // Check if this specific span already has a conversion right after it
        const nextElement = element.nextElementSibling;
        if (nextElement && nextElement.classList.contains('convertili-conversion')) {
          this._log('Convertili: Trendyol span already has immediate conversion');
          this.conversionCheckCache.set(element, true);
          return true;
        }
        
        // Check if parent price-wrapper already has a conversion
        const priceWrapper = element.closest('.price-wrapper');
        if (priceWrapper) {
          const existingConversion = priceWrapper.querySelector('.convertili-conversion');
          if (existingConversion) {
            // Check if existing conversion is for the same price
            const elementPrice = this.parsePrice(element.textContent);
            const existingText = existingConversion.parentNode?.textContent || '';
            const existingPrice = this.parsePrice(existingText.replace(existingConversion.textContent, ''));
            
            if (Math.abs(elementPrice - existingPrice) < 1) {
              this._log('Convertili: Trendyol price-wrapper already has same price conversion');
              this.conversionCheckCache.set(element, true);
              return true;
            }
          }
        }
        
        // Allow processing if no duplicate found
        this.conversionCheckCache.set(element, false);
        return false;
      }
    }
    
    // Special check for Akakce nested structures (pb_v8 containing pt_v8)
    if (window.location.hostname.includes('akakce.com')) {
      // If this is pt_v8 inside pb_v8, check if pb_v8 already has conversion
      if (element.classList.contains('pt_v8')) {
        const pbParent = element.closest('.pb_v8');
        if (pbParent && pbParent !== element) {
          if (pbParent.querySelector('.convertili-conversion')) {
            this._log('Convertili: pt_v8 skipped - pb_v8 parent already has conversion');
            this.conversionCheckCache.set(element, true);
            return true;
          }
        }
      }
      
      // If this is up_v8 (unit price), always skip if there's a pb_v8 sibling with conversion
      if (element.classList.contains('up_v8')) {
        const pbSibling = element.parentElement?.querySelector('.pb_v8');
        if (pbSibling && pbSibling.querySelector('.convertili-conversion')) {
          this._log('Convertili: up_v8 skipped - pb_v8 sibling already has conversion');
          this.conversionCheckCache.set(element, true);
          return true;
        }
      }
      
      // Enhanced Akakce handling: allow multiple distinct prices inside the same container
      // but still skip near-duplicates. Use a tighter tolerance (2%) to avoid false positives.
      const container = element.closest('.bb_w, .product-item'); // Common Akakce containers
      if (container && container !== element) {
        const existingConversions = container.querySelectorAll('.convertili-conversion');
        if (existingConversions.length > 0) {
          // Check if this would be a duplicate conversion (same or very close price)
          const elementText = element.textContent?.trim();
          const elementPrice = this.parsePrice(elementText);
          if (isNaN(elementPrice) || !isFinite(elementPrice)) {
            // Can't parse price reliably; don't assume duplicate, allow processing
          } else {
            for (const existing of existingConversions) {
              const existingParent = existing.parentElement;
              if (existingParent && existingParent !== element.parentElement) {
                const existingText = existingParent.textContent?.replace(existing.textContent, '').trim();
                const existingPrice = this.parsePrice(existingText);
                if (isNaN(existingPrice) || !isFinite(existingPrice) || existingPrice === 0) continue;

                // If prices are very close (within 2%), treat as duplicate and skip
                if (Math.abs(elementPrice - existingPrice) / existingPrice < 0.02) {
                  this._log('Convertili: Akakce near-duplicate price detected (<=2%), skipping');
                  this.conversionCheckCache.set(element, true);
                  return true;
                }
              }
            }
          }
        }
      }
      
      // Check parent containers for existing conversions
      const priceContainer = element.closest('.pb_v8, .pt_v8, .up_v8');
      if (priceContainer && priceContainer !== element) {
        if (priceContainer.querySelector('.convertili-conversion')) {
          this.conversionCheckCache.set(element, true);
          return true;
        }
      }
    }
    
    // For non-Trendyol sites, check parent elements up to 3 levels (with short-circuit)
    if (!window.location.hostname.includes('trendyol.com')) {
      let parent = element.parentElement;
      for (let i = 0; i < 3 && parent; i++) {
        if (parent.querySelector('.convertili-conversion')) {
          this.conversionCheckCache.set(element, true);
          return true;
        }
        parent = parent.parentElement;
      }
    }
    
    this.conversionCheckCache.set(element, false);
    return false;
  }

  performScan() {
    if (!document.body || !this.isEnabled || this.scanCount >= this.maxScans) return;
    this.scanCount++;
    
    try {
      // Direct element targeting first (fastest)
      this.scanPriceElements();
      
      // Handle special Trendyol discount structures
      this.processTrendyolDiscounts();
      
      // Handle Sahibinden price structures
      this.processSahibindenPrices();
      
      // Then general text scan (limited)
      this.scanTextNodes();
      
    } catch (error) {
      // Silent error handling
    }
  }

  performQuickScan() {
    if (!document.body || !this.isEnabled || this.scanCount >= this.maxScans) return;
    this.scanCount++;
    
    // Only scan new price elements for dynamic content
    this.scanPriceElements();
    // Also check for Trendyol discount elements
    this.processTrendyolDiscounts();
    // Also check for Sahibinden price elements
    this.processSahibindenPrices();
  }

  scanPriceElements() {
    // Special handling for Trendyol's exact nested structure first
    if (window.location.hostname.includes('trendyol.com')) {
  this._log('Convertili: Scanning for Trendyol-specific price structures...');
      
      // Multiple Trendyol price structure patterns
      const trendyolPatterns = [
        // Pattern 1: .price-wrapper > .price.normal-price > .price-container > span.discounted
        '.price-wrapper .price.normal-price .price-container span.discounted',
        // Pattern 2: .price-wrapper > .normal-price > .price-container > span.discounted  
        '.price-wrapper .normal-price .price-container span.discounted',
        // Pattern 3: [data-testid="normal-price"] > .price-container > span
        '[data-testid="normal-price"] .price-container span',
        // Pattern 4: .price-wrapper .price-container span (more generic)
        '.price-wrapper .price-container span',
        // Pattern 5: .price-wrapper span.discounted (direct)
        '.price-wrapper span.discounted'
      ];
      
      trendyolPatterns.forEach((pattern, index) => {
    const elements = this._cachedQuery(pattern, 500);
        this._log(`Convertili: Pattern ${index + 1} (${pattern}) found:`, elements.length);
        
        elements.forEach(span => {
          if (this.processedElements.has(span)) return;
          
          const text = span.textContent?.trim();
          this._log(`Convertili: Pattern ${index + 1} span text:`, text);
          
          if (text && text.includes('TL')) {
            this._log(`Convertili: Processing pattern ${index + 1} price:`, text);
            if (this.processElementPrice(span, text)) {
              this.processedElements.add(span);
            }
          }
        });
      });
    }
    
    // Use cached, optimized selectors for better DOM query performance
    this.priceSelectors.forEach(selectorGroup => {
  const elements = this._cachedQuery(selectorGroup, 500);
      
      for (const element of elements) {
        if (this.processedElements.has(element)) continue;
        
        // Skip elements inside already-processed containers (prevents duplicates in basket summary, etc.)
        let parent = element.parentElement;
        let insideProcessedContainer = false;
        for (let i = 0; i < 5 && parent; i++) {
          if (this.processedElements.has(parent)) {
            insideProcessedContainer = true;
            this._log(`Convertili: Skipping element inside processed container:`, element.className);
            break;
          }
          parent = parent.parentElement;
        }
        if (insideProcessedContainer) continue;
        
        const text = element.textContent;
        if (!text || this.shouldSkipTextFast(text)) continue;
        
        // Debug log for Trendyol
        if (text.includes('TL') && window.location.hostname.includes('trendyol')) {
          this._log('Convertili: Found Trendyol price element:', element.className, text.trim());
        }
        
        // Skip Akakce unit prices specifically
        if (window.location.hostname.includes('akakce.com') && element.classList.contains('up_v8')) {
          this._log('Convertili: Skipping Akakce unit price (up_v8):', text.trim());
          continue;
        }
        
        // Use Intersection Observer for better performance
        if (this.intersectionObserver && !this.pendingElements.has(element)) {
          // Check if element is already visible
          const rect = element.getBoundingClientRect();
          const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
          
          if (isVisible) {
            // Process immediately if visible
            if (this.tlRegex.test(text)) {
              this.tlRegex.lastIndex = 0;
              if (this.processElementPrice(element, text)) {
                this.processedElements.add(element);
              }
            }
          } else {
            // Add to intersection observer for lazy processing, but cap how many we observe
            const pendingLimit = Math.max(
              SimpleCurrencyConverter.MAX_PENDING_ELEMENTS_MIN, 
              Math.min(SimpleCurrencyConverter.MAX_PENDING_ELEMENTS_MAX, Number(this.adaptedSettings?.maxNodes) || 500)
            );
            if (this.pendingElements.size < pendingLimit) {
              this.pendingElements.add(element);
              this.intersectionObserver.observe(element);
            } else {
              // Fallback: schedule a lightweight pending conversion object to be picked up by batch
              try { this._addPendingConversion(element, null); } catch(e) {}
            }
          }
        } else {
          // Fallback for browsers without IntersectionObserver
          if (this.tlRegex.test(text)) {
            this.tlRegex.lastIndex = 0;
            if (this.processElementPrice(element, text)) {
              this.processedElements.add(element);
            }
          }
        }
      }
    });
  }

  scanTextNodes() {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          const parent = node.parentNode;
          if (!parent || this.processedElements.has(node)) return NodeFilter.FILTER_REJECT;
          
          const tagName = parent.tagName?.toLowerCase();
          if (['script', 'style', 'noscript'].includes(tagName)) return NodeFilter.FILTER_REJECT;
          
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );
    
  let node;
  let count = 0;
  // Compute an adaptive cap for TreeWalker to avoid long blocking scans.
  // Use adaptedSettings.maxNodes but enforce a safe minimum and maximum.
  const configured = Number(this.adaptedSettings?.maxNodes) || 300;
  const maxNodes = Math.max(150, Math.min( Math.floor(configured), 800 ));

  while ((node = walker.nextNode()) && count < maxNodes) {
      const text = node.textContent?.trim();
      if (!text || text.length > 500) continue; // Reduced from 1000
      
      if (text.includes('TL') || text.includes('₺')) {
        if (!this.shouldSkipTextFast(text)) {
          this.processTLPrices(node, text);
        }
      } else if (text.includes('TND')) {
        if (!this.shouldSkipTextFast(text)) {
          this.processTNDPrices(node, text);
        }
      }
      
      count++;
    }
  }

  scanSpecificElements() {
    try {
      // Look for specific price classes from different sites
      const priceSelectors = [
        '.pt_v8',    // Main price elements in Akakce
        '.pb_v8',    // Price block elements
        '.up_v8',    // Unit price elements
        '.discounted',  // Trendyol discounted prices
        '.ty-plus-price-discounted-price',  // Trendyol Plus discounted price
        '.ty-plus-price-original-price',    // Trendyol Plus original price
        '.lowest-price .price-view span',   // Trendyol lowest price
        '.price-wrapper .price span',       // Generic price wrapper
        '.classified-price-wrapper',        // Sahibinden main price
        '.classifiedInfo .classified-price-wrapper', // Sahibinden price in info section
        '.classified-price-container span',    // Sahibinden search results prices
        '.searchResultsPriceValue span',       // Sahibinden search results alternative
        '.favorite-feature-price-position',   // Sahibinden favorites price
        '.has-price-history-mobile-default',   // Sahibinden favorites price (alternative)
        // Enhanced Trendyol React selectors - EXACT structure from user's HTML
        '.price-wrapper .price-container span.discounted',  // Exact nested structure
        '.price-container span.discounted',   // Direct container discounted prices
        '.price-container span',              // All spans in price containers
        '.normal-price .price-container',     // Normal price containers
        '.price.normal-price',                // Price with normal-price class
        '[data-testid="normal-price"]',       // Exact test ID from user's HTML
        '[data-testid*="price"]',            // Any test ID containing "price"
        '.price-wrapper .discounted',         // Price wrapper discounted
        '.price-wrapper span',                // Any spans in price wrapper
        '.prc-box-dscntd',                   // Trendyol discount price box
        '.prc-box-nrml',                     // Trendyol normal price box
        '.pdp-product-price',                // Trendyol product detail page price
        '.srp-product-price',                // Trendyol search results page price
        '.ty-plus-price .ty-text'            // Trendyol Plus text elements
      ];
      
      priceSelectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(element => {
          // Skip if already processed
          if (this.processedElements.has(element)) return;
          
          // Get the complete text content of the element (includes nested elements)
          const fullText = element.textContent || '';
          // Price element found
          
          // Check if this looks like a price and should be converted
          if (fullText && !this.shouldSkipText(fullText)) {
            if (/\d+[\.,]\d+.*(?:TL|₺)/i.test(fullText) || /\d+\s*(?:TL|₺)/i.test(fullText)) {
              if (this.processElementPrice(element, fullText)) {
                this.processedElements.add(element);
              }
            }
          }
        });
      });
    } catch (error) {
      this._error('Convertili: Error in scanSpecificElements:', error);
    }
  }

  processElementPrice(element, priceText) {
    try {
      // Additional debug logging for Trendyol
      if (window.location.hostname.includes('trendyol.com')) {
      this._log('🔍 Convertili: processElementPrice called with:', {
          element: element.className,
          text: priceText.trim(),
          tagName: element.tagName,
          innerHTML: element.innerHTML,
          testId: element.getAttribute('data-testid')
        });
      }
      
    // Special handling for Trendyol discount structures with nested font tags
    if (element.closest('.price-wrapper, .price-container, .price-view, .lowest-price')) {
      // Look for specific discounted price span first
      const discountedSpan = element.querySelector('.discounted') ||
                            element.closest('.price-container')?.querySelector('.discounted') ||
                            element.closest('.price-view')?.querySelector('.discounted');

      if (discountedSpan) {
        this._log('Convertili: Processing element:', element.className, 'Text:', priceText.trim());
        // Get clean text content, removing any font tag artifacts
        priceText = discountedSpan.textContent.replace(/[\n\r\t]/g, ' ').trim();
        this._log('Convertili: Found discounted span, using text:', priceText);
      } else if (element.classList.contains('discounted') || element.closest('.discounted')) {
        // If this element IS the discounted span, use its text directly
        priceText = element.textContent.replace(/[\n\r\t]/g, ' ').trim();
        this._log('Convertili: Element is discounted span, using text:', priceText);
      } else {
        // Fallback: extract the last price from text if multiple prices exist
        const prices = priceText.match(/\d+(?:[.,]\d+)?\s*(?:TL|₺)/gi);
        if (prices && prices.length > 1) {
          // Use the last price (usually the discounted/current price)
          priceText = prices[prices.length - 1];
          this._log('Convertili: Multiple prices found, using last:', priceText);
        }
      }
    }
      
  // Clean up the price text from any remaining artifacts
  priceText = priceText.replace(/[\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim();
      
      // Check cache first to avoid re-processing
      const cacheKey = priceText.trim();
      if (this.priceCache.has(element) && this.priceCache.get(element).text === cacheKey) {
        // Use cached conversion
        const cached = this.priceCache.get(element);
        this.scheduleBatchUpdate(element, cached.conversions);
        this.trackConversion();
        return true;
      }
      
      const price = this.parsePrice(priceText);
      
      if (window.location.hostname.includes('trendyol')) {
        this._log('Convertili: Parsed price:', price, 'from text:', priceText);
      }
      
      // Enhanced validation for complete prices
      // Allow lower prices (including 3-digit and small values). Only skip non-numeric or non-positive values.
      if (isNaN(price) || price <= 0 || price < 1) {
        if (window.location.hostname.includes('trendyol')) {
          this._log('❌ Convertili: Price validation failed:', price, 'isNaN:', isNaN(price), 'price <= 0:', price <= 0, 'price < 1:', price < 1);
        }
        return false; 
      }
      
      if (window.location.hostname.includes('trendyol.com')) {
        this._log('✅ Convertili: Price validation passed:', price);
      }
      
      // Additional check for Akakce: ensure we have a complete price format
      const cleanText = priceText.replace(/[₺TL\s]/gi, '').trim();
      // If there are no explicit decimal or thousand separators, parse the numeric value
      // and only skip if it's not a valid number or it's a very small fragment (<1 TRY).
      if (!cleanText.includes(',') && !cleanText.includes('.')) {
        const numeric = parseFloat(cleanText.replace(/\./g, '').replace(/,/g, '.'));
        if (isNaN(numeric) || numeric < 1) {
          return false; // Skip non-numeric or extremely small fragments
        }
      }
      
      // Check for existing conversions before processing
      if (this.hasExistingConversion(element)) {
        if (window.location.hostname.includes('akakce.com')) {
          this._log('Convertili: Skipping - element already has conversion');
        }
        if (window.location.hostname.includes('trendyol.com')) {
          this._log('⚠️ Convertili: Skipping - element already has conversion');
        }
        return false;
      }
      
      if (window.location.hostname.includes('trendyol.com')) {
        this._log('✅ Convertili: No existing conversion found, proceeding...');
      }
      
      const conversions = this.targetCurrencies.map(currency => {
        const rate = this.exchangeRates[currency];
        if (!this._isValidRate(rate)) {
          this._log(`Convertili: Invalid rate for ${currency}:`, rate);
          return null; // Skip invalid rates
        }
        const convertedAmount = price / rate; // Back to division - rate is TRY per currency
        return convertedAmount.toFixed(2) + ' ' + currency;
      }).filter(Boolean).join(' | '); // Filter out null values
      
      if (window.location.hostname.includes('trendyol.com')) {
        this._log('💰 Convertili: Conversion calculation:', {
          price: price,
          targetCurrencies: this.targetCurrencies,
          exchangeRates: this.exchangeRates,
          conversions: conversions
        });
      }
      
      if (window.location.hostname.includes('trendyol')) {
        this._log('Convertili: Final conversion:', conversions);
      }
      
      // Cache the result for future use
      this.priceCache.set(element, {
        text: cacheKey,
        conversions: conversions,
        timestamp: Date.now()
      });
      
      // Use batch update system for better performance
      if (window.location.hostname.includes('trendyol.com')) {
        this._log('🔄 Convertili: Scheduling batch update...');
      }
      this.scheduleBatchUpdate(element, conversions);
      
      // Track successful conversion
      this.trackConversion();
      
      if (window.location.hostname.includes('trendyol.com')) {
        this._log('🎉 Convertili: processElementPrice completed successfully!');
      }
      
      return true;
      
    } catch (error) {
      this._error('Convertili: Error in processElementPrice:', error);
      return false;
    }
  }

  shouldSkipTextFast(text) {
    // Fast string-based checks before regex (more efficient)
    if (text.length < 3 || text.length > 200) return true;
    
    // Skip unit prices (like "1.512,79 TL/lt") - Akakce specific
    if (text.includes('TL/') || text.includes('₺/') || text.includes('/lt') || 
        text.includes('/kg') || text.includes('/adet') || text.includes('/metre') ||
        text.includes('/m2') || text.includes('/m3') || text.includes('/gr') ||
        text.includes('/ml') || text.includes('/cl')) {
      this._log('Convertili: Skipping unit price:', text.trim());
      return true;
    }
    
    // Skip incomplete price fragments (like "6.221" without proper decimal)
    // Normalize unicode spaces and thousand separators to avoid misclassification
    let cleanText = text.replace(/[\u00A0\u202F\u2007\u2009]/g, ' ');
    cleanText = cleanText.replace(/[₺TL\s]/gi, '').trim();
    // Build a numeric candidate by removing dots and NBSP-style thousand separators
    const numericCandidate = cleanText.replace(/[\.\u00A0\u202F\u2007\u2009]/g, '').replace(/,/g, '.');
    if (numericCandidate.length <= 5 && !cleanText.includes(',') && parseFloat(numericCandidate) < 100) {
      return true; // Skip small incomplete fragments
    }
    
    // Quick string contains checks for common skip patterns
    const lowerText = text.toLowerCase();
    if (lowerText.includes('taksit') || lowerText.includes('aylık') || 
        lowerText.includes('sigorta') || lowerText.includes('garanti') ||
        lowerText.includes('kredi') || lowerText.includes('bonus') ||
        lowerText.includes('puan') || lowerText.includes('kargo') ||
        lowerText.includes('peşin') || lowerText.includes('vade')) {
      return true;
    }
    
    // Skip Akakce specific patterns
    if (lowerText.includes('fiyat') || lowerText.includes('alarm') || 
        lowerText.includes('ürüne git') || lowerText.includes('+')) {
      return true;
    }
    
    // Check for time patterns quickly
    if (text.includes(':') && /\d{2}:\d{2}/.test(text)) return true;
    
    // Check for quantity patterns
    if (text.includes('x') && /\d+\s*x\s*\d+/.test(text)) return true;
    
    // Only use pre-compiled regex patterns as fallback
    return this.skipPatterns.some(pattern => pattern.test(text));
  }

  isValidPriceFormat(priceText) {
    // Check if the price has proper Turkish formatting
    // Valid formats: 1.269 TL, 1.999,50 TL, 123,45 TL, 1234 TL
    const cleanPrice = priceText.replace(/[₺TL\s]/gi, '');
    
    // Has thousand separators (dots) and/or decimal (comma)
    if (cleanPrice.includes('.') || cleanPrice.includes(',')) return true;
    
    // Is a reasonably sized whole number (likely a price)
    const num = parseInt(cleanPrice);
    return !isNaN(num) && num >= 1; // Accept prices >= 1 TL (include 3-digit prices)
  }

  processTLPrices(node, originalText) {
    this.tlRegex.lastIndex = 0;
    const match = this.tlRegex.exec(originalText);
    if (!match) return false;
    
    const priceText = match[0];
    const price = this.parsePrice(priceText);
    
    // Quick validation - allow prices >= 1 TRY
    if (isNaN(price) || price < 1) return false;
    
    const conversions = this.targetCurrencies.map(currency => {
      const rate = this.exchangeRates[currency];
      if (!this._isValidRate(rate)) {
        this._log(`Convertili: Invalid rate for ${currency}:`, rate);
        return null;
      }
      const convertedAmount = price / rate; // Back to division - rate is TRY per currency
      return convertedAmount.toFixed(2) + ' ' + currency;
    }).filter(Boolean).join(' | ');
    
    return this.insertConversion(node, conversions);
  }

  processTNDPrices(node, originalText) {
    this.tndRegex.lastIndex = 0;
    const match = this.tndRegex.exec(originalText);
    if (!match) return false;
    
    const priceText = match[0];
    const price = this.parsePrice(priceText);
    
    if (isNaN(price) || price <= 1) return false;
    
    const conversions = this.targetCurrencies.map(currency => {
      const rate = this.exchangeRates[currency];
      const convertedAmount = price * rate;
      return convertedAmount.toFixed(2) + ' ' + currency;
    }).join(' | ');
    
    return this.insertConversion(node, conversions);
  }

  // Special handler for Trendyol discount price structures
  processTrendyolDiscounts() {
    // Enhanced processing for the exact Trendyol structure provided by user:
    // <div class="price-wrapper"><div class="price normal-price" data-testid="normal-price"><div class="price-container"><span class="discounted">319 TL</span></div></div></div>
    
    if (!window.location.hostname.includes('trendyol.com')) return;
    
  this._log('Convertili: Processing Trendyol-specific price structures...');
    
    try {
      // Target the exact nested structure first
  const priceWrappers = this._cachedQuery('.price-wrapper', 500);
  this._log('Convertili: Found price-wrapper elements:', priceWrappers.length);
      
      priceWrappers.forEach(wrapper => {
        if (this.processedElements.has(wrapper)) return;
        
        // Look for the nested structure: .price-wrapper > .price.normal-price > .price-container > span.discounted
        const normalPriceDiv = wrapper.querySelector('.price.normal-price, [data-testid="normal-price"]');
        if (normalPriceDiv) {
          this._log('Convertili: Found normal-price div in wrapper');
          
          const priceContainer = normalPriceDiv.querySelector('.price-container');
          if (priceContainer) {
            this._log('Convertili: Found price-container in normal-price');
            
            const discountedSpan = priceContainer.querySelector('span.discounted, span');
            if (discountedSpan) {
              const priceText = discountedSpan.textContent?.trim();
              this._log('Convertili: Found discounted span with text:', priceText);

              if (priceText && priceText.includes('TL')) {
                this._log('Convertili: Processing Trendyol nested price (immediate insert):', priceText);

                // Parse price and compute conversions directly to avoid batch dedup issues
                const parsed = this.parsePrice(priceText);
                if (!isNaN(parsed) && parsed >= 1) {
                  const conversions = this.targetCurrencies.map(currency => {
                    const rate = this.exchangeRates[currency];
                    if (!this._isValidRate(rate)) {
                      this._log(`Convertili: Invalid rate for ${currency}:`, rate);
                      return null;
                    }
                    const convertedAmount = parsed / rate;
                    return convertedAmount.toFixed(2) + ' ' + currency;
                  }).filter(Boolean).join(' | ');

                  // Try direct insertion; insertConversion will still perform duplicate checks
                  const inserted = this.insertConversion(discountedSpan, conversions);
                  if (inserted) {
                    this.processedElements.add(wrapper);
                    this.processedElements.add(discountedSpan);
                    this._log('Convertili: ✅ Immediately inserted Trendyol conversion');
                  } else {
                    this._log('Convertili: ❌ Immediate insertion failed or was skipped by duplicate checks');
                  }
                } else {
                  this._log('Convertili: Parsed price invalid for immediate insert:', parsed);
                }
              }
            }
          }
        }
        
        // Also check for any direct discounted spans in the wrapper
        const directDiscountedSpans = wrapper.querySelectorAll('span.discounted, .discounted');
        directDiscountedSpans.forEach(span => {
          if (this.processedElements.has(span)) return;

          const priceText = span.textContent?.trim();
          if (priceText && priceText.includes('TL')) {
            this._log('Convertili: Processing direct discounted span (immediate insert):', priceText);

            const parsed = this.parsePrice(priceText);
            if (!isNaN(parsed) && parsed >= 1) {
              const conversions = this.targetCurrencies.map(currency => {
                const rate = this.exchangeRates[currency];
                if (!this._isValidRate(rate)) {
                  this._log(`Convertili: Invalid rate for ${currency}:`, rate);
                  return null;
                }
                const convertedAmount = parsed / rate;
                return convertedAmount.toFixed(2) + ' ' + currency;
              }).filter(Boolean).join(' | ');

              const inserted = this.insertConversion(span, conversions);
              if (inserted) {
                this.processedElements.add(span);
                span.classList.add('convertili-processed');
                this._log('Convertili: ✅ Immediately inserted direct discounted span conversion');
              } else {
                this._log('Convertili: ❌ Immediate insertion skipped by duplicate checks for direct span');
              }
            } else {
              this._log('Convertili: Parsed price invalid for direct span immediate insert:', parsed);
            }
          }
        });
      });
      
      // Also process any standalone discounted elements
  const standaloneDiscounted = this._cachedQuery('.discounted:not(.convertili-processed)', 500);
      this._log('Convertili: Found standalone discounted elements:', standaloneDiscounted.length);
      
      standaloneDiscounted.forEach(element => {
        if (this.processedElements.has(element)) return;
        
        const priceText = element.textContent?.trim();
        if (priceText && priceText.includes('TL')) {
          this._log('Convertili: Processing standalone discounted element:', priceText);
          
          if (this.processElementPrice(element, priceText)) {
            this.processedElements.add(element);
            element.classList.add('convertili-processed'); // Mark to avoid reprocessing
          }
        }
      });

      // --- Basket page handling: look for basket item prices and savings ---
      try {
        const basketRoot = document.querySelector('#sd-basket');
        if (basketRoot) {
          this._log('Convertili: Detected Trendyol basket page, scanning basket prices...');

          // Handle basket summary section specifically to prevent duplicates
          const basketSummary = document.querySelector('.summary, [data-testid="basket-summary"]');
          if (basketSummary) {
            this._log('Convertili: Found basket summary section');
            
            // Mark entire basket summary as processed FIRST to prevent generic selectors from processing it
            this.processedElements.add(basketSummary);
            
            // Process ALL summary items - be more specific with selector
            const summaryItems = basketSummary.querySelectorAll('.summary-item');
            this._log('Convertili: Found summary items:', summaryItems.length);
            
            summaryItems.forEach((item, index) => {
              if (this.processedElements.has(item)) {
                this._log(`Convertili: Summary item ${index} already processed, skipping`);
                return;
              }
              
              // Look for .price elements within .price-container only
              const priceContainer = item.querySelector('.price-container');
              if (priceContainer) {
                if (this.processedElements.has(priceContainer)) {
                  this._log(`Convertili: Summary item ${index} price-container already processed, skipping`);
                  return;
                }
                
                const priceEl = priceContainer.querySelector('.price');
                if (priceEl && !this.processedElements.has(priceEl)) {
                  const text = priceEl.textContent?.trim();
                  this._log(`Convertili: Processing summary item ${index} price:`, text);
                  
                  if (text && text.includes('TL')) {
                    const parsed = this.parsePrice(text);
                    this._log(`Convertili: Parsed summary item ${index}:`, parsed);
                    
                    if (!isNaN(parsed) && parsed >= 1) {
                      const conversions = this.targetCurrencies.map(currency => {
                        const rate = this.exchangeRates[currency];
                        if (!this._isValidRate(rate)) {
                          this._log(`Convertili: Invalid rate for ${currency}:`, rate);
                          return null;
                        }
                        const convertedAmount = parsed / rate;
                        return convertedAmount.toFixed(2) + ' ' + currency;
                      }).filter(Boolean).join(' | ');
                      
                      this._log(`Convertili: Creating conversion for summary item ${index}:`, conversions);
                      
                      // Check if conversion already exists in this container
                      const existingConversion = priceContainer.querySelector('.convertili-conversion');
                      if (existingConversion) {
                        this._log(`Convertili: Conversion already exists in summary item ${index}, skipping`);
                        this.processedElements.add(priceEl);
                        this.processedElements.add(priceContainer);
                        this.processedElements.add(item);
                        return;
                      }
                      
                      // Create conversion element directly and insert it in the price-container
                      const conversionSpan = this._createConversionElement(conversions);
                      
                      // Insert after the price element, inside the price-container
                      try {
                        priceContainer.appendChild(conversionSpan);
                        this.processedElements.add(priceEl);
                        this.processedElements.add(priceContainer);
                        this.processedElements.add(item);
                        this._log(`Convertili: ✅ Inserted conversion for basket summary item ${index}`);
                      } catch (err) {
                        this._log(`Convertili: ❌ Failed to insert conversion for summary item ${index}:`, err);
                      }
                    } else {
                      this._log(`Convertili: Invalid parsed price for summary item ${index}:`, parsed);
                    }
                  }
                } else {
                  this._log(`Convertili: No price element or already processed in summary item ${index}`);
                }
              } else {
                this._log(`Convertili: No price-container in summary item ${index}`);
              }
            });
            
            // Handle order total separately
            const orderTotal = basketSummary.querySelector('.order-total');
            if (orderTotal && !this.processedElements.has(orderTotal)) {
              const totalPrice = orderTotal.querySelector('.price');
              if (totalPrice && !this.processedElements.has(totalPrice)) {
                const text = totalPrice.textContent?.trim();
                this._log('Convertili: Processing order total:', text);
                
                if (text && text.includes('TL')) {
                  const parsed = this.parsePrice(text);
                  if (!isNaN(parsed) && parsed >= 1) {
                    const conversions = this.targetCurrencies.map(currency => {
                      const rate = this.exchangeRates[currency];
                      if (!this._isValidRate(rate)) {
                        this._log(`Convertili: Invalid rate for ${currency}:`, rate);
                        return null;
                      }
                      const convertedAmount = parsed / rate;
                      return convertedAmount.toFixed(2) + ' ' + currency;
                    }).filter(Boolean).join(' | ');
                    
                    this._log('Convertili: Creating conversion for order total:', conversions);
                    
                    // Check if conversion already exists
                    const existingConversion = orderTotal.querySelector('.convertili-conversion');
                    if (existingConversion) {
                      this._log('Convertili: Conversion already exists in order total, skipping');
                      this.processedElements.add(totalPrice);
                      this.processedElements.add(orderTotal);
                      return;
                    }
                    
                    // Create and insert conversion element directly
                    const conversionSpan = this._createConversionElement(conversions);
                    try {
                      orderTotal.appendChild(conversionSpan);
                      this.processedElements.add(totalPrice);
                      this.processedElements.add(orderTotal);
                      this._log('Convertili: ✅ Inserted conversion for basket order total');
                    } catch (err) {
                      this._log('Convertili: ❌ Failed to insert order total conversion:', err);
                    }
                  }
                }
              }
            }
          }

          // Main product price in basket item
          const basketPrices = basketRoot.querySelectorAll('.basket-product-price-text, .basket-product-price, .basket-product-price-text.price-decreased-color');
          basketPrices.forEach(priceEl => {
            if (this.processedElements.has(priceEl)) return;
            const text = priceEl.textContent?.trim();
            if (text && (text.includes('TL') || text.match(/\d+[\.,]\d+|\d+\s*TL/))) {
              this._log('Convertili: Found basket price element:', text);
              const parsed = this.parsePrice(text);
              if (!isNaN(parsed) && parsed >= 1) {
                const conversions = this.targetCurrencies.map(currency => {
                  const rate = this.exchangeRates[currency];
                  if (!this._isValidRate(rate)) {
                    this._log(`Convertili: Invalid rate for ${currency}:`, rate);
                    return null;
                  }
                  const convertedAmount = parsed / rate;
                  return convertedAmount.toFixed(2) + ' ' + currency;
                }).filter(Boolean).join(' | ');

                // Prefer inline insertion for basket items (append after price text)
                const inserted = this.insertConversion(priceEl, conversions);
                if (inserted) {
                  // Mark this exact element as processed to avoid reprocessing
                  this.processedElements.add(priceEl);
                  // Only mark this exact element as processed (avoid overbroad container marks)
                  try { priceEl.classList && priceEl.classList.add('convertili-processed'); } catch(e){}
                  this._log('Convertili: Inserted conversion for basket price');
                }
              }
            }
          });

          // Savings badge (e.g., '50 TL') inside basket item
          const savingPrices = basketRoot.querySelectorAll('.basket-item-saving-badge-wrapper .savings-price, .savings-price');
          savingPrices.forEach(sv => {
            if (this.processedElements.has(sv)) return;
            const text = sv.textContent?.trim();
            if (text && text.includes('TL')) {
              this._log('Convertili: Found basket savings price:', text);
              const parsed = this.parsePrice(text);
              if (!isNaN(parsed) && parsed >= 1) {
                const conversions = this.targetCurrencies.map(currency => {
                  const rate = this.exchangeRates[currency];
                  const convertedAmount = parsed / rate;
                  return convertedAmount.toFixed(2) + ' ' + currency;
                }).join(' | ');

                const inserted = this.insertConversion(sv, conversions);
                if (inserted) {
                  // Mark the savings element and its container as processed
                  this.processedElements.add(sv);
                  const savingContainer = sv.closest('.basket-item-saving-badge-wrapper, .basket-item-saving-badge, .merchant-item-container');
                  if (savingContainer) {
                    this.processedElements.add(savingContainer);
                    try { savingContainer.classList && savingContainer.classList.add('convertili-processed'); } catch(e){}
                  }
                  try { sv.classList && sv.classList.add('convertili-processed'); } catch(e){}
                  this._log('Convertili: Inserted conversion for basket savings');
                }
              }
            }
          });
        }
      } catch (basketErr) {
        this._error('Convertili: Error processing basket prices:', basketErr);
      }

      // Handle TY Plus price containers (broader approach for other structures)
  const tyPlusContainers = this._cachedQuery('.ty-plus-price', 500);
      tyPlusContainers.forEach(container => {
        if (this.processedElements.has(container)) return;
        
        // Look for price elements within the container
        const priceElements = container.querySelectorAll('span, div');
        priceElements.forEach(element => {
          if (!this.processedElements.has(element)) {
            const text = element.textContent || '';
            if (text && this.tlRegex.test(text)) {
              this.tlRegex.lastIndex = 0;
              if (this.processElementPrice(element, text)) {
                this.processedElements.add(element);
              }
            }
          }
        });
        
        this.processedElements.add(container);
      });
      
      // Handle specific discount price classes
      const discountSelectors = [
        '.ty-plus-price-discounted-price',
        '.ty-plus-price-original-price', 
        '.lowest-price .price-view span',
        '.price-view .discounted'
      ];
      
      discountSelectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(element => {
          if (!this.processedElements.has(element)) {
            const text = element.textContent || '';
            if (text && this.tlRegex.test(text)) {
              this.tlRegex.lastIndex = 0;
              if (this.processElementPrice(element, text)) {
                this.processedElements.add(element);
              }
            }
          }
        });
      });
      
    } catch (error) {
      this._error('Convertili: Error processing Trendyol discounts:', error);
    }
  }

  // Special handler for Sahibinden price structures
  processSahibindenPrices() {
    try {
      // Handle main classified price wrapper (most specific first)
  const classifiedPrices = this._cachedQuery('.classified-price-wrapper', 500);
      classifiedPrices.forEach(element => {
        if (!this.processedElements.has(element)) {
          const text = element.textContent || '';
          if (text && this.tlRegex.test(text)) {
            this.tlRegex.lastIndex = 0;
            if (this.processElementPrice(element, text)) {
              this.processedElements.add(element);
              // Also mark parent elements to prevent double processing
              let parent = element.parentNode;
              while (parent && parent !== document && parent.nodeType === Node.ELEMENT_NODE) {
                this.processedElements.add(parent);
                parent = parent.parentNode;
              }
            }
          }
        }
      });
      
      // Handle search results table price containers
  const searchResultPrices = this._cachedQuery('.classified-price-container span, .searchResultsPriceValue span', 500);
      searchResultPrices.forEach(element => {
        if (!this.processedElements.has(element)) {
          const text = element.textContent || '';
          if (text && this.tlRegex.test(text)) {
            this.tlRegex.lastIndex = 0;
            if (this.processElementPrice(element, text)) {
              this.processedElements.add(element);
            }
          }
        }
      });
      
      // Handle favorites page prices (new structure)
  const favoritesPrices = this._cachedQuery('.favorite-feature-price-position, .has-price-history-mobile-default', 500);
      this._log('Convertili: Found Sahibinden favorites prices:', favoritesPrices.length);
      
      favoritesPrices.forEach((element, index) => {
        if (this.processedElements.has(element)) {
          this._log(`Convertili: Favorite ${index} already processed`);
          return;
        }
        
        // Check if this element already has a conversion
        const existingConversion = element.querySelector('.convertili-conversion') || 
                                    element.parentNode?.querySelector('.convertili-conversion');
        if (existingConversion) {
          this._log(`Convertili: Favorite ${index} already has conversion, marking as processed`);
          this.processedElements.add(element);
          return;
        }
        
        const text = element.textContent?.trim();
        this._log(`Convertili: Processing favorite ${index}:`, text);
        
        if (text && text.includes('TL')) {
          const parsed = this.parsePrice(text);
          if (!isNaN(parsed) && parsed >= 1) {
            const conversions = this.targetCurrencies.map(currency => {
              const rate = this.exchangeRates[currency];
              if (!this._isValidRate(rate)) {
                this._log(`Convertili: Invalid rate for ${currency}:`, rate);
                return null;
              }
              const convertedAmount = parsed / rate;
              return convertedAmount.toFixed(2) + ' ' + currency;
            }).filter(Boolean).join(' | ');
            
            this._log(`Convertili: Creating conversion for favorite ${index}:`, conversions);
            
            // Create conversion element and insert it inside .va-container, after .va-price
            const conversionSpan = this._createConversionElement(conversions);
            
            // Find the .va-price parent container
            const vaPriceContainer = element.closest('.va-price');
            const vaContainer = element.closest('.va-container');
            
            if (vaPriceContainer && vaContainer) {
              // Insert after .va-price, inside .va-container
              if (vaPriceContainer.nextSibling) {
                vaContainer.insertBefore(conversionSpan, vaPriceContainer.nextSibling);
              } else {
                vaContainer.appendChild(conversionSpan);
              }
              this.processedElements.add(element);
              this.processedElements.add(vaPriceContainer);
              this.processedElements.add(vaContainer);
              this._log(`Convertili: ✅ Inserted conversion for favorite ${index}`);
            } else {
              this._log(`Convertili: ❌ Could not find va-price or va-container for favorite ${index}`);
            }
          }
        }
      });
      
    } catch (error) {
      this._error('Convertili: Error processing Sahibinden prices:', error);
    }
  }

  insertConversion(node, conversions) {
    try {
      const parent = node.parentNode;
      if (!parent || !document.contains(parent)) return false;
      // Prepare the exact conversion text for comparison
      const conversionText = '(' + conversions + ')';

      // Quick scan: look up the ancestor chain and nearby siblings for identical conversions
      let anc = node;
      for (let depth = 0; depth < 5 && anc; depth++) {
        try {
          const existing = anc.querySelectorAll && anc.querySelectorAll('.convertili-conversion');
          if (existing && existing.length) {
            for (const ex of existing) {
              if (ex.textContent && ex.textContent.trim() === conversionText) {
                // Found identical conversion nearby
                return false;
              }
            }
          }
        } catch (e) {}
        anc = anc.parentNode;
      }

      // Enhanced duplicate detection - check surrounding area for existing conversions
      const checkForExistingConversion = (element) => {
        // Extra guard: if parent already contains any conversion elements, we will check below
        // Check next sibling
        if (element.nextSibling && element.nextSibling.classList && 
            element.nextSibling.classList.contains('convertili-conversion')) {
          return true;
        }
        // Check parent's next sibling (for nested structures)
        if (element.parentNode && element.parentNode.nextSibling && 
            element.parentNode.nextSibling.classList && 
            element.parentNode.nextSibling.classList.contains('convertili-conversion')) {
          return true;
        }
        // Check if any DIRECT SIBLING already has a conversion (not descendants)
        // This prevents blocking insertions when conversions exist elsewhere in parent
        if (element.parentNode) {
          const directSiblings = Array.from(element.parentNode.children);
          const hasConversionSibling = directSiblings.some(sibling => 
            sibling !== element && sibling.classList && sibling.classList.contains('convertili-conversion')
          );
          if (hasConversionSibling) {
            this._log('Convertili: Found conversion as direct sibling, skipping');
            return true;
          }
        }
        
        // Special check for Akakce nested price structures to prevent double conversions
        if (window.location.hostname.includes('akakce.com')) {
          // Always skip up_v8 (unit prices) for Akakce
          if (element.classList.contains('up_v8')) {
            this._log('Convertili: Skipping Akakce unit price (up_v8) in batch');
            return true;
          }
          
          // Check if this is a nested price element (pt_v8 inside pb_v8)
          const isNested = element.closest('.pb_v8') && element.classList.contains('pt_v8');
          if (isNested) {
            this._log('Convertili: Skipping nested Akakce pt_v8 inside pb_v8');
            return true;
          }
          
          // Check if parent container already has conversion
          const priceContainer = element.closest('.pb_v8, .pt_v8, .up_v8');
          if (priceContainer && priceContainer !== element) {
            const hasConversion = priceContainer.querySelector('.convertili-conversion');
            if (hasConversion) {
              this._log('Convertili: Skipping - parent price container already has conversion');
              return true;
            }
          }
          
          // Check in wider container scope for Akakce - be more aggressive
          const container = element.closest('.bb_w');
          if (container) {
            const existingConversions = container.querySelectorAll('.convertili-conversion');
            if (existingConversions.length > 0) {
              this._log('Convertili: Skipping - Akakce container already has conversion');
              return true;
            }
          }
        }
        
        // For Trendyol, be less aggressive - allow multiple conversions in same container
        if (window.location.hostname.includes('trendyol.com')) {
          // If any sibling or parent already has a conversion with same text, skip
          try {
            const siblings = Array.from(element.parentNode?.children || []);
            for (const s of siblings) {
              if (s.classList && s.classList.contains('convertili-conversion')) {
                const text = s.textContent?.trim();
                if (text === conversionText) return true;
              }
            }
            const parentMatches = element.parentNode && element.parentNode.querySelectorAll('.convertili-conversion') || [];
            for (const p of parentMatches) {
              if (p.textContent?.trim() === conversionText) return true;
            }
          } catch (e) {}
          // Don't check parent containers for Trendyol
          return false;
        }
        
        return false;
      };
      
      if (checkForExistingConversion(node)) {
        return false; // Already processed or identical conversion found nearby
      }

      // Additional robust nearby check: scan parent, parent's parent, and merchant-item container
      // for existing conversion elements with the same data-conversions, aria-label, or identical text.
      try {
        const nearbyRoots = [];
        if (parent) nearbyRoots.push(parent);
        if (parent && parent.parentNode) nearbyRoots.push(parent.parentNode);
        const merchantAncestor = node.closest && node.closest('.merchant-item, .merchant-item-container, .merchant-group');
        if (merchantAncestor) nearbyRoots.push(merchantAncestor);
        // Also include a small neighborhood: the parent's next sibling and previous sibling
        if (parent && parent.nextElementSibling) nearbyRoots.push(parent.nextElementSibling);
        if (parent && parent.previousElementSibling) nearbyRoots.push(parent.previousElementSibling);

        const normalize = (s) => (s || '').toString().replace(/\s+/g, ' ').trim();

        for (const root of nearbyRoots) {
          try {
            if (!root || !root.querySelectorAll) continue;
            const found = root.querySelectorAll('.convertili-conversion');
            for (const ex of found) {
              if (!ex) continue;
              const exData = (ex.dataset && ex.dataset.conversions) || null;
              const exAria = ex.getAttribute && ex.getAttribute('aria-label');
              const exText = ex.textContent && normalize(ex.textContent);
              const targetText = normalize('(' + conversions + ')');
              const targetAria = normalize('Converted prices: ' + conversions);

              // Compare dataset, aria-label, and visible text (all normalized)
              if ((exData && normalize(exData) === normalize(conversions)) ||
                  (exAria && normalize(exAria) === targetAria) ||
                  (exText && exText === targetText) ) {
                // Found identical conversion nearby — skip insertion
                return false;
              }
            }
          } catch (e) {}
        }
      } catch (e) {}

      // If we have a merchant-like ancestor, do a final conservative check across it
      try {
        const merchantRoot = node.closest && node.closest('.merchant-item, .merchant-item-container, .merchant-group, #sd-basket');
        if (merchantRoot && merchantRoot.querySelectorAll) {
          const all = merchantRoot.querySelectorAll('.convertili-conversion');
          for (const ex of all) {
            try {
              const exAria = ex.getAttribute && ex.getAttribute('aria-label');
              const exData = (ex.dataset && ex.dataset.conversions) || null;
              const exText = (ex.textContent || '').toString().replace(/\s+/g, ' ').trim();
              if ((exData && exData.toString().replace(/\s+/g, ' ').trim() === conversions.toString().replace(/\s+/g, ' ').trim()) ||
                  (exAria && exAria.indexOf(conversions) !== -1) ||
                  (exText && exText === '(' + conversions + ')')) {
                return false;
              }
            } catch (e) {}
          }
        }
      } catch (e) {}
      
  const conversionSpan = this._createConversionElement(conversions);
      
      // Prefer inserting inside the basket product price container when present
      let insertionTarget = parent;
      try {
        const basketContainer = node.closest && node.closest('.basket-product-price');
        if (basketContainer) {
          insertionTarget = basketContainer;
        }
      } catch (e) {}

      // Handle different page structures
      if (insertionTarget && insertionTarget.classList) {
        // If the chosen insertion target already contains an identical conversion, skip
        try {
          const existingInTarget = insertionTarget.querySelectorAll && insertionTarget.querySelectorAll('.convertili-conversion');
          if (existingInTarget && existingInTarget.length) {
            for (const ex of existingInTarget) {
              const exData = (ex.dataset && ex.dataset.conversions) || null;
              const exText = ex.textContent && ex.textContent.trim();
              if ((exData && exData.toString().replace(/\s+/g, ' ').trim() === conversions.toString().replace(/\s+/g, ' ').trim()) ||
                  (exText && exText === conversionText)) {
                return false;
              }
            }
          }
        } catch (e) {}

        // Sahibinden search results
        if (insertionTarget.classList.contains('searchResultsPriceValue') || 
            insertionTarget.classList.contains('classified-price-container')) {
          insertionTarget.appendChild(conversionSpan);
        }
        // Sahibinden favorites - insert conversion text directly inside the price paragraph
        else if (insertionTarget.classList.contains('favorite-feature-price-position') || 
                 insertionTarget.classList.contains('has-price-history-mobile-default')) {
          // Insert conversion text directly inside the price paragraph with a line break
          const currentText = insertionTarget.textContent.trim();
          insertionTarget.innerHTML = currentText + '<br><span class="convertili-conversion-inline">(' + conversions + ')</span>';
          return true; // Skip the normal div creation since we're using inline text
        }
        else {
          // For general cases, if we selected a basket container, try to insert after its price text
          if (insertionTarget && insertionTarget.classList && insertionTarget.classList.contains('basket-product-price')) {
            const anchor = insertionTarget.querySelector('.basket-product-price-text') || insertionTarget.querySelector('.price-decreased-color') || null;
            if (anchor && anchor.parentNode) {
              if (anchor.nextSibling) {
                anchor.parentNode.insertBefore(conversionSpan, anchor.nextSibling);
              } else {
                anchor.parentNode.appendChild(conversionSpan);
              }
            } else {
              // Fallback to appending inside the basket container
              insertionTarget.appendChild(conversionSpan);
            }
          } else {
            // For single product pages, insert right after the price element (parent is insertionTarget)
            if (node.nextSibling) {
              insertionTarget.insertBefore(conversionSpan, node.nextSibling);
            } else {
              insertionTarget.appendChild(conversionSpan);
            }
          }
        }
      } else {
        // Fallback for elements without classList
        if (node.nextSibling) {
          parent.insertBefore(conversionSpan, node.nextSibling);
        } else {
          parent.appendChild(conversionSpan);
        }
      }

      // Conversion added successfully
      // Tag the inserted node with a unique id so we can keep it while removing duplicates
      try {
        const uniqueId = 'convertili-' + Date.now() + '-' + Math.random().toString(36).slice(2,8);
        try { conversionSpan.dataset.cid = uniqueId; } catch(e) {}
      } catch (e) {}

      // Cleanup: remove any pending batch updates that would insert the same conversion
      try {
        // Only remove pending conversions that are an exact text match (avoid removing other valid pending inserts)
        this.pendingConversions = this.pendingConversions.filter(item => {
          try {
            if (item.conversions === conversions) return false;
          } catch (e) {}
          return true;
        });
      } catch (cleanupErr) {
        // Silent cleanup failure
      }

      // Post-insert dedupe: remove other identical conversion nodes in the same merchant/basket container.
      const doDedupe = () => {
        try {
          const merchantRoot = node.closest && node.closest('.merchant-item, .merchant-item-container, .merchant-group, #sd-basket');
          const scope = merchantRoot || parent || document.body;
          if (!scope || !scope.querySelectorAll) return;
          const all = Array.from(scope.querySelectorAll('.convertili-conversion'));
          for (const ex of all) {
            try {
              if (ex === conversionSpan) continue; // keep the one we just added
              const exData = (ex.dataset && ex.dataset.conversions) || null;
              const exAria = ex.getAttribute && ex.getAttribute('aria-label');
              const exText = (ex.textContent || '').toString().replace(/\s+/g, ' ').trim();
              const targetText = '(' + conversions + ')';
              if ((exData && exData.toString().replace(/\s+/g, ' ').trim() === conversions.toString().replace(/\s+/g, ' ').trim()) ||
                  (exAria && exAria.indexOf(conversions) !== -1) ||
                  (exText && exText === targetText)) {
                try { ex.remove(); } catch (e) { try { ex.parentNode && ex.parentNode.removeChild(ex); } catch(e2){} }
              }
            } catch (e) {}
          }
        } catch (e) {}
      };

      // Run dedupe immediately and again shortly after to catch React re-renders
      try { doDedupe(); } catch(e){}
      try { this.safeSetTimeout(() => { try { doDedupe(); } catch(e){} }, 250); } catch(e) {}

      return true;
    } catch (insertError) {
      this._error('Convertili: Insert error:', insertError);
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
      const maxNodes = SimpleCurrencyConverter.MAX_TEXT_NODES;
      while ((node = walker.nextNode()) && count < maxNodes) {
        if (node.textContent && node.textContent.trim()) {
          textNodes.push(node);
          count++;
        }
      }
      // Scanning text nodes
      return textNodes;
    } catch (error) {
      this._error('Convertili: Error getting text nodes:', error);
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
        // Skip rating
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
      // Skip count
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
      'ty-plus-price', 'lowest-price', 'price-wrapper', // Trendyol discount classes
      'ty-plus-price-discounted-price', 'ty-plus-price-original-price', // TY Plus specific
      'classified-price-wrapper', 'classifiedInfo', // Sahibinden price classes
      'classified-price-container', 'searchResultsPriceValue', // Sahibinden search results
      'favorite-feature-price-position', 'has-price-history-mobile-default', // Sahibinden favorites
      'product-price', 'listing-price', 'up_v8' // unit price class for akakce
    ];
    
    const isPriceClass = priceClasses.some(priceClass => 
      className.toLowerCase().includes(priceClass.toLowerCase())
    );
    
    if (isPriceClass) {
      // Found price element
      return true;
    }
    
    return false;
  }

  parsePrice(priceText) {
    // Debug logging for Trendyol
    if (window.location.hostname.includes('trendyol.com')) {
      this._log('📊 Convertili: parsePrice input:', priceText);
    }
    
  // Fast path: remove currency symbols efficiently and normalize separators
  let cleanText = priceText.replace(/<[^>]*>/g, '').trim();
  // Replace non-breaking spaces and narrow no-break spaces with normal space
  cleanText = cleanText.replace(/[\u00A0\u202F\u2007\u2009]/g, ' ');
  // Remove currency symbols and stray letters
  cleanText = cleanText.replace(/[₺TLTND\s]/gi, '').trim();
    
    if (window.location.hostname.includes('trendyol.com')) {
      this._log('📊 Convertili: parsePrice cleaned:', cleanText);
    }
    
    // Optimized Turkish number format parsing
    
    // Case 1: Mixed format with dots and commas (1.044,90)
    if (cleanText.includes('.') && cleanText.includes(',')) {
      const commaIndex = cleanText.lastIndexOf(',');
      const beforeComma = cleanText.substring(0, commaIndex);
      const afterComma = cleanText.substring(commaIndex + 1);
      
      if (afterComma.length <= 2) {
        const integerPart = beforeComma.replace(/\./g, '');
        const result = parseFloat(integerPart + '.' + afterComma);
        if (window.location.hostname.includes('trendyol.com')) {
          this._log('📊 Convertili: parsePrice result (case 1):', result);
        }
        return result;
      }
    }
    
    // Case 2: Only comma present - optimized logic
    if (cleanText.includes(',')) {
      const commaIndex = cleanText.indexOf(',');
      const beforeComma = cleanText.substring(0, commaIndex);
      const afterComma = cleanText.substring(commaIndex + 1);
      
      // Fast check: if 2 digits after comma and no dots before, it's decimal
      if (afterComma.length === 2 && beforeComma.length <= 3 && !beforeComma.includes('.')) {
        const result = parseFloat(beforeComma + '.' + afterComma);
        if (window.location.hostname.includes('trendyol.com')) {
          this._log('📊 Convertili: parsePrice result (case 2a):', result);
        }
        return result;
      } else {
        // Thousands separator
        const result = parseFloat(cleanText.replace(/,/g, ''));
        if (window.location.hostname.includes('trendyol.com')) {
          this._log('📊 Convertili: parsePrice result (case 2b):', result);
        }
        return result;
      }
    }
    
    // Case 3: Only dots present (Turkish thousands: 1.999.000)
    if (cleanText.includes('.')) {
      const result = parseFloat(cleanText.replace(/\./g, ''));
      if (window.location.hostname.includes('trendyol.com')) {
        this._log('📊 Convertili: parsePrice result (case 3):', result);
      }
      return result;
    }
    
    const result = parseFloat(cleanText);
    if (window.location.hostname.includes('trendyol.com')) {
      this._log('📊 Convertili: parsePrice result (final):', result);
    }
    return result;
  }

  createConversionDisplay(originalPrice, price) {
    const conversions = this.targetCurrencies.map(currency => {
      const rate = this.exchangeRates[currency];
      if (!this._isValidRate(rate)) {
        this._log(`Convertili: Invalid rate for ${currency}:`, rate);
        return null;
      }
      const convertedAmount = price / rate; // Back to division
      return convertedAmount.toFixed(2) + ' ' + currency;
    }).filter(Boolean).join(' | ');
    return originalPrice + ' <span class="convertili-conversion">' + conversions + '</span>';
  }

  // Quick Copy/Share Feature - Copy converted prices to clipboard
  async copyToClipboard(conversions, element) {
    try {
      // Clean up the conversions text (remove parentheses)
      const cleanConversions = conversions.replace(/[()]/g, '');
      
      // Try modern clipboard API first
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(cleanConversions);
        this.showCopyFeedback(element, 'Copied!');
        this.trackCopy(); // Track copy action
      } else {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = cleanConversions;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        const successful = document.execCommand('copy');
        document.body.removeChild(textArea);
        
        if (successful) {
          this.showCopyFeedback(element, 'Copied!');
          this.trackCopy(); // Track copy action
        } else {
          this.showCopyFeedback(element, 'Copy failed');
        }
      }
    } catch (error) {
      this._error('Convertili: Copy failed:', error);
      this.showCopyFeedback(element, 'Copy failed');
    }
  }

  // Show visual feedback when copying
  showCopyFeedback(element, message) {
    // Add copied class for animation
    element.classList.add('copied');
    
    // Store original text
    const originalText = element.textContent;
    
    // Show feedback message
    element.textContent = message;
    
    // Reset after animation
    this.safeSetTimeout(() => {
      element.classList.remove('copied');
      element.textContent = originalText;
    }, SimpleCurrencyConverter.COPY_FEEDBACK_DURATION_MS);
  }

  async fetchRatesAsync() {
    // Attempt to fetch live rates; on failure try cached rates, then fall back to safe defaults
    try {
      // Try a couple of times with exponential backoff before giving up
      let response = null;
      let lastFetchError = null;
      const attempts = SimpleCurrencyConverter.FETCH_RETRY_ATTEMPTS;
      const baseDelay = SimpleCurrencyConverter.FETCH_RETRY_BASE_DELAY_MS;

      for (let attempt = 0; attempt < attempts; attempt++) {
        const controller = new AbortController();
        const timeoutMs = SimpleCurrencyConverter.FETCH_TIMEOUT_MS;
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
        try {
          response = await fetch('https://api.exchangerate-api.com/v4/latest/TRY', { signal: controller.signal });
          clearTimeout(timeoutId);
          if (response && response.ok) {
            const data = await response.json();
            // Round to 2 decimal places to prevent excessive precision in storage/display
            this.exchangeRates = {
              EUR: parseFloat((1 / data.rates.EUR).toFixed(2)),
              USD: parseFloat((1 / data.rates.USD).toFixed(2)),
              TND: parseFloat((1 / data.rates.TND).toFixed(2)),
              TND_TO_EUR: parseFloat((data.rates.TND / data.rates.EUR).toFixed(4)),
              TND_TO_USD: parseFloat((data.rates.TND / data.rates.USD).toFixed(4))
            };

            const now = Date.now();
            this.lastRateUpdate = now; // Store fresh timestamp for freshness indicator

            // Cache the rates if chrome.storage is available (defensive)
            try {
              if (chrome && chrome.storage && chrome.storage.local && chrome.storage.local.set) {
                await chrome.storage.local.set({
                  convertili_rates: this.exchangeRates,
                  convertili_cache_time: now
                });
              }
            } catch (storageErr) {
              // Non-fatal: continue with in-memory rates
              this._warn('Convertili: Failed to persist rates to storage:', storageErr);
            }
            return;
          }
          // non-ok -> record and try again
          lastFetchError = new Error('Non-OK response: ' + (response && response.status));
        } catch (err) {
          lastFetchError = err;
          try { clearTimeout(timeoutId); } catch(e){}
        }
        // if not last attempt, wait a bit
        if (attempt < attempts - 1) {
          await new Promise(r => setTimeout(r, baseDelay * Math.pow(2, attempt)));
        }
      }

      // After retries, if we didn't return with live rates, try cached storage before fallback
      this._warn('Convertili: Rate fetch failed after retries:', lastFetchError && (lastFetchError.message || lastFetchError));
      try {
        if (chrome && chrome.storage && chrome.storage.local && chrome.storage.local.get) {
          const stored = await chrome.storage.local.get(['convertili_rates', 'convertili_cache_time']);
          const cachedRates = stored && stored.convertili_rates;
          const cacheTime = stored && stored.convertili_cache_time;
          if (cachedRates && this._isValidRate(cachedRates.EUR) && this._isValidRate(cachedRates.USD) && this._isValidRate(cachedRates.TND)) {
            this.exchangeRates = cachedRates;
            this.lastRateUpdate = cacheTime || Date.now();
            this._log('Convertili: Using cached exchange rates from storage');
            return;
          }
        }
      } catch (storageReadErr) {
        this._warn('Convertili: Failed to read cached rates from storage:', storageReadErr);
      }

      // Try asking the background script to fetch rates (may bypass page CORS restrictions)
      try {
        if (chrome && chrome.runtime && chrome.runtime.sendMessage) {
          const bgResp = await new Promise((resolve) => {
            try {
              chrome.runtime.sendMessage({ action: 'convertili_fetch_rates' }, (resp) => resolve(resp));
            } catch (e) { resolve(null); }
          });
          if (bgResp && bgResp.rates) {
            const r = bgResp.rates;
            if (this._isValidRate(r.EUR) && this._isValidRate(r.USD) && this._isValidRate(r.TND)) {
              this.exchangeRates = r;
              this.lastRateUpdate = bgResp.cacheTime || Date.now();
              this._log('Convertili: Using rates fetched by background script');
              return;
            }
          }
        }
      } catch (bgErr) {
        this._warn('Convertili: Background fetch attempt failed:', bgErr);
      }

      // As a final resort set sensible defaults
      this._ensureFallbackRates();
    } catch (error) {
      // Fetch failed (network, timeout, abort). Try cached rates first, then fallback.
      this._warn('Convertili: fetchRatesAsync failed:', error && (error.message || error));
      try {
        if (chrome && chrome.storage && chrome.storage.local && chrome.storage.local.get) {
          const stored = await chrome.storage.local.get(['convertili_rates', 'convertili_cache_time']);
          const cachedRates = stored && stored.convertili_rates;
          const cacheTime = stored && stored.convertili_cache_time;
          if (cachedRates && this._isValidRate(cachedRates.EUR) && this._isValidRate(cachedRates.USD) && this._isValidRate(cachedRates.TND)) {
            this.exchangeRates = cachedRates;
            this.lastRateUpdate = cacheTime || Date.now();
            this._log('Convertili: Using cached exchange rates from storage after fetch failure');
            return;
          }
        }
      } catch (storageErr) {
        this._warn('Convertili: Failed to read cached rates from storage after fetch failure:', storageErr);
      }

      // No cached rates available or invalid - use hardcoded safe defaults
      this._ensureFallbackRates();
    }
  }

  // Ensure exchangeRates has sensible defaults to avoid divide-by-undefined errors
  _ensureFallbackRates() {
    try {
      if (!this.exchangeRates || !this.exchangeRates.EUR || !this.exchangeRates.USD || !this.exchangeRates.TND) {
        // Keep these numbers in TRY per currency (consistent with constructor defaults)
        this.exchangeRates = this.exchangeRates || {};
        this.exchangeRates.EUR = this.exchangeRates.EUR || 32.5;
        this.exchangeRates.USD = this.exchangeRates.USD || 29.8;
        this.exchangeRates.TND = this.exchangeRates.TND || 9.65;
        this.exchangeRates.TND_TO_EUR = this.exchangeRates.TND_TO_EUR || (this.exchangeRates.TND / this.exchangeRates.EUR);
        this.exchangeRates.TND_TO_USD = this.exchangeRates.TND_TO_USD || (this.exchangeRates.TND / this.exchangeRates.USD);
      }
    } catch (e) {
      // Very defensive: set basic defaults
      this.exchangeRates = {
        EUR: 32.5,
        USD: 29.8,
        TND: 9.65,
        TND_TO_EUR: 9.65 / 32.5,
        TND_TO_USD: 9.65 / 29.8
      };
    }
  }
}

// Safe initialization with conservative timing
function initializeConverter() {
  try {
    if (window.convertiliInstance) {
      // Cleanup existing instance before creating new one
      window.convertiliInstance.cleanup();
    }
    
    // Additional safety check - ensure page is fully ready
    if (document.readyState === 'loading') {
      setTimeout(initializeConverter, 1000);
      return;
    }
    
    window.convertiliInstance = new SimpleCurrencyConverter();
  } catch (error) {
    // Use raw console for global scope errors
    if (console && console.error) console.error('Convertili: Failed to initialize:', error);
  }
}

// Very conservative initialization to avoid blocking page load
setTimeout(() => {
  if (document.readyState !== 'loading') {
    initializeConverter();
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(initializeConverter, 2000); // Extra delay
    });
  }
}, 1500); // Initial delay to ensure page stability

// Listen for settings changes
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  try {
    if (message.action === 'toggleChanged' || message.type === 'APPLY_SETTINGS') {
      // Instead of reloading, reinitialize the converter
      if (window.convertiliInstance && !window.convertiliInstance.isDestroyed) {
        window.convertiliInstance.loadSettings().then(() => {
          if (window.convertiliInstance.isEnabled) {
            window.convertiliInstance.startConversion();
          }
          sendResponse({ status: 'ok' });
        }).catch((error) => {
          sendResponse({ status: 'error', error: error.message });
        });
        return true; // Required for async sendResponse
      }
    }
    sendResponse({ status: 'ok' });
  } catch (error) {
    // Use raw console for message handler errors
    if (console && console.error) console.error('Convertili: Error handling message:', error);
    sendResponse({ status: 'error', error: error.message });
  }
  return true; // Keep channel open for async response
});

// NOTE: beforeunload cleanup is handled by setupCleanup() inside the class
// No need for duplicate global listener
