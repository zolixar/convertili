console.log('Convertili service worker starting...');

chrome.runtime.onInstalled.addListener((details) => {
  console.log('Convertili installed:', details.reason);
  
  if (details.reason === 'install') {
    chrome.storage.sync.set({
      convertili_enabled: true,
      convertili_currencies: ['EUR', 'USD', 'TND']
    });
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'toggle-conversion') {
    try {
      const settings = await chrome.storage.sync.get(['convertili_enabled']);
      const currentlyEnabled = settings.convertili_enabled !== false;
      
      await chrome.storage.sync.set({ 
        convertili_enabled: !currentlyEnabled 
      });
      
      const tabs = await chrome.tabs.query({});
      for (const tab of tabs) {
        if (tab.url && !tab.url.startsWith('chrome://')) {
          try {
            await chrome.tabs.sendMessage(tab.id, {
              action: 'toggleChanged',
              enabled: !currentlyEnabled
            });
          } catch (e) {}
        }
      }
      
      console.log('Convertili toggled via keyboard shortcut:', !currentlyEnabled);
      
      chrome.action.setBadgeText({
        text: !currentlyEnabled ? 'ON' : 'OFF'
      });
      chrome.action.setBadgeBackgroundColor({
        color: !currentlyEnabled ? '#30d158' : '#ff453a'
      });
      
      setTimeout(() => {
        chrome.action.setBadgeText({ text: '' });
      }, 2000);
      
    } catch (error) {
      console.error('Error handling toggle command:', error);
    }
  }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request);
  
  if (request.action === 'ping') {
    sendResponse({ status: 'ok' });
    return true;
  }
  
  return false;
});
