// Simple Convertili Popup Script
console.log('Convertili popup loading...');

document.addEventListener('DOMContentLoaded', async function() {
  const enableToggle = document.getElementById('enableToggle');
  const currencyCheckboxes = document.querySelectorAll('.currency-checkbox');
  
  // Load current settings
  const settings = await chrome.storage.sync.get(['convertili_enabled', 'convertili_currencies']);
  
  // Set enable toggle
  enableToggle.checked = settings.convertili_enabled !== false;
  
  // Set currency checkboxes
  const selectedCurrencies = settings.convertili_currencies || ['EUR', 'USD', 'TND'];
  currencyCheckboxes.forEach(checkbox => {
    checkbox.checked = selectedCurrencies.includes(checkbox.value);
  });
  
  // Handle enable toggle
  enableToggle.addEventListener('change', async function() {
    await chrome.storage.sync.set({ convertili_enabled: this.checked });
    
    // Notify content scripts
    try {
      const tabs = await chrome.tabs.query({});
      for (const tab of tabs) {
        if (tab.url && !tab.url.startsWith('chrome://')) {
          try {
            chrome.tabs.sendMessage(tab.id, {
              action: 'toggleChanged',
              enabled: this.checked
            }).catch(() => {});
          } catch (e) {}
        }
      }
    } catch (error) {
      console.log('Error notifying tabs:', error);
    }
  });
  
  // Handle currency selection
  currencyCheckboxes.forEach(checkbox => {
    checkbox.addEventListener('change', async function() {
      const selected = Array.from(currencyCheckboxes)
        .filter(cb => cb.checked)
        .map(cb => cb.value);
      
      // Limit to 3 currencies
      if (selected.length > 3) {
        this.checked = false;
        document.getElementById('currencyWarning').style.display = 'block';
        setTimeout(() => {
          document.getElementById('currencyWarning').style.display = 'none';
        }, 2000);
        return;
      }
      
      await chrome.storage.sync.set({ convertili_currencies: selected });
      
      // Reload active tab to apply changes
      try {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tabs[0]) {
          chrome.tabs.reload(tabs[0].id);
        }
      } catch (error) {
        console.log('Error reloading tab:', error);
      }
    });
  });
});
