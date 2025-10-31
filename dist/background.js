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

// Handle keyboard shortcut commands
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'toggle-conversion') {
    try {
      // Get current settings
      const settings = await chrome.storage.sync.get(['convertili_enabled']);
      const currentlyEnabled = settings.convertili_enabled !== false;
      
      // Toggle the setting
      await chrome.storage.sync.set({ 
        convertili_enabled: !currentlyEnabled 
      });
      
      // Send message to all tabs to refresh conversions
      const tabs = await chrome.tabs.query({});
      for (const tab of tabs) {
        if (tab.url && !tab.url.startsWith('chrome://')) {
          try {
            await chrome.tabs.sendMessage(tab.id, {
              action: 'toggleChanged',
              enabled: !currentlyEnabled
            });
          } catch (e) {
            // Tab might not have content script loaded
          }
        }
      }
      
      console.log('Convertili toggled via keyboard shortcut:', !currentlyEnabled);
      
      // Show badge notification for keyboard shortcut
      chrome.action.setBadgeText({
        text: !currentlyEnabled ? 'ON' : 'OFF'
      });
      chrome.action.setBadgeBackgroundColor({
        color: !currentlyEnabled ? '#30d158' : '#ff453a'
      });
      
      // Clear badge after 2 seconds
      setTimeout(() => {
        chrome.action.setBadgeText({ text: '' });
      }, 2000);
      
    } catch (error) {
      console.error('Error handling toggle command:', error);
    }
  }
});

// Handle messages from content scripts (if needed)
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request);
  
  // Handle any background tasks if needed
  if (request.action === 'ping') {
    sendResponse({ status: 'ok' });
    return true;
  }
  
  // Add more message handlers here as needed
  return false; // No async response needed
});
