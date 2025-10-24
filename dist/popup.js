// Simple Convertili Popup Script
console.log('Convertili popup loading...');

// Status notification system
function showStatus(message, type = 'success', duration = 2000) {
  const notification = document.getElementById('statusNotification');
  const messageSpan = document.getElementById('statusMessage');
  
  messageSpan.textContent = message;
  notification.className = `status-notification ${type}`;
  notification.classList.add('show');
  
  setTimeout(() => {
    notification.classList.remove('show');
  }, duration);
}

document.addEventListener('DOMContentLoaded', async function() {
  const enableToggle = document.getElementById('enableToggle');
  const currencyCheckboxes = document.querySelectorAll('.currency-checkbox');
  
  // Enhanced keyboard navigation
  setupKeyboardNavigation();
  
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
    
    // Show success feedback
    showStatus('Exchange rates updated ✓', 'success');
    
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
    
    // Show status feedback
    const status = this.checked ? 'Extension enabled ✓' : 'Extension disabled';
    const type = this.checked ? 'success' : 'warning';
    showStatus(status, type);
    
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
        showStatus('Maximum 3 currencies allowed', 'warning');
        return;
      }
      
      // Show success feedback
      if (selected.length > 0) {
        showStatus(`${selected.length} currencies selected`, 'success');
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

// Enhanced keyboard navigation support
function setupKeyboardNavigation() {
  // Enable Enter/Space for custom elements
  document.addEventListener('keydown', (e) => {
    const target = e.target;
    
    // Handle Enter/Space on currency options
    if (target.classList.contains('currency-option') && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      const checkbox = target.querySelector('input[type="checkbox"]');
      if (checkbox) {
        checkbox.click();
      }
    }
    
    // Handle Enter/Space on refresh button
    if (target.id === 'refreshRates' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      target.click();
    }
    
    // ESC to close (if opened as popup)
    if (e.key === 'Escape') {
      window.close();
    }
  });
  
  // Make currency options focusable
  document.querySelectorAll('.currency-option').forEach(option => {
    option.setAttribute('tabindex', '0');
    
    // Visual feedback for keyboard users
    option.addEventListener('focus', () => {
      option.style.transform = 'translateY(-1px)';
    });
    
    option.addEventListener('blur', () => {
      option.style.transform = '';
    });
  });
}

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
        // Convert to numbers first, then format to 2 decimal places
        rates = {
          EUR: parseFloat((1 / data.rates.EUR).toFixed(2)),
          USD: parseFloat((1 / data.rates.USD).toFixed(2)),
          TND: parseFloat((1 / data.rates.TND).toFixed(2)),
          EUR_TO_TND: parseFloat((data.rates.TND / data.rates.EUR).toFixed(2)),
          USD_TO_TND: parseFloat((data.rates.TND / data.rates.USD).toFixed(2))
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
      // Ensure rates are properly formatted (handle both string and number types)
      const formatRate = (rate) => {
        const num = typeof rate === 'string' ? parseFloat(rate) : rate;
        return isNaN(num) ? '0.00' : num.toFixed(2);
      };
      
      exchangeRatesDiv.innerHTML = `
        <div class="rate-item">
          <span>1 EUR</span>
          <span>${formatRate(rates.EUR)} TRY</span>
        </div>
        <div class="rate-item">
          <span>1 USD</span>
          <span>${formatRate(rates.USD)} TRY</span>
        </div>
        <div class="rate-item">
          <span>1 TND</span>
          <span>${formatRate(rates.TND)} TRY</span>
        </div>
        <div class="rate-item">
          <span>1 EUR</span>
          <span>${formatRate(rates.EUR_TO_TND || 3.37)} TND</span>
        </div>
        <div class="rate-item">
          <span>1 USD</span>
          <span>${formatRate(rates.USD_TO_TND || 2.88)} TND</span>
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
    showStatus('Failed to load exchange rates', 'error');
    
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
