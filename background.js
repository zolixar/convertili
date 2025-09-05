// Proxy copy of dist/background.js for Chrome "Load unpacked" when root is selected
// Original runtime file lives in dist/background.js

chrome.runtime.onInstalled.addListener((details) => {
  console.log('Convertili extension installed/updated (root proxy):', details.reason);
});

// Import the real worker via dynamic import (not allowed in MV3), so keep a lightweight proxy.
// The real background code executes from dist/background.js when loading dist/ directly.

// Minimal message handler to forward to storage
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request && request.action === 'ping') {
    sendResponse({ pong: true });
  }
});
