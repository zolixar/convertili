/**
 * Convertili - Popup Script
 * Displays extension status and exchange rate information
 */

document.addEventListener('DOMContentLoaded', async () => {
  const exchangeRateElement = document.getElementById('exchangeRate');
  const lastUpdatedElement = document.getElementById('lastUpdated');
  const activeSiteElement = document.getElementById('activeSite');
  
  try {
    // Get cached exchange rate data
    const result = await chrome.storage.local.get([
      'convertili_exchange_rate',
      'convertili_cache_timestamp'
    ]);
    
    if (result.convertili_exchange_rate) {
      // Format exchange rate with 4 decimal places
      const rate = parseFloat(result.convertili_exchange_rate);
      exchangeRateElement.textContent = `1 TRY = ${rate.toFixed(4)} TND`;
      exchangeRateElement.classList.remove('error');
      
      // Format last updated time
      if (result.convertili_cache_timestamp) {
        const lastUpdate = new Date(result.convertili_cache_timestamp);
        const now = new Date();
        const timeDiff = now - lastUpdate;
        
        let timeText;
        if (timeDiff < 60000) { // Less than 1 minute
          timeText = 'Just now';
        } else if (timeDiff < 3600000) { // Less than 1 hour
          const minutes = Math.floor(timeDiff / 60000);
          timeText = `${minutes} min ago`;
        } else if (timeDiff < 86400000) { // Less than 1 day
          const hours = Math.floor(timeDiff / 3600000);
          timeText = `${hours}h ago`;
        } else {
          timeText = lastUpdate.toLocaleDateString();
        }
        
        lastUpdatedElement.textContent = timeText;
      }
    } else {
      exchangeRateElement.textContent = 'Not available';
      exchangeRateElement.classList.add('error');
    }
    
    // Get current active tab to show if it's a Turkish site
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url) {
      const url = new URL(tab.url);
      if (url.hostname.endsWith('.tr')) {
        activeSiteElement.textContent = url.hostname;
        activeSiteElement.classList.remove('error');
      } else {
        activeSiteElement.textContent = 'Not a .tr site';
        activeSiteElement.classList.add('error');
      }
    }
    
  } catch (error) {
    console.error('Popup error:', error);
    exchangeRateElement.textContent = 'Error loading';
    exchangeRateElement.classList.add('error');
  }
});
