/**
 * Convertili - Background Service Worker
 * Handles extension lifecycle and provides utility functions
 */

// Service worker startup
console.log('Convertili service worker starting up...');

// Handle extension installation/update
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Convertili extension installed/updated:', details.reason);
  
  if (details.reason === 'install') {
    // Set default settings on first install using sync storage
    if (chrome.storage && chrome.storage.sync) {
      chrome.storage.sync.set({
        convertili_enabled: true,
        convertili_currencies: ['EUR', 'TND', 'USD'],
        convertili_offline_mode: false,
        convertili_site_settings: {},
        convertili_price_tracking: true,
        convertili_shopping_assistant: true
      });
    }
    
    // Keep local storage for cache and manual rates
    if (chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({
        convertili_manual_rates: {}
      });
    }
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
      if (key.includes('rates') || key.includes('cache_time') || key.includes('manual_rates')) localSettings[key] = request.settings[key];
      else syncSettings[key] = request.settings[key];
    });

    const tasks = [];
    if (Object.keys(syncSettings).length > 0) tasks.push(new Promise(r => chrome.storage.sync.set(syncSettings, r)));
    if (Object.keys(localSettings).length > 0) tasks.push(new Promise(r => chrome.storage.local.set(localSettings, r)));

    Promise.all(tasks).then(() => sendResponse({ success: true })).catch(err => sendResponse({ success: false, error: err && err.message }));
    return true;
  }
});

async function handleGetRates(sendResponse) {
  try {
    if (!chrome.storage || !chrome.storage.local) {
      sendResponse({
        success: false,
        error: 'Storage API not available'
      });
      return;
    }
    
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
// Use chrome.alarms to schedule periodic cleanup (MV3-friendly)
if (typeof chrome !== 'undefined' && chrome.alarms) {
  chrome.alarms.create('convertili-cleanup', { periodInMinutes: 60 });
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name !== 'convertili-cleanup') return;
    chrome.storage.local.get(['convertili_cache_time'], (result) => {
      if (result.convertili_cache_time) {
        const cacheAge = Date.now() - result.convertili_cache_time;
        const maxAge = 24 * 60 * 60 * 1000; // 24 hours
        if (cacheAge > maxAge) {
          chrome.storage.local.remove(['convertili_rates', 'convertili_cache_time'], () => {
            console.log('Convertili: Cleaned up old cache data');
          });
        }
      }
    });
  });
} else {
  console.warn('Convertili: chrome.alarms API not available');
}
