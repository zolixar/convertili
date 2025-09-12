/**
 * Convertili - Turkish Lira Price Converter
 * Content script for detecting and converting TRY prices to multiple currencies
 */

class CurrencyConverter {
  constructor() {
    this.exchangeRates = {};
    this.targetCurrencies = ['EUR', 'TND', 'USD']; // Default currencies
    // default provider URLs
    this.defaultProviderUrls = [
      'https://api.exchangerate-api.com/v4/latest/TRY'
    ];

    // apiProviders will be built from configured provider URLs (loaded from storage)
    this.apiProviders = [];
    this.cacheKey = 'convertili_rates';
    this.cacheTimeKey = 'convertili_cache_time';
    this.settingsKey = 'convertili_currencies';
    this.enabledKey = 'convertili_enabled';
    this.offlineModeKey = 'convertili_offline_mode';
    this.manualRatesKey = 'convertili_manual_rates';
    this.siteSettingsKey = 'convertili_site_settings';
    this.cacheTimeout = 3600000; // 1 hour in milliseconds
    this.processedElements = new WeakSet();
    this.isEnabled = true;
    this.isReplaceMode = false;
    this.isOfflineMode = false;
    this.manualRates = {};
    this.siteSettings = {};
    this.currentHostname = window.location.hostname;
    this.language = 'en';
    this.numberFormat = 'en';
    this.displayMode = 'inline';
    this.priceTrackingEnabled = true; // New feature flag
    this.trackedPrices = new Map(); // Store tracked prices
    this.shoppingAssistantEnabled = true; // Smart shopping recommendations
    this.priceAnalysisCache = new Map(); // Cache for price analysis
    this.performanceMetrics = {
      scanCount: 0,
      conversionCount: 0,
      avgScanTime: 0,
      lastScanTime: 0
    }; // Performance monitoring
    
    // Site-specific configurations
    this.siteConfig = this.detectSite();
    
    // Enhanced Turkish price patterns for different sites
    this.pricePatterns = [
      /(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?)\s*[₺]/g, // 1.234,56 ₺ or 1,234.56 ₺
      /[₺]\s*(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?)/g, // ₺ 1.234,56
      /(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?)\s*TL/gi, // 1.234,56 TL
      /(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?)\s*Türk\s*Lirası/gi, // 1.234,56 Türk Lirası
      // Additional patterns for specific sites
      />(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?)\s*TL</gi, // >1.234,56 TL (Sahibinden)
      /(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?)<[^>]*>TL/gi // 1.234,56<something>TL (Akakce)
    ];
    
    // Listen for messages from popup (only in Chrome extension environment)
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'currenciesChanged') {
          console.log('Convertili: Currency selection changed to:', request.currencies);
          this.targetCurrencies = request.currencies;
          this.processedElements = new WeakSet(); // Reset processed elements
          this.removeAllConversions(); // Remove existing conversions first
          console.log('Convertili: Starting re-scan with new currencies...');
          this.scanAndConvertPrices(); // Re-scan with new currencies
        } else if (request.action === 'toggleChanged' || request.action === 'toggleEnabled') {
          this.isEnabled = request.enabled;
          if (request.enabled) {
            this.scanAndConvertPrices();
          } else {
            this.removeAllConversions();
          }
        } else if (request.action === 'toggleReplaceMode') {
          this.isReplaceMode = request.replaceMode;
          // Re-process all elements with new mode
          this.processedElements = new WeakSet();
          this.removeAllConversions();
          if (this.isEnabled) {
            this.scanAndConvertPrices();
          }
        } else if (request.action === 'offlineModeChanged') {
          this.isOfflineMode = request.offlineMode;
        } else if (request.action === 'manualRatesChanged') {
          this.manualRates = request.manualRates;
          this.processedElements = new WeakSet(); // Reset processed elements
          this.scanAndConvertPrices(); // Re-scan with new rates
        } else if (request.action === 'refreshRates') {
          this.loadExchangeRates(true); // Force refresh
          this.processedElements = new WeakSet();
          this.scanAndConvertPrices();
        } else if (request.action === 'providersChanged') {
          if (request.providers && Array.isArray(request.providers)) {
            this.buildProvidersFromUrls(request.providers);
            // Refresh rates using new providers
            this.loadExchangeRates(true);
          }
        } else if (request.action === 'siteSettingsChanged') {
          if (request.hostname === this.currentHostname) {
            this.siteSettings[request.hostname] = request.settings;
            this.processedElements = new WeakSet();
            this.scanAndConvertPrices();
          }
        } else if (request.action === 'testSelectors') {
          this.testCustomSelectors(request.selectors);
        } else if (request.action === 'languageChanged') {
          this.language = request.language;
        } else if (request.action === 'formatChanged') {
          this.numberFormat = request.format;
          this.processedElements = new WeakSet();
          this.scanAndConvertPrices();
        } else if (request.action === 'displayModeChanged') {
          this.displayMode = request.displayMode;
          this.processedElements = new WeakSet();
          this.scanAndConvertPrices();
        } else if (request.action === 'trackingToggled') {
          this.priceTrackingEnabled = request.enabled;
        } else if (request.action === 'shoppingAssistantToggled') {
          this.shoppingAssistantEnabled = request.enabled;
        } else if (request.action === 'getPriceAlerts') {
          this.checkPriceAlerts();
        } else if (request.action === 'debugHighlightPrices') {
          this.debugHighlightPrices();
        } else if (request.action === 'debugShowParsingInfo') {
          this.debugShowParsingInfo();
        } else if (request.action === 'debugClearHighlights') {
          this.debugClearHighlights();
        } else if (request.action === 'getPerformanceStats') {
          sendResponse({
            success: true,
            stats: {
              ...this.performanceMetrics,
              conversionCount: this.performanceMetrics.conversionCount || 0
            }
          });
          return true; // Keep message channel open for async response
        }
      });
    }
    
    //initialising
    this.init();
  }

  buildProvidersFromUrls(urls) {
    // Accept either array of strings (urls) or array of objects {name,url,key}
    this.apiProviders = urls.map((entry, idx) => {
      if (typeof entry === 'string') {
        return {
          name: `Provider ${idx+1}`,
          url: entry,
          parser: (data) => data && data.rates ? data.rates : (data && data.quotes ? Object.fromEntries(Object.keys(data.quotes).map(k => [k.replace('TRY',''), data.quotes[k]])) : {})
        };
      }
      const url = entry.key && entry.url ? entry.url.replace('{API_KEY}', encodeURIComponent(entry.key)).replace('YOUR_API_KEY', encodeURIComponent(entry.key)) : entry.url;
      return {
        name: entry.name || `Provider ${idx+1}`,
        url,
        parser: (data) => data && data.rates ? data.rates : (data && data.quotes ? Object.fromEntries(Object.keys(data.quotes).map(k => [k.replace('TRY',''), data.quotes[k]])) : {})
      };
    });
  }

  detectSite() {
    const hostname = window.location.hostname.toLowerCase();
    
    if (hostname.includes('trendyol.com')) {
      return {
        name: 'trendyol',
        priceSelectors: [
          '.current-price__current',
          '.basket-price-discounted',
          '.original-price',
          '.discounted-price',
          '.sponsored-product-price .original-price',
          '.sponsored-product-price .discounted-price'
        ],
        containerSelectors: ['.price-wrapper', '.current-price', '.sponsored-product-price-wrapper']
      };
    } else if (hostname.includes('akakce.com')) {
      return {
        name: 'akakce',
        priceSelectors: [
          '.pt_v8',
          '.pt_v9',
          '.pb_v8'
        ],
        containerSelectors: ['.pb_v8', '.iC']
      };
    } else if (hostname.includes('sahibinden.com')) {
      return {
        name: 'sahibinden',
        priceSelectors: [
          '.classified-price-container span',
          '.searchResultsPriceValue span'
        ],
        containerSelectors: ['.classified-price-container', '.searchResultsPriceValue']
      };
    }
    
    return {
      name: 'generic',
      priceSelectors: [],
      containerSelectors: []
    };
  }
  async init() {
    try {
      // Load user preferences first
      await this.loadUserPreferences();
      
      // Only proceed if enabled
      if (!this.isEnabled) {
        return;
      }
      
      await this.loadExchangeRates();
      this.scanAndConvertPrices();
      this.setupMutationObserver();
    } catch (error) {
      console.error('Convertili initialization failed:', error);
    }
  }

  async loadUserPreferences() {
    return new Promise((resolve) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        // Test environment - use defaults
        resolve();
        return;
      }
      
      // Load sync settings (user preferences)
      chrome.storage.sync.get([
        this.settingsKey, 
        this.enabledKey, 
        'convertili_replace_mode',
        this.offlineModeKey,
        this.siteSettingsKey,
        'convertili_language',
        'convertili_number_format',
        'convertili_display_mode',
        'convertili_price_tracking',
        'convertili_shopping_assistant'
      ], (syncResult) => {
        // Load local settings (cache and manual rates)
        chrome.storage.local.get([
          this.manualRatesKey
        ], (localResult) => {
          const result = { ...syncResult, ...localResult };
          
          if (result[this.settingsKey]) {
            this.targetCurrencies = result[this.settingsKey];
          }
          if (result[this.enabledKey] !== undefined) {
            this.isEnabled = result[this.enabledKey];
          }
          if (result.convertili_replace_mode !== undefined) {
            this.isReplaceMode = result.convertili_replace_mode;
          }
          if (result[this.offlineModeKey] !== undefined) {
            this.isOfflineMode = result[this.offlineModeKey];
          }
          if (result[this.manualRatesKey]) {
            this.manualRates = result[this.manualRatesKey];
          }
          if (result[this.siteSettingsKey]) {
            this.siteSettings = result[this.siteSettingsKey];
          }
          if (result.convertili_language) {
            this.language = result.convertili_language;
          }
          if (result.convertili_number_format) {
            this.numberFormat = result.convertili_number_format;
          }
          if (result.convertili_display_mode) {
            this.displayMode = result.convertili_display_mode;
          }
          if (result.convertili_price_tracking !== undefined) {
            this.priceTrackingEnabled = result.convertili_price_tracking;
          }
          if (result.convertili_shopping_assistant !== undefined) {
            this.shoppingAssistantEnabled = result.convertili_shopping_assistant;
          }
          resolve();
        });
      });
    });
  }

  async loadExchangeRates(forceRefresh = false) {
    try {
      // Ensure apiProviders are populated from storage if empty
      if ((!this.apiProviders || this.apiProviders.length === 0) && typeof chrome !== 'undefined' && chrome.storage) {
        const synced = await new Promise(resolve => chrome.storage.sync.get(['convertili_providers'], resolve));
        const urls = (synced && synced.convertili_providers && Array.isArray(synced.convertili_providers) && synced.convertili_providers.length > 0)
          ? synced.convertili_providers : this.defaultProviderUrls;
        this.buildProvidersFromUrls(urls);
      }
      // If offline mode is enabled, use manual rates only
      if (this.isOfflineMode && Object.keys(this.manualRates).length > 0) {
        this.exchangeRates = { ...this.manualRates };
        return;
      }

      // Check cache first (unless force refresh)
      if (!forceRefresh) {
        const cached = await this.getCachedRates();
        if (cached && this.isCacheValid(cached.timestamp)) {
          this.exchangeRates = cached.rates;
          // Merge with manual rates if any
          if (Object.keys(this.manualRates).length > 0) {
            this.exchangeRates = { ...this.exchangeRates, ...this.manualRates };
          }
          return;
        }
      }

      // Skip API call if offline mode is enabled
      if (this.isOfflineMode) {
        console.log('Offline mode enabled, using cached or manual rates only');
        return;
      }

  // Try multiple providers in order
  const rates = await this.fetchFromMultipleProviders();
      if (rates) {
        this.exchangeRates = rates;
        
        // Merge with manual rates if any
        if (Object.keys(this.manualRates).length > 0) {
          this.exchangeRates = { ...this.exchangeRates, ...this.manualRates };
        }
        
  // Cache the rates (wait for storage write)
  await this.cacheRates(rates);
      } else {
        throw new Error('All API providers failed');
      }
      
    } catch (error) {
      console.warn('Failed to fetch exchange rates:', error);
      
      // Fallback to cached rates if available
      const cached = await this.getCachedRates();
      if (cached) {
        this.exchangeRates = cached.rates;
        // Merge with manual rates if any
        if (Object.keys(this.manualRates).length > 0) {
          this.exchangeRates = { ...this.exchangeRates, ...this.manualRates };
        }
        console.log('Using cached exchange rates');
      } else {
        // Use manual rates if available, otherwise fallback rates
        if (Object.keys(this.manualRates).length > 0) {
          this.exchangeRates = { ...this.manualRates };
          console.log('Using manual exchange rates');
        } else {
          // Fallback rates (approximate)
          this.exchangeRates = {
            'EUR': 0.029,
            'TND': 0.094,
            'USD': 0.030,
            'GBP': 0.025,
            'CHF': 0.027,
            'CAD': 0.041,
            'AUD': 0.045,
            'JPY': 4.35
          };
          console.warn('Using fallback exchange rates');
        }
      }
    }
  }

  async fetchFromMultipleProviders() {
    // helper: fetch with timeout
    const fetchWithTimeout = (url, timeout = 8000) => {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), timeout);
      return fetch(url, { signal: controller.signal }).finally(() => clearTimeout(id));
    };

    for (const provider of this.apiProviders) {
      try {
        // Skip providers with an obvious placeholder key
        if (provider.url && provider.url.includes('YOUR_API_KEY')) {
          console.warn(`${provider.name} skipped due to missing API key`);
          continue;
        }

        console.log(`Trying ${provider.name}...`);
        const response = await fetchWithTimeout(provider.url, 8000);

        if (!response || !response.ok) {
          console.warn(`${provider.name} returned HTTP ${response ? response.status : 'no response'}`);
          continue;
        }

        let data;
        try {
          data = await response.json();
        } catch (err) {
          console.warn(`${provider.name} returned invalid JSON`, err);
          continue;
        }

        const allRates = provider.parser(data) || {};

        // Extract only the currencies we need
        const relevantRates = {};
        let foundAny = false;

        this.targetCurrencies.forEach(currency => {
          if (allRates[currency]) {
            relevantRates[currency] = allRates[currency];
            foundAny = true;
          }
        });

        if (foundAny) {
          console.log(`Successfully fetched rates from ${provider.name}`);
          return relevantRates;
        }
      } catch (error) {
        console.warn(`${provider.name} failed:`, error);
        continue;
      }
    }

    return null;
  }
  
  async getCachedRates() {
    return new Promise((resolve) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        resolve(null);
        return;
      }
      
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
    return new Promise((resolve) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        resolve();
        return;
      }
      
      chrome.storage.local.set({
        [this.cacheKey]: rates,
        [this.cacheTimeKey]: timestamp
      }, () => resolve());
    });
  }

  // Helper method for getting storage data with async/await support
  async getStorageData(key, defaultValue = null) {
    return new Promise((resolve) => {
      if (typeof chrome === 'undefined' || !chrome.storage) {
        resolve({ [key]: defaultValue });
        return;
      }
      
      // First try sync storage
      chrome.storage.sync.get([key], (syncResult) => {
        if (syncResult[key] !== undefined) {
          resolve(syncResult);
        } else {
          // Fallback to local storage
          chrome.storage.local.get([key], (localResult) => {
            if (localResult[key] !== undefined) {
              resolve(localResult);
            } else {
              resolve({ [key]: defaultValue });
            }
          });
        }
      });
    });
  }

  isCacheValid(timestamp) {
    return Date.now() - timestamp < this.cacheTimeout;
  }
  parseTurkishPrice(priceText) {
    // Remove currency symbols and clean text
    let cleanText = priceText.replace(/[₺TLTürk Lirası<>]/gi, '').trim();
    
    // Handle different number formats
    // Turkish format: 1.234,56 (dot for thousands, comma for decimal)
    // English format: 1,234.56 (comma for thousands, dot for decimal)
    
    if (cleanText.includes(',') && cleanText.includes('.')) {
      // Determine which format by checking position
      const lastDotIndex = cleanText.lastIndexOf('.');
      const lastCommaIndex = cleanText.lastIndexOf(',');
      
      if (lastCommaIndex > lastDotIndex) {
        // Turkish format: 1.234,56
        cleanText = cleanText.replace(/\./g, '').replace(',', '.');
      } else {
        // English format: 1,234.56
        cleanText = cleanText.replace(/,/g, '');
      }
    } else if (cleanText.includes(',')) {
      // Check if it's decimal or thousands separator
      const parts = cleanText.split(',');
      if (parts.length === 2 && parts[1].length <= 2) {
        // Decimal separator: 1234,56
        cleanText = cleanText.replace(',', '.');
      } else {
        // Thousands separator: 1,234
        cleanText = cleanText.replace(/,/g, '');
      }
    } else if (cleanText.includes('.')) {
      // Check if it's decimal or thousands separator
      const parts = cleanText.split('.');
      if (parts.length === 2 && parts[1].length <= 2) {
        // Decimal separator: 1234.56 - keep as is
      } else {
        // Thousands separator: 1.234 or 1.234.567
        cleanText = cleanText.replace(/\./g, '');
      }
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
      'USD': '$',
      'GBP': '£',
      'CHF': 'CHF',
      'CAD': 'C$',
      'AUD': 'A$',
      'JPY': '¥'
    };

    let formatted;
    
    // Special formatting for Japanese Yen (no decimals)
    if (currency === 'JPY') {
      formatted = Math.round(amount);
    } else {
      formatted = amount;
    }

    // Apply number formatting based on user preference
    let formattedString;
    if (this.numberFormat === 'tr') {
      // Turkish format: 1.234,56
      if (currency === 'JPY') {
        formattedString = formatted.toLocaleString('tr-TR', {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0
        });
      } else {
        formattedString = formatted.toLocaleString('tr-TR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });
      }
    } else if (this.numberFormat === 'ar') {
      // Arabic format
      if (currency === 'JPY') {
        formattedString = formatted.toLocaleString('ar-TN', {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0
        });
      } else {
        formattedString = formatted.toLocaleString('ar-TN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });
      }
    } else {
      // English format: 1,234.56
      if (currency === 'JPY') {
        formattedString = formatted.toLocaleString('en-US', {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0
        });
      } else {
        formattedString = formatted.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });
      }
    }

    return `${formattedString} ${symbols[currency] || currency}`;
  }

  removeAllConversions() {
    console.log('Convertili: Starting removal of all conversions...');
    
    // Use a more aggressive approach - find ALL elements that could be conversions
    const allElements = document.querySelectorAll('*');
    let totalRemoved = 0;
    
    allElements.forEach(element => {
      // Check for conversion markers
      if (element.hasAttribute('data-convertili') || 
          element.classList.contains('convertili-conversion') ||
          element.classList.contains('convertili-item') ||
          (element.tagName === 'SPAN' && element.textContent && 
           (element.textContent.includes('€') || element.textContent.includes('$') || 
            element.textContent.includes('CHF') || element.textContent.includes('د.ت') || 
            element.textContent.includes('£')) &&
           /\d+[\.,]\d+/.test(element.textContent) &&
           element.className.includes('convertili'))) {
        console.log('Convertili: Removing conversion element:', element.textContent);
        
        // Also remove any previous text node that might be a space
        const previousSibling = element.previousSibling;
        if (previousSibling && previousSibling.nodeType === Node.TEXT_NODE && 
            previousSibling.textContent.trim() === '') {
          previousSibling.remove();
        }
        
        element.remove();
        totalRemoved++;
      }
    });
    
    console.log(`Convertili: Removed ${totalRemoved} conversion elements`);
    
    // Restore replaced prices to their original content
    const replacedElements = document.querySelectorAll('[data-convertili-replaced]');
    console.log(`Convertili: Found ${replacedElements.length} replaced elements to restore`);
    replacedElements.forEach(element => {
      const originalText = element.getAttribute('data-convertili-original');
      if (originalText) {
        element.textContent = originalText;
        element.removeAttribute('data-convertili-replaced');
        element.removeAttribute('data-convertili-currency');
        element.removeAttribute('data-convertili-original-price');
        element.removeAttribute('data-convertili-original');
        element.classList.remove('convertili-replaced');
        element.removeAttribute('title');
      }
    });
    
    // Clear processed elements set
    this.processedElements = new WeakSet();
    
    console.log('Convertili: All conversions removed and processed elements cleared');
  }

  createConversionElement(conversions, inline = false, originalPrice = null, originalElement = null) {
    const container = document.createElement('span');
    container.className = `convertili-conversion ${this.siteConfig.name}`;
    // Ensure the container sits inline with the price and has breathing room
    container.style.display = 'inline-block';
    container.style.marginLeft = '10px';
    
    // Ensure conversions is an object with valid entries
    if (!conversions || typeof conversions !== 'object' || Object.keys(conversions).length === 0) {
      console.warn('Convertili: Invalid conversions object:', conversions);
      return null;
    }
    
    console.log('Convertili: Creating conversion element with conversions:', conversions);
    
    const conversionTexts = Object.entries(conversions)
      .filter(([currency, amount]) => {
        // Filter out invalid entries
        return currency && !isNaN(amount) && amount > 0;
      })
      .map(([currency, amount]) => {
        const formatted = this.formatCurrency(amount, currency);
        console.log(`Convertili: Formatted ${currency} ${amount} as: ${formatted}`);
        return formatted;
      });

    if (conversionTexts.length === 0) {
      console.warn('Convertili: No valid conversions to display');
      return null;
    }

    console.log('Convertili: Conversion texts array:', conversionTexts);

    // Create separate inline spans for each conversion and add spacing
    // This avoids cramped concatenation and gives a consistent gap between prices
    conversionTexts.forEach((txt, idx) => {
      const item = document.createElement('span');
      item.className = 'convertili-item';
      item.textContent = txt;
      // Inline-block so margin applies horizontally; adjust spacing here
      item.style.display = 'inline-block';
      item.style.marginRight = '10px';
      // Slight visual de-emphasis for secondary items
      if (idx > 0) {
        item.style.opacity = '0.95';
      }
      container.appendChild(item);
    });

    console.log('Convertili: Created conversion elements with spacing');
    
    container.setAttribute('data-convertili', 'true');
    container.title = `Converted from TRY: ${conversionTexts.join(', ')}`;
    
    // Add track button if price tracking is enabled and we have original price
    if (this.priceTrackingEnabled && originalPrice && originalElement) {
      const trackButton = this.createTrackButton(originalPrice, conversions, originalElement);
      if (trackButton) {
        container.appendChild(trackButton);
      }
    }
    
    // Update conversion count for performance tracking
    this.performanceMetrics.conversionCount = (this.performanceMetrics.conversionCount || 0) + Object.keys(conversions).length;
    
    // Smart Shopping Assistant Analysis (run in background)
    if (this.shoppingAssistantEnabled && originalPrice && originalElement) {
      setTimeout(() => {
        this.analyzeProductPrice(originalPrice, conversions, originalElement);
      }, 800); // Delay to avoid blocking UI
    }
    
    // Accessibility: expose conversions to assistive tech
    try {
      const ariaText = Object.entries(conversions).map(([c, a]) => `${c} ${this.formatCurrency(a, c)}`).join(', ');
      container.setAttribute('role', 'note');
      container.setAttribute('aria-label', `Converted amounts: ${ariaText}`);
    } catch (e) {
      // ignore formatting errors
    }
    return container;
  }

  replacePriceWithConversion(element, originalPrice, conversions, originalText) {
    // Store original content for potential restoration
    if (!element.hasAttribute('data-convertili-original')) {
      element.setAttribute('data-convertili-original', originalText);
    }
    
    // Get the first (primary) target currency conversion
    const primaryCurrency = this.targetCurrencies[0] || 'EUR';
    const convertedAmount = conversions[primaryCurrency];
    
    if (convertedAmount) {
      const newPrice = this.formatCurrency(convertedAmount, primaryCurrency);
      
      // Replace the price in the text content while preserving the structure
      const priceRegex = /(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?)\s*[₺TL]/gi;
      let newText = originalText.replace(priceRegex, newPrice);
      
      // If no replacement was made, try simpler patterns
      if (newText === originalText) {
        // Try to replace just the number part
        const numberMatch = originalText.match(/(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?)/);
        if (numberMatch) {
          newText = originalText.replace(numberMatch[0], convertedAmount.toFixed(2));
        }
      }
      
      // Update the element content
      element.textContent = newText;
      element.setAttribute('data-convertili-replaced', 'true');
      element.setAttribute('data-convertili-currency', primaryCurrency);
      element.setAttribute('data-convertili-original-price', originalPrice.toString());
      
      // Add visual indicator for replaced prices with animation
      element.classList.add('convertili-replaced', 'replacing');
      
      // Remove animation class after animation completes
      setTimeout(() => {
        element.classList.remove('replacing');
      }, 800);
      
      // Add tooltip showing conversion details
      const allConversions = Object.entries(conversions)
        .map(([curr, amt]) => `${this.formatCurrency(amt, curr)}`)
        .join(', ');
      element.title = `Original: ${this.formatPrice(originalPrice)} TRY → Converted: ${allConversions}`;
    }
  }

  processElementContent(element) {
    if (this.processedElements.has(element)) return;

    const originalText = element.textContent;
    const priceValue = this.parseTurkishPrice(originalText);
    
    if (priceValue && priceValue > 0) {
      const conversions = this.convertPrice(priceValue);
      
      if (Object.keys(conversions).length > 0) {
        if (this.isReplaceMode) {
          // Replace mode: Replace the original price with the target currency
          this.replacePriceWithConversion(element, priceValue, conversions, originalText);
        } else {
          // Normal mode: Add conversion alongside original price
          const conversionElement = this.createConversionElement(conversions, true, priceValue, element);
          
          // Check if this element or its parent already has conversion elements
          const existingConversion = element.querySelector('[data-convertili]') || 
                                    element.parentElement?.querySelector('[data-convertili]');
          
          if (!existingConversion && conversionElement) {
            // Add a space before the conversion element
            const spaceNode = document.createTextNode(' ');
            
            // For specific sites, append conversion differently
            if (this.siteConfig.name === 'trendyol') {
              element.appendChild(spaceNode);
              element.appendChild(conversionElement);
            } else if (this.siteConfig.name === 'akakce') {
              // For Akakce, try to append to price container
              const container = element.closest('.pb_v8') || element.parentElement;
              if (container && !container.querySelector('[data-convertili]')) {
                container.appendChild(spaceNode);
                container.appendChild(conversionElement);
              }
            } else if (this.siteConfig.name === 'sahibinden') {
              // For Sahibinden, append to price container
              const container = element.closest('.classified-price-container') || element.parentElement;
              if (container && !container.querySelector('[data-convertili]')) {
                container.appendChild(spaceNode);
                container.appendChild(conversionElement);
              }
            } else {
              // Generic approach - only append if no existing conversion
              if (!element.querySelector('[data-convertili]')) {
                element.appendChild(spaceNode);
                element.appendChild(conversionElement);
              }
            }
          } else {
            console.log('Convertili: Skipped adding conversion - already exists for element:', element);
          }
        }
        
        this.processedElements.add(element);
      }
    }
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
            const conversionElement = this.createConversionElement(conversions, false, priceValue, null);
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
    // Check if conversion is enabled
    if (!this.isEnabled) {
      return;
    }
    
    // Check site-specific settings
    const currentSiteSetting = this.siteSettings[this.currentHostname];
    if (currentSiteSetting && currentSiteSetting.enabled === false) {
      return;
    }
    
    // Performance monitoring
    const scanStartTime = performance.now();
    
    try {
      this.scanForPrices();
    } catch (error) {
      console.error('Convertili price scanning error:', error);
    } finally {
      // Update performance metrics
      const scanTime = performance.now() - scanStartTime;
      this.performanceMetrics.scanCount++;
      this.performanceMetrics.lastScanTime = scanTime;
      this.performanceMetrics.avgScanTime = 
        (this.performanceMetrics.avgScanTime * (this.performanceMetrics.scanCount - 1) + scanTime) / 
        this.performanceMetrics.scanCount;
        
      // Log performance warning if scan takes too long
      if (scanTime > 100) {
        console.warn(`Convertili: Slow scan detected (${scanTime.toFixed(2)}ms) - Consider optimizing selectors`);
      }
    }
  }

  scanForPrices() {
    const currentSiteSetting = this.siteSettings[this.currentHostname];
    
    // Get selectors to use
    let selectorsToUse = [];
    
    // Add custom selectors if available
    if (currentSiteSetting && currentSiteSetting.selectors && currentSiteSetting.selectors.length > 0) {
      selectorsToUse = currentSiteSetting.selectors;
    } else if (this.siteConfig.priceSelectors.length > 0) {
      selectorsToUse = this.siteConfig.priceSelectors;
    }
    
    // First, try site-specific or custom selectors
    if (selectorsToUse.length > 0) {
      selectorsToUse.forEach(selector => {
        try {
          const elements = document.querySelectorAll(selector);
          elements.forEach(element => {
            if (!this.processedElements.has(element) && 
                !element.querySelector('[data-convertili]')) {
              this.processElementContent(element);
            }
          });
        } catch (error) {
          console.warn(`Invalid selector: ${selector}`, error);
        }
      });
    }

    // Fallback to generic text node scanning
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

  testCustomSelectors(selectors) {
    // Remove any existing test highlights
    document.querySelectorAll('.convertili-test-highlight').forEach(el => {
      el.classList.remove('convertili-test-highlight');
    });
    
    // Add test highlighting
    const style = document.createElement('style');
    style.id = 'convertili-test-style';
    style.textContent = `
      .convertili-test-highlight {
        outline: 3px solid #ff6b6b !important;
        background-color: rgba(255, 107, 107, 0.1) !important;
      }
    `;
    
    // Remove existing test style
    const existingStyle = document.getElementById('convertili-test-style');
    if (existingStyle) {
      existingStyle.remove();
    }
    
    document.head.appendChild(style);
    
    // Highlight elements found by selectors
    let totalFound = 0;
    selectors.forEach(selector => {
      try {
        const elements = document.querySelectorAll(selector);
        elements.forEach(element => {
          element.classList.add('convertili-test-highlight');
          totalFound++;
        });
      } catch (error) {
        console.warn(`Invalid selector: ${selector}`, error);
      }
    });
    
    // Show notification
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #333;
      color: white;
      padding: 10px 15px;
      border-radius: 5px;
      z-index: 10000;
      font-family: Arial, sans-serif;
      font-size: 14px;
    `;
    notification.textContent = `Found ${totalFound} elements with custom selectors`;
    document.body.appendChild(notification);
    
    // Remove notification and highlights after 5 seconds
    setTimeout(() => {
      notification.remove();
      document.querySelectorAll('.convertili-test-highlight').forEach(el => {
        el.classList.remove('convertili-test-highlight');
      });
      if (style) {
        style.remove();
      }
    }, 5000);
  }

  debugHighlightPrices() {
    this.debugClearHighlights();
    
    const style = document.createElement('style');
    style.id = 'convertili-debug-style';
    style.textContent = `
      .convertili-debug-price {
        outline: 2px solid #4CAF50 !important;
        background-color: rgba(76, 175, 80, 0.1) !important;
      }
      .convertili-debug-converted {
        outline: 2px solid #2196F3 !important;
        background-color: rgba(33, 150, 243, 0.1) !important;
      }
    `;
    document.head.appendChild(style);
    
    // Highlight detected prices
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          const text = node.textContent;
          return /[₺]|TL|Türk\s*Lirası/i.test(text) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
      }
    );
    
    let foundPrices = 0;
    let node;
    while (node = walker.nextNode()) {
      if (node.parentElement) {
        node.parentElement.classList.add('convertili-debug-price');
        foundPrices++;
      }
    }
    
    // Highlight converted elements
    document.querySelectorAll('[data-convertili]').forEach(el => {
      el.classList.add('convertili-debug-converted');
    });
    
    this.showDebugNotification(`Found ${foundPrices} potential price elements`);
  }

  debugShowParsingInfo() {
    const info = {
      enabled: this.isEnabled,
      offlineMode: this.isOfflineMode,
      language: this.language,
      numberFormat: this.numberFormat,
      displayMode: this.displayMode,
      targetCurrencies: this.targetCurrencies,
      siteConfig: this.siteConfig.name,
      processedElementsCount: this.processedElements ? 'WeakSet (cannot count)' : 0,
      exchangeRatesCount: Object.keys(this.exchangeRates).length,
      manualRatesCount: Object.keys(this.manualRates).length,
      currentHostname: this.currentHostname
    };
    
    const infoText = Object.entries(info)
      .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
      .join('\n');
    
    this.showDebugNotification(`Convertili Debug Info:\n${infoText}`, 10000);
    console.log('Convertili Debug Info:', info);
  }

  debugClearHighlights() {
    // Remove debug styling
    const debugStyle = document.getElementById('convertili-debug-style');
    if (debugStyle) {
      debugStyle.remove();
    }
    
    // Remove debug classes
    document.querySelectorAll('.convertili-debug-price').forEach(el => {
      el.classList.remove('convertili-debug-price');
    });
    document.querySelectorAll('.convertili-debug-converted').forEach(el => {
      el.classList.remove('convertili-debug-converted');
    });
    
    this.showDebugNotification('Debug highlights cleared');
  }

  showDebugNotification(message, duration = 5000) {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #333;
      color: white;
      padding: 15px;
      border-radius: 5px;
      z-index: 10000;
      font-family: monospace;
      font-size: 12px;
      max-width: 300px;
      white-space: pre-wrap;
      word-break: break-word;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
      if (notification.parentNode) {
        notification.remove();
      }
    }, duration);
  }

  setupMutationObserver() {
    const observer = new MutationObserver((mutations) => {
      let shouldScan = false;
      const priceRegex = /[₺]|TL|Türk\s*Lirası|\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?/i;
      
      // Use for-of loops for better performance
      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          for (const node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) {
              const text = node.textContent || '';
              if (priceRegex.test(text)) {
                shouldScan = true;
                break; // Early exit for performance
              }
            }
          }
        } else if (mutation.type === 'characterData') {
          const text = mutation.target.textContent || '';
          if (priceRegex.test(text)) {
            shouldScan = true;
          }
        }
        
        if (shouldScan) break; // Early exit from mutations loop
      }

      if (shouldScan) {
        // Enhanced debouncing with performance optimization
        clearTimeout(this.scanTimeout);
        if (this.scanInProgress) return;
        this.scanTimeout = setTimeout(() => {
          this.scanInProgress = true;
          requestAnimationFrame(() => { // Use RAF for better performance
            this.scanAndConvertPrices();
            setTimeout(() => { this.scanInProgress = false; }, 300);
          });
        }, 250); // Reduced timeout for better responsiveness
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: false // Disable attribute observation for better performance
    });

    // Store observer reference for cleanup
    this.observer = observer;
  }

  // Price Tracking Feature Methods
  generatePriceId(price, url = window.location.href) {
    // Create unique ID for price tracking based on URL and price value
    const urlHash = btoa(url).substring(0, 16);
    const priceHash = btoa(price.toString()).substring(0, 8);
    return `${urlHash}_${priceHash}`;
  }

  async trackPrice(originalPrice, conversions, element) {
    if (!this.priceTrackingEnabled) return;
    
    const priceId = this.generatePriceId(originalPrice);
    const timestamp = Date.now();
    const productInfo = this.extractProductInfo(element);
    
    const priceEntry = {
      id: priceId,
      originalPrice: originalPrice,
      conversions: conversions,
      url: window.location.href,
      hostname: this.currentHostname,
      timestamp: timestamp,
      productInfo: productInfo,
      alertThresholds: {} // User can set alert thresholds per currency
    };
    
    // Load existing tracked prices
    const result = await this.getStorageData('convertili_tracked_prices', {});
    const trackedPrices = result.convertili_tracked_prices || {};
    
    // Add or update price entry
    if (!trackedPrices[priceId]) {
      trackedPrices[priceId] = {
        ...priceEntry,
        history: [{ price: originalPrice, conversions, timestamp }]
      };
    } else {
      // Update existing entry with new price point
      trackedPrices[priceId].history.push({ price: originalPrice, conversions, timestamp });
      trackedPrices[priceId].conversions = conversions; // Update current conversions
      
      // Keep only last 30 price points to prevent storage bloat
      if (trackedPrices[priceId].history.length > 30) {
        trackedPrices[priceId].history = trackedPrices[priceId].history.slice(-30);
      }
    }
    
    // Save updated tracked prices
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.set({ convertili_tracked_prices: trackedPrices });
    }
    
    return priceId;
  }

  extractProductInfo(element) {
    // Try to extract product name/title from page context
    let productName = '';
    
    // Try to find product title in common selectors
    const titleSelectors = [
      'h1', 'h2', '.product-title', '.product-name', 
      '[data-testid*="title"]', '.prdct-desc-cntnr-ttl',
      '.classified-detail-title', '.classifiedDetailTitle'
    ];
    
    for (const selector of titleSelectors) {
      const titleElement = document.querySelector(selector);
      if (titleElement && titleElement.textContent.trim()) {
        productName = titleElement.textContent.trim().substring(0, 100);
        break;
      }
    }
    
    // Fallback to page title
    if (!productName) {
      productName = document.title.substring(0, 100);
    }
    
    return {
      name: productName,
      extractedAt: Date.now()
    };
  }

  async checkPriceAlerts() {
    const result = await this.getStorageData('convertili_tracked_prices', {});
    const trackedPrices = result.convertili_tracked_prices || {};
    const alerts = [];
    
    Object.values(trackedPrices).forEach(item => {
      Object.entries(item.alertThresholds).forEach(([currency, threshold]) => {
        const currentPrice = item.conversions[currency];
        if (currentPrice && currentPrice <= threshold) {
          alerts.push({
            productName: item.productInfo.name,
            currency: currency,
            currentPrice: currentPrice,
            threshold: threshold,
            url: item.url,
            priceId: item.id
          });
        }
      });
    });
    
    // Send rich notifications for alerts
    if (alerts.length > 0 && typeof chrome !== 'undefined' && chrome.notifications) {
      alerts.forEach(alert => {
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icons/icon48.svg',
          title: '💰 Price Alert - Convertili',
          message: `${alert.productName} is now ${alert.currentPrice.toFixed(2)} ${alert.currency} (below your ${alert.threshold} threshold)`
        });
      });
    }
    
    return alerts;
  }

  createTrackButton(originalPrice, conversions, element) {
    if (!this.priceTrackingEnabled) return null;
    
    const trackButton = document.createElement('button');
    trackButton.innerHTML = '📊';
    trackButton.title = 'Track this price for alerts';
    trackButton.className = 'convertili-track-btn';
    trackButton.style.cssText = `
      background: linear-gradient(135deg, #FF6B35, #F7931E);
      border: none;
      border-radius: 4px;
      color: white;
      font-size: 12px;
      width: 22px;
      height: 22px;
      margin-left: 4px;
      cursor: pointer;
      box-shadow: 0 2px 4px rgba(255, 107, 53, 0.3);
      transition: all 0.2s ease;
    `;
    
    // Add hover effects
    trackButton.addEventListener('mouseenter', () => {
      trackButton.style.transform = 'scale(1.1)';
      trackButton.style.boxShadow = '0 4px 8px rgba(255, 107, 53, 0.4)';
    });
    
    trackButton.addEventListener('mouseleave', () => {
      trackButton.style.transform = 'scale(1)';
      trackButton.style.boxShadow = '0 2px 4px rgba(255, 107, 53, 0.3)';
    });
    
    trackButton.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      const priceId = await this.trackPrice(originalPrice, conversions, element);
      
      // Visual feedback
      trackButton.innerHTML = '✓';
      trackButton.style.background = 'linear-gradient(135deg, #4CAF50, #45a049)';
      trackButton.title = 'Price is being tracked!';
      
      // Show temporary notification
      this.showTrackingNotification('Price added to tracking!');
      
      setTimeout(() => {
        trackButton.innerHTML = '📊';
        trackButton.style.background = 'linear-gradient(135deg, #FF6B35, #F7931E)';
        trackButton.title = 'Track this price for alerts';
      }, 2000);
    });
    
    return trackButton;
  }

  // Smart Shopping Assistant - New Feature v3.2
  async analyzeProductPrice(originalPrice, conversions, element) {
    if (!this.shoppingAssistantEnabled) return null;
    
    try {
      const productInfo = this.extractProductInfo(element);
      const priceAnalysis = await this.performPriceAnalysis(originalPrice, conversions, productInfo);
      
      if (priceAnalysis.recommendation !== 'neutral') {
        this.showShoppingRecommendation(priceAnalysis, element);
      }
      
      return priceAnalysis;
    } catch (error) {
      console.warn('Shopping assistant analysis failed:', error);
      return null;
    }
  }

  async performPriceAnalysis(originalPrice, conversions, productInfo) {
    // Get historical price data for similar products
    const result = await this.getStorageData('convertili_tracked_prices', {});
    const trackedPrices = result.convertili_tracked_prices || {};
    
    // Find similar products on the same site
    const similarProducts = Object.values(trackedPrices).filter(item => 
      item.hostname === this.currentHostname &&
      Math.abs(item.originalPrice - originalPrice) / originalPrice < 0.3 // Within 30% price range
    );
    
    let recommendation = 'neutral';
    let confidence = 0;
    let reason = '';
    let savings = 0;
    
    if (similarProducts.length > 0) {
      // Calculate average price for similar products
      const avgPrice = similarProducts.reduce((sum, item) => sum + item.originalPrice, 0) / similarProducts.length;
      const priceDiff = (originalPrice - avgPrice) / avgPrice;
      
      if (priceDiff < -0.15) { // 15% below average
        recommendation = 'buy';
        confidence = Math.min(90, Math.abs(priceDiff) * 300);
        reason = `${Math.abs(priceDiff * 100).toFixed(0)}% below average price`;
        savings = avgPrice - originalPrice;
      } else if (priceDiff > 0.20) { // 20% above average
        recommendation = 'wait';
        confidence = Math.min(90, priceDiff * 250);
        reason = `${(priceDiff * 100).toFixed(0)}% above average price`;
      }
    }
    
    // Check current exchange rate trends
    const eurRate = conversions['EUR'];
    if (eurRate && await this.isExchangeRateFavorable('EUR')) {
      if (recommendation === 'neutral') {
        recommendation = 'consider';
        confidence = 60;
        reason = 'Favorable exchange rate for EUR';
      } else if (recommendation === 'buy') {
        confidence = Math.min(95, confidence + 15);
        reason += ' + favorable exchange rate';
      }
    }
    
    return {
      recommendation,
      confidence,
      reason,
      savings,
      avgPrice: similarProducts.length > 0 ? similarProducts.reduce((sum, item) => sum + item.originalPrice, 0) / similarProducts.length : null,
      sampleSize: similarProducts.length
    };
  }

  async isExchangeRateFavorable(currency) {
    // Simple analysis - in production would use historical exchange rate data
    const result = await this.getStorageData('convertili_rates', {});
    const currentRates = result.convertili_rates || {};
    const rate = currentRates[currency];
    
    // For now, consider it favorable if rate exists (could be enhanced with historical comparison)
    return rate && rate > 0;
  }

  showShoppingRecommendation(analysis, element) {
    // Create recommendation badge
    const badge = document.createElement('div');
    badge.className = 'convertili-shopping-recommendation';
    
    let badgeClass = '';
    let icon = '';
    let bgGradient = '';
    
    switch (analysis.recommendation) {
      case 'buy':
        badgeClass = 'recommendation-buy';
        icon = '🛒';
        bgGradient = 'linear-gradient(135deg, #10b981, #059669)';
        break;
      case 'wait':
        badgeClass = 'recommendation-wait';
        icon = '⏰';
        bgGradient = 'linear-gradient(135deg, #f59e0b, #d97706)';
        break;
      case 'consider':
        badgeClass = 'recommendation-consider';
        icon = '💡';
        bgGradient = 'linear-gradient(135deg, #3b82f6, #2563eb)';
        break;
    }
    
    badge.innerHTML = `
      <div class="rec-icon">${icon}</div>
      <div class="rec-content">
        <div class="rec-title">${this.getRecommendationTitle(analysis.recommendation)}</div>
        <div class="rec-reason">${analysis.reason}</div>
        <div class="rec-confidence">${analysis.confidence}% confidence</div>
      </div>
    `;
    
    badge.style.cssText = `
      position: absolute;
      top: -10px;
      right: -10px;
      background: ${bgGradient};
      color: white;
      padding: 8px 12px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 600;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
      z-index: 1000;
      min-width: 120px;
      backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.2);
      animation: slideInRecommendation 0.4s ease-out;
      cursor: pointer;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `;
    
    // Add CSS animation
    if (!document.getElementById('convertili-recommendation-styles')) {
      const style = document.createElement('style');
      style.id = 'convertili-recommendation-styles';
      style.textContent = `
        @keyframes slideInRecommendation {
          from { 
            opacity: 0; 
            transform: translateY(-10px) scale(0.9); 
          }
          to { 
            opacity: 1; 
            transform: translateY(0) scale(1); 
          }
        }
        .convertili-shopping-recommendation:hover {
          transform: scale(1.05) !important;
          transition: transform 0.2s ease !important;
        }
        .rec-icon {
          font-size: 16px;
          margin-bottom: 4px;
        }
        .rec-title {
          font-weight: 700;
          margin-bottom: 2px;
        }
        .rec-reason {
          font-size: 10px;
          opacity: 0.9;
          margin-bottom: 2px;
        }
        .rec-confidence {
          font-size: 9px;
          opacity: 0.8;
        }
      `;
      document.head.appendChild(style);
    }
    
    // Position relative to price element
    const priceElement = element.closest('[data-convertili-container]') || element;
    if (priceElement && priceElement.style) {
      priceElement.style.position = 'relative';
      priceElement.appendChild(badge);
      
      // Auto-hide after 8 seconds
      setTimeout(() => {
        if (badge.parentNode) {
          badge.style.transition = 'opacity 0.3s ease';
          badge.style.opacity = '0';
          setTimeout(() => {
            if (badge.parentNode) {
              badge.remove();
            }
          }, 300);
        }
      }, 8000);
    }
  }

  getRecommendationTitle(recommendation) {
    const titles = {
      'buy': 'Great Deal!',
      'wait': 'Consider Waiting',
      'consider': 'Good Timing'
    };
    return titles[recommendation] || 'Price Analysis';
  }

  showTrackingNotification(message) {
    // Create temporary notification
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: linear-gradient(135deg, #4CAF50, #45a049);
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(76, 175, 80, 0.3);
      z-index: 10000;
      font-family: Arial, sans-serif;
      font-size: 14px;
      animation: slideInRight 0.3s ease-out;
    `;
    
    // Add animation styles
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
      notification.remove();
      style.remove();
    }, 3000);
  }

  // Cleanup method for proper resource management
  cleanup() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this.scanTimeout) {
      clearTimeout(this.scanTimeout);
      this.scanTimeout = null;
    }
    this.processedElements = new WeakSet();
    this.trackedPrices.clear();
  }

  // Handle page unload for cleanup
  handlePageUnload() {
    this.cleanup();
  }
}

