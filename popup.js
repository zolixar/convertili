/**
 * Convertili - Popup Script
 * Handles the extension popup interface and settings
 */

document.addEventListener('DOMContentLoaded', async () => {
  const exchangeRatesElement = document.getElementById('exchangeRates');
  const lastUpdatedElement = document.getElementById('lastUpdated');
  const activeSiteElement = document.getElementById('activeSite');
  const enableToggle = document.getElementById('enableToggle');

  // Load current settings
  const settings = await chrome.storage.local.get([
    'convertili_enabled',
    'convertili_rates',
    'convertili_cache_time'
  ]);

  // Set toggle state
  enableToggle.checked = settings.convertili_enabled !== false;

  // Load exchange rates
  if (settings.convertili_rates) {
    displayExchangeRates(settings.convertili_rates);
  } else {
    exchangeRatesElement.textContent = 'Not loaded';
    exchangeRatesElement.className = 'value error';
  }

  // Load last updated time
  if (settings.convertili_cache_time) {
    const lastUpdated = new Date(settings.convertili_cache_time);
    lastUpdatedElement.textContent = formatRelativeTime(lastUpdated);
  } else {
    lastUpdatedElement.textContent = 'Never';
  }

  // Get current tab info
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url) {
      const url = new URL(tab.url);
      let siteType = 'Unknown';
      let siteClass = 'error';
      
      if (url.hostname.includes('trendyol.com')) {
        siteType = '🛒 Trendyol (Optimized)';
        siteClass = 'success';
      } else if (url.hostname.includes('akakce.com')) {
        siteType = '💰 Akakce (Optimized)';
        siteClass = 'success';
      } else if (url.hostname.includes('sahibinden.com')) {
        siteType = '🏪 Sahibinden (Optimized)';
        siteClass = 'success';
      } else if (url.hostname.endsWith('.tr')) {
        siteType = '🌐 Turkish Site (Generic)';
        siteClass = 'warning';
      } else {
        siteType = 'Not a Turkish site';
        siteClass = 'error';
      }
      
      activeSiteElement.textContent = siteType;
      activeSiteElement.className = `value ${siteClass}`;
    }
  } catch (error) {
    activeSiteElement.textContent = 'Unknown';
    activeSiteElement.className = 'value error';
  }

  // Handle toggle changes
  enableToggle.addEventListener('change', async () => {
    await chrome.storage.local.set({
      convertili_enabled: enableToggle.checked
    });

    // Notify content scripts of the change
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab && tab.id) {
        chrome.tabs.sendMessage(tab.id, {
          action: 'toggleEnabled',
          enabled: enableToggle.checked
        });
      }
    } catch (error) {
      console.log('Could not notify content script:', error);
    }
  });
});

function displayExchangeRates(rates) {
  const exchangeRatesElement = document.getElementById('exchangeRates');
  
  if (rates && Object.keys(rates).length > 0) {
    const rateStrings = Object.entries(rates).map(([currency, rate]) => {
      return `1 TRY = ${rate.toFixed(4)} ${currency}`;
    });
    
    exchangeRatesElement.innerHTML = rateStrings.join('<br>');
    exchangeRatesElement.className = 'value';
  } else {
    exchangeRatesElement.textContent = 'No rates available';
    exchangeRatesElement.className = 'value error';
  }
}

function formatRelativeTime(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  
  if (diffMins < 1) {
    return 'Just now';
  } else if (diffMins < 60) {
    return `${diffMins} min ago`;
  } else {
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) {
      return `${diffHours}h ago`;
    } else {
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays}d ago`;
    }
  }
}
