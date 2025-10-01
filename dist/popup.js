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
  
  // Load and display real exchange rates
  await loadAndDisplayRates();
  
  // Load and display analytics
  await loadAndDisplayAnalytics();
  
  // Handle refresh button
  const refreshButton = document.getElementById('refreshRates');
  refreshButton.addEventListener('click', async function() {
    // Add loading state
    this.classList.add('loading');
    this.innerHTML = '🔄 Updating...';
    this.disabled = true;
    
    // Clear cache and force refresh
    await chrome.storage.local.remove(['convertili_rates', 'convertili_cache_time']);
    await loadAndDisplayRates();
    
    // Reset button state
    setTimeout(() => {
      this.classList.remove('loading');
      this.innerHTML = '🔄 Refresh';
      this.disabled = false;
    }, 500);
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

// Function to load and display real exchange rates
async function loadAndDisplayRates() {
  const exchangeRatesDiv = document.getElementById('exchangeRates');
  const lastUpdatedDiv = document.getElementById('lastUpdated');
  
  try {
    // Try to get cached rates first
    const cached = await chrome.storage.local.get(['convertili_rates', 'convertili_cache_time']);
    const now = Date.now();
    let rates = null;
    let cacheTime = null;
    
    if (cached.convertili_rates && cached.convertili_cache_time && 
        (now - cached.convertili_cache_time) < 3600000) { // 1 hour cache
      rates = cached.convertili_rates;
      cacheTime = cached.convertili_cache_time;
      console.log('Using cached rates:', rates);
    } else {
      // Fetch new rates from API
      console.log('Fetching fresh rates from API...');
      const response = await fetch('https://api.exchangerate-api.com/v4/latest/TRY');
      
      if (response.ok) {
        const data = await response.json();
        rates = {
          EUR: (1 / data.rates.EUR).toFixed(2),
          USD: (1 / data.rates.USD).toFixed(2),
          TND: (1 / data.rates.TND).toFixed(2),
          EUR_TO_TND: (data.rates.TND / data.rates.EUR).toFixed(2),
          USD_TO_TND: (data.rates.TND / data.rates.USD).toFixed(2)
        };
        
        cacheTime = now;
        
        // Cache the rates
        await chrome.storage.local.set({
          convertili_rates: rates,
          convertili_cache_time: cacheTime
        });
        
        console.log('Fresh rates loaded:', rates);
      } else {
        throw new Error('API response not ok');
      }
    }
    
    // Display the rates
    if (rates) {
      exchangeRatesDiv.innerHTML = `
        <div class="rate-item">
          <span>1 EUR</span>
          <span>${rates.EUR} TRY</span>
        </div>
        <div class="rate-item">
          <span>1 USD</span>
          <span>${rates.USD} TRY</span>
        </div>
        <div class="rate-item">
          <span>1 TND</span>
          <span>${rates.TND} TRY</span>
        </div>
        <div class="rate-item">
          <span>1 EUR</span>
          <span>${rates.EUR_TO_TND || '3.37'} TND</span>
        </div>
        <div class="rate-item">
          <span>1 USD</span>
          <span>${rates.USD_TO_TND || '2.88'} TND</span>
        </div>
      `;
      
      // Update the timestamp
      if (cacheTime) {
        const timeAgo = getTimeAgo(cacheTime);
        lastUpdatedDiv.textContent = `Updated ${timeAgo}`;
      }
    }
    
  } catch (error) {
    console.error('Error loading exchange rates:', error);
    // Keep default rates if API fails
    exchangeRatesDiv.innerHTML = `
      <div class="rate-item">
        <span>1 EUR</span>
        <span>32.50 TRY</span>
      </div>
      <div class="rate-item">
        <span>1 USD</span>
        <span>29.80 TRY</span>
      </div>
      <div class="rate-item">
        <span>1 TND</span>
        <span>9.65 TRY</span>
      </div>
      <div class="rate-item">
        <span>1 EUR</span>
        <span>3.37 TND</span>
      </div>
      <div class="rate-item">
        <span>1 USD</span>
        <span>2.88 TND</span>
      </div>
    `;
    
    lastUpdatedDiv.innerHTML = '<span style="color: #ff9999;">⚠️ Using cached rates (API unavailable)</span>';
  }
}

// Helper function to format time ago
function getTimeAgo(timestamp) {
  const now = Date.now();
  const diff = now - timestamp;
  
  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  
  const date = new Date(timestamp);
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Function to load and display analytics
async function loadAndDisplayAnalytics() {
  try {
    const analytics = await chrome.storage.local.get(['convertili_analytics']);
    const stats = analytics.convertili_analytics || {
      conversions: 0,
      copies: 0,
      sitesCount: 0
    };
    
    document.getElementById('conversionsCount').textContent = stats.conversions || 0;
    document.getElementById('copiesCount').textContent = stats.copies || 0;
    document.getElementById('sitesCount').textContent = stats.sitesCount || 0;
    
    // Show current performance mode based on active tab
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs[0] && tabs[0].url) {
        const url = new URL(tabs[0].url);
        let mode = 'Standard';
        
        if (url.hostname.includes('trendyol.com')) {
          mode = 'High Performance';
        } else if (url.hostname.includes('akakce.com') && url.pathname.includes('/hesabim/')) {
          mode = 'Optimized';
        } else if (url.hostname.includes('sahibinden.com') && url.pathname.includes('/arama/')) {
          mode = 'Optimized';
        } else if (url.hostname.includes('akakce.com') || url.hostname.includes('sahibinden.com')) {
          mode = 'Fast';
        }
        
        document.getElementById('performanceMode').textContent = mode;
      }
    } catch (error) {
      document.getElementById('performanceMode').textContent = 'Auto';
    }
    
  } catch (error) {
    console.log('Error loading analytics:', error);
    // Keep default values (0) if error
  }
}
