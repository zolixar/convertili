// Simple Convertili Background Script
console.log('Convertili service worker starting...');

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Convertili installed:', details.reason);
  
  if (details.reason === 'install') {
    // Set default settings
    chrome.storage.sync.set({
      convertili_enabled: true,
      convertili_currencies: ['EUR', 'USD', 'TND']
    });
  }
});

// Handle messages from content scripts (if needed)
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request);
  
  // Handle any background tasks if needed
  if (request.action === 'ping') {
    sendResponse({ status: 'ok' });
  }
});
