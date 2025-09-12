// Convertili Popup Script - Apply Button Version
console.log('Convertili popup script loading...');

// Exchange rates to Turkish Lira (TRY)
const exchangeRatesToTRY = {
  EUR: 32.50,
  USD: 29.80,
  TND: 9.65,
  GBP: 37.20,
  CHF: 32.10,
  CAD: 21.90,
  AUD: 19.60,
  JPY: 0.20
};

// Store pending changes until Apply is clicked
let pendingChanges = {
  enabled: null,
  currencies: null
};

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', async function() {
  console.log('Convertili popup DOM ready');
  
  // Check if Chrome APIs are available
  if (typeof chrome === 'undefined' || !chrome.storage) {
    console.error('Convertili: Chrome extension APIs not available');
    return;
  }
  
  try {
    // Get DOM elements with additional safety checks
    const enableToggle = document.getElementById('enableToggle');
    const currencyCheckboxes = document.querySelectorAll('.currency-checkbox');
    const currencyWarning = document.getElementById('currencyWarning');
    const applyButton = document.getElementById('applyButton');
    const exchangeRatesDiv = document.getElementById('exchangeRates');
    
    if (!enableToggle || !currencyCheckboxes || !currencyWarning || !applyButton || !exchangeRatesDiv) {
      console.error('Convertili: Required DOM elements not found');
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
    const isEnabled = settings.convertili_enabled !== false;
    enableToggle.checked = isEnabled;
    pendingChanges.enabled = isEnabled;
    
    // Set currency checkboxes state
    const selectedCurrencies = settings.convertili_currencies || ['EUR', 'USD', 'TND'];
    pendingChanges.currencies = [...selectedCurrencies];
    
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
          try {
            const tabs = await chrome.tabs.query({});
            for (const tab of tabs) {
              if (tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('moz-extension://')) {
                try {
                  chrome.tabs.sendMessage(tab.id, {
                    action: 'toggleChanged',
                    enabled: enableToggle.checked
                  }).catch(() => {
                    // Ignore message port errors - tab might not have content script
                  });
                } catch (e) {
                  // Tab might not have content script, ignore
                }
              }
            }
          } catch (error) {
            console.log('Convertili: Error querying tabs for toggle notification:', error);
          }        console.log('Convertili: Enable state saved and broadcasted');
      } catch (error) {
        console.error('Convertili: Error saving enable state:', error);
      }
    });
    
    // Display exchange rates
    displayExchangeRates();
    
    // Enable toggle change handler (no immediate action)
    enableToggle.addEventListener('change', function() {
      pendingChanges.enabled = this.checked;
      updateApplyButton();
    });
    
    // Currency checkbox change handlers (no immediate action)
    currencyCheckboxes.forEach(checkbox => {
      checkbox.addEventListener('change', function() {
        updateCurrencySelection();
        updateApplyButton();
      });
    });
    
    // Apply button click handler
    applyButton.addEventListener('click', async function() {
      try {
        console.log('Convertili: Applying changes:', pendingChanges);
        
        // Save settings
        await chrome.storage.sync.set({
          'convertili_enabled': pendingChanges.enabled,
          'convertili_currencies': pendingChanges.currencies
        });
        
        // Send message to content script to apply changes and reload
        const tabs = await chrome.tabs.query({active: true, currentWindow: true});
        if (tabs[0]) {
          try {
            await chrome.tabs.sendMessage(tabs[0].id, {
              type: 'APPLY_SETTINGS',
              enabled: pendingChanges.enabled,
              currencies: pendingChanges.currencies,
              reload: true
            });
          } catch (error) {
            console.log('Convertili: Content script not ready, settings saved');
          }
          
          // Reload the page
          await chrome.tabs.reload(tabs[0].id);
        }
        
        // Update apply button state
        applyButton.disabled = true;
        applyButton.textContent = 'Applied!';
        setTimeout(() => {
          applyButton.disabled = false;
          applyButton.innerHTML = '<span>Apply Changes</span>';
        }, 2000);
        
      } catch (error) {
        console.error('Convertili: Error applying settings:', error);
      }
    });
    
    // Initialize apply button state
    updateApplyButton();
    
    function updateCurrencySelection() {
      const checkedBoxes = Array.from(currencyCheckboxes).filter(cb => cb.checked);
      pendingChanges.currencies = checkedBoxes.map(cb => cb.value);
      
      // Show/hide warning
      if (checkedBoxes.length > 3) {
        currencyWarning.style.display = 'block';
        // Uncheck the last checked box
        const lastChecked = checkedBoxes[checkedBoxes.length - 1];
        lastChecked.checked = false;
        pendingChanges.currencies = checkedBoxes.slice(0, -1).map(cb => cb.value);
      } else {
        currencyWarning.style.display = 'none';
      }
    }
    
    function updateApplyButton() {
      // Check if there are changes to apply
      const hasChanges = pendingChanges.enabled !== isEnabled ||
                        JSON.stringify(pendingChanges.currencies.sort()) !== 
                        JSON.stringify(selectedCurrencies.sort());
      
      applyButton.disabled = !hasChanges;
      applyButton.style.opacity = hasChanges ? '1' : '0.6';
    }
    
    function displayExchangeRates() {
      const ratesHtml = Object.keys(exchangeRatesToTRY).map(currency => {
        const rate = exchangeRatesToTRY[currency];
        return `
          <div class="rate-item">
            <span class="rate-base">1 ${currency}</span>
            <span class="rate-equals">=</span>
            <span class="rate-target">${rate} TRY</span>
          </div>
        `;
      }).join('');
      
      exchangeRatesDiv.innerHTML = ratesHtml;
    }
    
    console.log('Convertili: Event listeners attached successfully');
    
  } catch (error) {
    console.error('Convertili: Error initializing popup:', error);
  }
});

console.log('Convertili popup script loaded successfully');