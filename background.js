/**
 * Convertili - Background Service Worker
 * Handles extension lifecycle and provides utility functions
 */

// Handle extension installation/update
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Convertili extension installed/updated:', details.reason);
  
  if (details.reason === 'install') {
    // Set default settings on first install using sync storage
    chrome.storage.sync.set({
      convertili_enabled: true,
      convertili_currencies: ['EUR', 'TND', 'USD'],
      convertili_offline_mode: false,
      convertili_site_settings: {}
    });
    
    // Keep local storage for cache and manual rates
    chrome.storage.local.set({
      convertili_manual_rates: {}
    });
  }
});

// Handle messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getRates') {
    // Helper to get exchange rates if needed by popup
    handleGetRates(sendResponse);
    return true; // Keep message channel open for async response
  }
  
  if (request.action === 'updateSettings') {
    // Update extension settings - use sync for user preferences, local for cache
    const syncSettings = {};
    const localSettings = {};
    
    Object.keys(request.settings).forEach(key => {
      if (key.includes('rates') || key.includes('cache_time') || key.includes('manual_rates')) {
        localSettings[key] = request.settings[key];
      } else {
        syncSettings[key] = request.settings[key];
      }
    });
    
    const promises = [];
    if (Object.keys(syncSettings).length > 0) {
      promises.push(new Promise(resolve => chrome.storage.sync.set(syncSettings, resolve)));
    }
    if (Object.keys(localSettings).length > 0) {
      promises.push(new Promise(resolve => chrome.storage.local.set(localSettings, resolve)));
    }
    
    Promise.all(promises).then(() => {
      sendResponse({ success: true });
    }).catch(error => {
      sendResponse({ success: false, error: error.message });
    });
    
    return true;
  }
});

async function handleGetRates(sendResponse) {
  try {
    const result = await chrome.storage.local.get([
      'convertili_rates',
      'convertili_cache_time'
    ]);
    
    sendResponse({
      success: true,
      rates: result.convertili_rates || null,
      cacheTime: result.convertili_cache_time || null
    });
  } catch (error) {
    sendResponse({
      success: false,
      error: error.message
    });
  }
}

// Periodic cleanup of old cache data
setInterval(() => {
  chrome.storage.local.get(['convertili_cache_time'], (result) => {
    if (result.convertili_cache_time) {
      const cacheAge = Date.now() - result.convertili_cache_time;
      const maxAge = 24 * 60 * 60 * 1000; // 24 hours
      
      if (cacheAge > maxAge) {
        chrome.storage.local.remove([
          'convertili_rates',
          'convertili_cache_time'
        ]);
        console.log('Convertili: Cleaned up old cache data');
      }
    }
  });
}, 60 * 60 * 1000); // Check every hour
