/**
 * Convertili - Background Service Worker
 * Handles extension lifecycle and provides utility functions
 */

// Handle extension installation/update
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Convertili extension installed/updated:', details.reason);
  
  if (details.reason === 'install') {
    // Set default settings on first install
    chrome.storage.local.set({
      convertili_enabled: true,
      convertili_currencies: ['EUR', 'TND', 'USD'],
      convertili_display_mode: 'inline'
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
    // Update extension settings
    chrome.storage.local.set(request.settings, () => {
      sendResponse({ success: true });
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