// Initialize the converter when the DOM is ready
let converterInstance;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    converterInstance = new CurrencyConverter();
  });
} else {
  converterInstance = new CurrencyConverter();
}

// Cleanup on page unload for better resource management
window.addEventListener('beforeunload', () => {
  if (converterInstance) {
    converterInstance.handlePageUnload();
  }
});

// CommonJS exports for tests
if (typeof module !== 'undefined' && module.exports) {
  // Mock Chrome API for tests
  global.chrome = {
    runtime: {
      onMessage: {
        addListener: jest ? jest.fn() : () => {}
      }
    },
    storage: {
      sync: {
        get: jest ? jest.fn() : () => {},
        set: jest ? jest.fn() : () => {}
      },
      local: {
        get: jest ? jest.fn() : () => {},
        set: jest ? jest.fn() : () => {}
      }
    }
  };
  
  // Create a temporary instance to access methods for testing
  const tempConverter = new CurrencyConverter();
  module.exports = { 
    parseTurkishPrice: (text) => tempConverter.parseTurkishPrice(text),
    fetchFromProviders: (providers, currencies) => {
      // Mock implementation for testing
      tempConverter.apiProviders = providers;
      return tempConverter.fetchFromMultipleProviders();
    },
    CurrencyConverter
  };
}
