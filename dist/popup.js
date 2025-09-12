// Convertili Popup Script - Simplified Version
console.log('Convertili popup script loading...');

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', async function() {
  console.log('Convertili popup DOM ready');
  
  try {
    // Get DOM elements
    const enableToggle = document.getElementById('enableToggle');
    const currencyCheckboxes = document.querySelectorAll('.currency-checkbox');
    const currencyWarning = document.getElementById('currencyWarning');
    
    if (!enableToggle || !currencyCheckboxes.length || !currencyWarning) {
      console.error('Convertili: Essential DOM elements not found');
      return;
    }
    
    console.log('Convertili: Found', currencyCheckboxes.length, 'currency checkboxes');
    
    // Load current settings
    const settings = await chrome.storage.sync.get([
      'convertili_enabled',
      'convertili_currencies'
    ]);
    
    console.log('Convertili: Loaded settings:', settings);
    
    // Set enable toggle state
    enableToggle.checked = settings.convertili_enabled !== false;
    
    // Set currency checkboxes state
    const selectedCurrencies = settings.convertili_currencies || ['EUR', 'USD', 'TND'];
    currencyCheckboxes.forEach(checkbox => {
      checkbox.checked = selectedCurrencies.includes(checkbox.value);
    });
    
    console.log('Convertili: Selected currencies:', selectedCurrencies);
    
    // Handle enable toggle
    enableToggle.addEventListener('change', async function() {
      console.log('Convertili: Enable toggle changed to:', enableToggle.checked);
      
      try {
        await chrome.storage.sync.set({
          convertili_enabled: enableToggle.checked
        });
        
        // Notify content scripts
        const tabs = await chrome.tabs.query({});
        for (const tab of tabs) {
          if (tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('moz-extension://')) {
            try {
              await chrome.tabs.sendMessage(tab.id, {
                action: 'toggleChanged',
                enabled: enableToggle.checked
              });
            } catch (e) {
              // Tab might not have content script, ignore
            }
          }
        }
        
        console.log('Convertili: Enable state saved and broadcasted');
      } catch (error) {
        console.error('Convertili: Error saving enable state:', error);
      }
    });
    
    // Handle currency selection
    currencyCheckboxes.forEach(checkbox => {
      checkbox.addEventListener('change', async function() {
        console.log('Convertili: Currency checkbox changed:', checkbox.value, checkbox.checked);
        
        const checkedBoxes = Array.from(currencyCheckboxes).filter(cb => cb.checked);
        
        // Limit to 3 currencies
        if (checkedBoxes.length > 3) {
          checkbox.checked = false;
          currencyWarning.style.display = 'block';
          setTimeout(() => {
            currencyWarning.style.display = 'none';
          }, 3000);
          console.log('Convertili: Maximum 3 currencies allowed');
          return;
        }
        
        currencyWarning.style.display = 'none';
        
        const newSelectedCurrencies = checkedBoxes.map(cb => cb.value);
        console.log('Convertili: New selected currencies:', newSelectedCurrencies);
        
        try {
          await chrome.storage.sync.set({
            convertili_currencies: newSelectedCurrencies
          });
          
          // Notify content scripts
          const tabs = await chrome.tabs.query({});
          for (const tab of tabs) {
            if (tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('moz-extension://')) {
              try {
                await chrome.tabs.sendMessage(tab.id, {
                  action: 'currenciesChanged',
                  currencies: newSelectedCurrencies
                });
              } catch (e) {
                // Tab might not have content script, ignore
              }
            }
          }
          
          console.log('Convertili: Currency selection saved and broadcasted');
        } catch (error) {
          console.error('Convertili: Error saving currency selection:', error);
        }
      });
    });
    
    console.log('Convertili: Event listeners attached successfully');
    
  } catch (error) {
    console.error('Convertili: Error initializing popup:', error);
  }
});

console.log('Convertili popup script loaded successfully');