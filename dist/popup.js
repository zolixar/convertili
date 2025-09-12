/**
 * Convertili - Popup Script
 * Handles the extension popup interface and settings
 */

// Localization strings
const translations = {
  en: {
    enableConversion: 'Enable Conversion:',
    targetCurrencies: 'Target Currencies (Select up to 3):',
    maxCurrencyWarning: '⚠️ Maximum 3 currencies can be selected',
    exchangeRateSettings: 'Exchange Rate Settings',
    offlineMode: 'Offline Mode',
    refreshRates: '🔄 Refresh Rates',
    resetRates: '↻ Reset to Default',
    siteSpecificSettings: 'Site-Specific Settings',
    advanced: '⚙️ Advanced',
    enableForSite: 'Enable for current site',
    customSelectors: 'Custom Price Selectors (CSS):',
    testSelectors: '🔍 Test Selectors',
    save: '💾 Save',
    displayLanguageSettings: 'Display & Language Settings',
    language: 'Language:',
    numberFormat: 'Number Format:',
    displayMode: 'Display Mode:',
    inline: 'Inline (next to price)',
    below: 'Below price',
    compact: 'Compact',
    // runtime UI strings
    refreshing: '🔄 Refreshing...',
    savedShort: '✓ Saved',
    saveProviders: 'Save Providers',
    notLoaded: 'Not loaded',
    never: 'Never',
    noRatesAvailable: 'No rates available',
    oneTRYEquals: '1 TRY =',
    enableForSiteHost: 'Enable for {site}',
    trendyolLabel: '🛒 Trendyol (Optimized)',
    akakceLabel: '💰 Akakce (Optimized)',
    sahibindenLabel: '🏪 Sahibinden (Optimized)',
    turkishSiteLabel: '🌐 Turkish Site (Generic)',
    notTurkishSite: 'Not a Turkish site',
    close: '✖️ Close',
    importSuccess: 'Settings imported successfully! The popup will reload.',
    importFailed: 'Failed to import settings. Please check the file format.'
  },
  // announcement strings will be added below
  tr: {
    enableConversion: 'Dönüşümü Etkinleştir:',
    targetCurrencies: 'Hedef Para Birimleri (En fazla 3 seçin):',
    maxCurrencyWarning: '⚠️ En fazla 3 para birimi seçilebilir',
    exchangeRateSettings: 'Döviz Kuru Ayarları',
    offlineMode: 'Çevrimdışı Mod',
    refreshRates: '🔄 Kurları Yenile',
    resetRates: '↻ Varsayılana Sıfırla',
    siteSpecificSettings: 'Siteye Özel Ayarlar',
    advanced: '⚙️ Gelişmiş',
    enableForSite: 'Bu site için etkinleştir',
    customSelectors: 'Özel Fiyat Seçicileri (CSS):',
    testSelectors: '🔍 Seçicileri Test Et',
    save: '💾 Kaydet',
    displayLanguageSettings: 'Görünüm ve Dil Ayarları',
    language: 'Dil:',
    numberFormat: 'Sayı Formatı:',
    displayMode: 'Görünüm Modu:',
    inline: 'Satır içi (fiyatın yanında)',
    below: 'Fiyatın altında',
    compact: 'Kompakt',
    refreshing: '🔄 Yenileniyor...',
  savedShort: '✓ Kaydedildi',
  saveProviders: 'Sağlayıcıları Kaydet',
  notLoaded: 'Yüklenmedi',
  never: 'Hiç',
  noRatesAvailable: 'Kurlar mevcut değil',
  oneTRYEquals: '1 TRY =',
  enableForSiteHost: '{site} için etkinleştir',
  trendyolLabel: '🛒 Trendyol (Optimize)',
  akakceLabel: '💰 Akakçe (Optimize)',
  sahibindenLabel: '🏪 Sahibinden (Optimize)',
  turkishSiteLabel: '🌐 Türk Sitesi (Genel)',
  notTurkishSite: 'Türk sitesi değil',
  close: '✖️ Kapat',
  importSuccess: 'Ayarlar başarıyla içe aktarıldı! Popup yeniden yüklenecek.',
  importFailed: 'Ayarlar içe aktarılamadı. Lütfen dosya formatını kontrol edin.'
  },
  ar: {
    enableConversion: ':تفعيل التحويل',
    targetCurrencies: ':(اختر حتى 3) العملات المستهدفة',
    maxCurrencyWarning: 'يمكن اختيار 3 عملات كحد أقصى ⚠️',
    exchangeRateSettings: 'إعدادات أسعار الصرف',
    offlineMode: 'الوضع غير المتصل',
    refreshRates: 'تحديث الأسعار 🔄',
    resetRates: 'إعادة تعيين إلى الافتراضي ↻',
    siteSpecificSettings: 'إعدادات خاصة بالموقع',
    advanced: 'متقدم ⚙️',
    enableForSite: 'تفعيل للموقع الحالي',
    customSelectors: ':(CSS) محددات الأسعار المخصصة',
    testSelectors: 'اختبار المحددات 🔍',
    save: 'حفظ 💾',
    displayLanguageSettings: 'إعدادات العرض واللغة',
    language: ':اللغة',
    numberFormat: ':تنسيق الأرقام',
    displayMode: ':وضع العرض',
    inline: '(في السطر (بجانب السعر',
    below: 'تحت السعر',
    inline: 'مضغوط',
    refreshing: 'جارٍ التحديث 🔄',
  savedShort: '✓ تم الحفظ',
  saveProviders: 'حفظ المصادر',
  notLoaded: 'لم يتم التحميل',
  never: 'أبداً',
  noRatesAvailable: 'لا توجد أسعار متاحة',
  oneTRYEquals: '1 TRY =',
  enableForSiteHost: 'تفعيل لـ {site}',
  trendyolLabel: '🛒 Trendyol (محسّن)',
  akakceLabel: '💰 Akakce (محسّن)',
  sahibindenLabel: '🏪 Sahibinden (محسّن)',
  turkishSiteLabel: '🌐 موقع تركي (عام)',
  notTurkishSite: 'ليس موقعًا تركيًا',
  close: '✖️ إغلاق',
  importSuccess: 'تم استيراد الإعدادات بنجاح! ستتم إعادة تحميل النافذة.',
  importFailed: 'فشل استيراد الإعدادات. يرجى التحقق من تنسيق الملف.'
  }
};

// Localized announcement strings
translations.en.announcements = {
  providerAdded: 'Provider added',
  providerRemoved: 'Provider removed',
  providersCleared: 'All providers cleared',
  providersSaved: 'Providers saved',
  providerMovedTo: 'Provider moved to position {pos}',
  providersCount: '{count} providers configured'
};
// Add other UI messages
translations.en.ui = {
  invalidProviderUrl: 'One or more provider URLs are invalid. Please check and try again.'
};
translations.tr.ui = {
  invalidProviderUrl: 'Bir veya daha fazla sağlayıcı URLsi geçersiz. Lütfen kontrol edip tekrar deneyin.'
};
translations.ar.ui = {
  invalidProviderUrl: 'عنوان URL الخاص بالمصدر غير صالح. يرجى التحقق والمحاولة مرة أخرى.'
};
translations.tr.announcements = {
  providerAdded: 'Sağlayıcı eklendi',
  providerRemoved: 'Sağlayıcı kaldırıldı',
  providersCleared: 'Tüm sağlayıcılar temizlendi',
  providersSaved: 'Sağlayıcılar kaydedildi',
  providerMovedTo: 'Sağlayıcı {pos} konumuna taşındı',
  providersCount: '{count} sağlayıcı yapılandırıldı'
};
translations.ar.announcements = {
  providerAdded: 'تمت إضافة مصدر',
  providerRemoved: 'تمت إزالة المصدر',
  providersCleared: 'تم مسح جميع المصادر',
  providersSaved: 'تم حفظ المصادر',
  providerMovedTo: 'تم نقل المصدر إلى الموضع {pos}',
  providersCount: '{count} مصادر تم تكوينها'
};

let currentLanguage = 'en';

// Shared currency data to avoid duplication
const CURRENCY_SYMBOLS = {
  'EUR': '€', 'USD': '$', 'TND': 'د.ت', 'GBP': '£',
  'CHF': 'CHF', 'CAD': 'CA$', 'AUD': 'AU$', 'JPY': '¥'
};

const CURRENCY_FLAGS = {
  'EUR': '🇪🇺', 'USD': '🇺🇸', 'TND': '🇹🇳', 'GBP': '🇬🇧',
  'CHF': '🇨🇭', 'CAD': '🇨🇦', 'AUD': '🇦🇺', 'JPY': '🇯🇵'
};

document.addEventListener('DOMContentLoaded', async () => {
  const exchangeRatesElement = document.getElementById('exchangeRates');
  const lastUpdatedElement = document.getElementById('lastUpdated');
  const activeSiteElement = document.getElementById('activeSite');
  const enableToggle = document.getElementById('enableToggle');
  const replaceToggle = document.getElementById('replaceToggle');
  const replaceModeInfo = document.getElementById('replaceModeInfo');
  const currencyCheckboxes = document.querySelectorAll('.currency-checkbox');
  const currencyWarning = document.getElementById('currencyWarning');
  const offlineModeToggle = document.getElementById('offlineMode');
  const manualRatesContainer = document.getElementById('manualRatesContainer');
  const refreshRatesButton = document.getElementById('refreshRates');
  const resetRatesButton = document.getElementById('resetRates');
  const currentSiteToggle = document.getElementById('currentSiteEnabled');
  const currentSiteLabel = document.getElementById('currentSiteLabel');
  // Remove unused element references

  // Initialize loading states immediately
  try {
    activeSiteElement.textContent = 'Checking...';
    activeSiteElement.className = 'value loading';
    exchangeRatesElement.textContent = 'Loading rates...';
    exchangeRatesElement.className = 'value loading';
  } catch (e) {
    console.warn('Failed to set initial loading states:', e);
  }
  const advancedToggle = document.getElementById('advancedToggle');
  const advancedSettings = document.getElementById('advancedSettings');
  const customSelectors = document.getElementById('customSelectors');
  const testSelectorsButton = document.getElementById('testSelectors');
  const saveSelectorsButton = document.getElementById('saveSelectors');
  const languageSelect = document.getElementById('languageSelect');
  const formatSelect = document.getElementById('formatSelect');
  const displayModeSelect = document.getElementById('displayModeSelect');
  const exportSettingsButton = document.getElementById('exportSettings');
  const importFileInput = document.getElementById('importFile');
  const providerListTextarea = document.getElementById('providerList');
  const saveProvidersButton = document.getElementById('saveProviders');
  const resetProvidersButton = document.getElementById('resetProviders');
  const providersContainer = document.getElementById('providersContainer');
  const newProviderName = document.getElementById('newProviderName');
  const newProviderUrl = document.getElementById('newProviderUrl');
  const newProviderKey = document.getElementById('newProviderKey');
  const addProviderButton = document.getElementById('addProvider');
  const clearProvidersButton = document.getElementById('clearProviders');
  const a11yAnnouncer = document.getElementById('a11yAnnouncer');

  // Initialize collapsible sections
  function initializeCollapsibleSections() {
    const sectionHeaders = document.querySelectorAll('.section-header');
    
    sectionHeaders.forEach(header => {
      const section = header.closest('.section');
      
      // Skip essential sections (they should always be open)
      if (section.classList.contains('essential')) {
        return;
      }
      
      header.addEventListener('click', () => {
        toggleSection(section);
      });
      
      // Make header keyboard accessible
      header.setAttribute('tabindex', '0');
      header.setAttribute('role', 'button');
      header.setAttribute('aria-expanded', !section.classList.contains('collapsed'));
      
      header.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleSection(section);
        }
      });
    });
  }

  function toggleSection(section) {
    const isCollapsed = section.classList.contains('collapsed');
    const header = section.querySelector('.section-header');
    
    if (isCollapsed) {
      section.classList.remove('collapsed');
      header.setAttribute('aria-expanded', 'true');
      console.log(`${header.querySelector('h3').textContent} section expanded`);
    } else {
      section.classList.add('collapsed');
      header.setAttribute('aria-expanded', 'false');
      console.log(`${header.querySelector('h3').textContent} section collapsed`);
    }
    
    // Save section states to storage
    saveSectionStates();
  }

  function saveSectionStates() {
    const sectionStates = {};
    document.querySelectorAll('.section:not(.essential)').forEach(section => {
      const title = section.querySelector('h3').textContent;
      sectionStates[title] = !section.classList.contains('collapsed');
    });
    
    chrome.storage.local.set({ sectionStates });
  }

  async function restoreSectionStates() {
    try {
      const { sectionStates } = await chrome.storage.local.get('sectionStates');
      
      if (sectionStates) {
        document.querySelectorAll('.section:not(.essential)').forEach(section => {
          const title = section.querySelector('h3').textContent;
          const isExpanded = sectionStates[title];
          
          if (isExpanded === false) {
            section.classList.add('collapsed');
          } else if (isExpanded === true) {
            section.classList.remove('collapsed');
          }
          // If no saved state, keep default state from HTML
          
          const header = section.querySelector('.section-header');
          header.setAttribute('aria-expanded', !section.classList.contains('collapsed'));
        });
      }
    } catch (error) {
      console.warn('Failed to restore section states:', error);
    }
  }

  // Initialize collapsible functionality
  initializeCollapsibleSections();
  await restoreSectionStates();

  function announce(message) {
    try {
      if (!a11yAnnouncer) return;
      // Prefer shared i18n implementation when present (exposed by src/i18n.js)
      const i18n = (typeof window !== 'undefined' && window.__convertili_i18n) ? window.__convertili_i18n : null;
      if (i18n && typeof i18n.announce === 'function') {
        // i18n.announce expects (announcerEl, lang, message)
        return i18n.announce(a11yAnnouncer, currentLanguage, message);
      }

      let final = message;
      // If message is an object with key/params, localize it
      if (typeof message === 'object' && message.key) {
        const key = message.key;
        const params = message.params || {};
        const ann = translations[currentLanguage] && translations[currentLanguage].announcements && translations[currentLanguage].announcements[key];
        if (ann) {
          final = ann.replace(/\{(\w+)\}/g, (_, p) => (params[p] !== undefined ? params[p] : ''));
        } else {
          final = key;
        }
      }
      a11yAnnouncer.textContent = '';
      setTimeout(() => { a11yAnnouncer.textContent = final; }, 50);
    } catch (e) {}
  }
  function tstr(key, params) {
    // Prefer shared i18n implementation when present
    try {
      const i18n = (typeof window !== 'undefined' && window.__convertili_i18n) ? window.__convertili_i18n : null;
      if (i18n && typeof i18n.tstr === 'function') {
        return i18n.tstr(currentLanguage, key, params);
      }
    } catch (e) {}

    const t = translations[currentLanguage] || translations.en;
    let val = t[key];
    if (val === undefined && t.ui && t.ui[key]) val = t.ui[key];
    if (val === undefined && t.announcements && t.announcements[key]) val = t.announcements[key];
    if (val === undefined) {
      // fallback to english then key
      const te = translations.en;
      val = te[key] || (te.ui && te.ui[key]) || (te.announcements && te.announcements[key]) || key;
    }
    if (params) {
      val = String(val).replace(/\{(\w+)\}/g, (_, p) => (params[p] !== undefined ? params[p] : ''));
    }
    return val;
  }
  // Removed non-essential UI element references

  // Load current settings
  const settings = await chrome.storage.local.get([
    'convertili_rates',
    'convertili_cache_time',
    'convertili_manual_rates'
  ]);
  
  const syncSettings = await chrome.storage.sync.get([
    'convertili_enabled',
    'convertili_replace_mode',
    'convertili_currencies',
    'convertili_offline_mode',
    'convertili_site_settings',
    'convertili_language',
    'convertili_number_format',
    'convertili_display_mode',
    'convertili_price_tracking',
    'convertili_shopping_assistant'
  ]);
  
  // Merge settings
  Object.assign(settings, syncSettings);

  let currentHostname = '';
  let siteSettings = settings.convertili_site_settings || {};

  // Set toggle state
  enableToggle.checked = settings.convertili_enabled !== false;
  replaceToggle.checked = settings.convertili_replace_mode === true;

  // Show/hide replace mode info based on toggle state
  function updateReplaceModeInfo() {
    if (replaceToggle.checked) {
      replaceModeInfo.style.display = 'block';
    } else {
      replaceModeInfo.style.display = 'none';
    }
  }
  updateReplaceModeInfo();

  // Set selected currencies (default to EUR, TND, USD)
  const selectedCurrencies = settings.convertili_currencies || ['EUR', 'TND', 'USD'];
  currencyCheckboxes.forEach(checkbox => {
    checkbox.checked = selectedCurrencies.includes(checkbox.value);
  });

  // Set offline mode state
  offlineModeToggle.checked = settings.convertili_offline_mode || false;
  
  // Generate manual rate inputs
  generateManualRateInputs(selectedCurrencies, settings);

  // Load providers from storage (structured provider objects)
  const storedProviders = settings.convertili_providers || null;
  let providers = [];
  if (storedProviders && Array.isArray(storedProviders)) {
    providers = storedProviders;
  } else {
    providers = [{ name: 'ExchangeRate-API', url: 'https://api.exchangerate-api.com/v4/latest/TRY', key: '' }];
  }

  function renderProviders() {
    providersContainer.innerHTML = '';
    providers.forEach((p, idx) => {
      const row = document.createElement('div');
  // Accessibility attributes for the provider row
  row.setAttribute('role', 'listitem');
  row.setAttribute('aria-label', `Provider ${idx+1}: ${p.name || p.url}`);
  row.setAttribute('aria-roledescription', 'draggable provider');
      row.style.display = 'flex';
      row.style.gap = '8px';
      row.style.alignItems = 'center';
  row.draggable = true;
      row.dataset.index = idx;

  // accessibility: make row focusable and add drag handle
  row.tabIndex = 0;
  row.classList.add('provider-row');

  const dragHandle = document.createElement('div');
  dragHandle.className = 'drag-handle';
  dragHandle.title = 'Drag to reorder or focus row and use Alt+↑ / Alt+↓ to move';
  dragHandle.setAttribute('role', 'button');
  dragHandle.setAttribute('aria-label', `Drag handle for provider ${idx+1}. Use mouse or touch to drag or focus and press Alt+Arrow keys to move.`);
  dragHandle.setAttribute('tabindex', '0');
  dragHandle.setAttribute('aria-grabbed', 'false');
  dragHandle.innerHTML = '≡';
  // prevent dragging from inputs; allow starting drag from handle
  dragHandle.addEventListener('mousedown', (e) => { e.stopPropagation(); });
  dragHandle.addEventListener('touchstart', (e) => { e.stopPropagation(); });
  row.prepend(dragHandle);

      // Drag handlers for reordering
      row.addEventListener('dragstart', (e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(idx));
        row.style.opacity = '0.5';
        row.classList.add('dragging');
    const handle = row.querySelector('.drag-handle'); if (handle) handle.setAttribute('aria-grabbed', 'true');
      });
      row.addEventListener('dragend', () => {
        row.style.opacity = '';
        // cleanup borders
        document.querySelectorAll('.provider-drop-target').forEach(el => el.classList.remove('provider-drop-target'));
        row.classList.remove('dragging');
    const handle = row.querySelector('.drag-handle'); if (handle) handle.setAttribute('aria-grabbed', 'false');
  announce({ key: 'providerMovedTo', params: { pos: idx+1 } });
      });
      row.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        row.classList.add('provider-drop-target');
      });
      row.addEventListener('dragleave', () => {
        row.classList.remove('provider-drop-target');
      });
      row.addEventListener('drop', (e) => {
        e.preventDefault();
        const src = parseInt(e.dataTransfer.getData('text/plain'), 10);
        const dest = parseInt(row.dataset.index, 10);
        if (!isNaN(src) && !isNaN(dest) && src !== dest) {
          const moved = providers.splice(src, 1)[0];
          providers.splice(dest, 0, moved);
          renderProviders();
          announce({ key: 'providerMovedTo', params: { pos: dest+1 } });
        }
      });
      const label = document.createElement('input');
      label.style.flex = '1';
      label.value = p.name || '';
      label.placeholder = `Provider ${idx+1}`;

      const url = document.createElement('input');
      url.style.flex = '2';
      url.style.fontFamily = 'monospace';
      url.style.fontSize = '12px';
      url.value = p.url || '';

      const keyInput = document.createElement('input');
      keyInput.style.flex = '1';
      keyInput.placeholder = 'API Key (optional)';
      keyInput.value = p.key || '';

      const btns = document.createElement('div');
      btns.style.display = 'flex';
      btns.style.gap = '6px';

  const upBtn = document.createElement('button');
  upBtn.className = 'action-button secondary';
  upBtn.textContent = '↑';
  upBtn.onclick = () => { if (idx > 0) { const t = providers[idx-1]; providers[idx-1] = providers[idx]; providers[idx] = t; renderProviders(); } };

  const downBtn = document.createElement('button');
  downBtn.className = 'action-button secondary';
  downBtn.textContent = '↓';
  downBtn.onclick = () => { if (idx < providers.length -1) { const t = providers[idx+1]; providers[idx+1] = providers[idx]; providers[idx] = t; renderProviders(); } };

      const removeBtn = document.createElement('button');
      removeBtn.className = 'action-button secondary';
      removeBtn.textContent = 'Remove';
  removeBtn.onclick = () => { providers.splice(idx, 1); renderProviders(); announce({ key: 'providerRemoved' }); };

      // update provider object when inputs change
      [label, url, keyInput].forEach((el) => {
        el.oninput = () => {
          providers[idx] = { name: label.value.trim(), url: url.value.trim(), key: keyInput.value.trim() };
        };
      });

  // Make inputs accessible
  label.setAttribute('aria-label', `Provider name ${idx+1}`);
  url.setAttribute('aria-label', `Provider URL ${idx+1}`);
  keyInput.setAttribute('aria-label', `Provider API key ${idx+1}`);

      btns.appendChild(upBtn);
      btns.appendChild(downBtn);
      btns.appendChild(removeBtn);

      row.appendChild(label);
      row.appendChild(url);
      row.appendChild(keyInput);
      row.appendChild(btns);
      providersContainer.appendChild(row);
    });
  // Announce updated provider count for screen readers
  announce({ key: 'providersCount', params: { count: providers.length } });
  }

  // keyboard accessibility: move focused provider with Alt+ArrowUp / Alt+ArrowDown
  providersContainer.addEventListener('keydown', (e) => {
    if (!(e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown'))) return;
    const active = document.activeElement.closest && document.activeElement.closest('.provider-row') ? document.activeElement.closest('.provider-row') : null;
    if (!active) return;
    const idx = parseInt(active.dataset.index, 10);
    if (isNaN(idx)) return;
    if (e.key === 'ArrowUp' && idx > 0) {
      const moved = providers.splice(idx, 1)[0];
      providers.splice(idx-1, 0, moved);
      renderProviders();
      // focus moved row
      const rows = providersContainer.querySelectorAll('.provider-row');
      if (rows[idx-1]) rows[idx-1].focus();
  announce({ key: 'providerMovedTo', params: { pos: idx } });
      e.preventDefault();
    } else if (e.key === 'ArrowDown' && idx < providers.length - 1) {
      const moved = providers.splice(idx, 1)[0];
      providers.splice(idx+1, 0, moved);
      renderProviders();
      const rows = providersContainer.querySelectorAll('.provider-row');
      if (rows[idx+1]) rows[idx+1].focus();
  announce({ key: 'providerMovedTo', params: { pos: idx+2 } });
      e.preventDefault();
    }
  });

  renderProviders();

  // Handle offline mode toggle
  offlineModeToggle.addEventListener('change', () => {
    chrome.storage.sync.set({
      convertili_offline_mode: offlineModeToggle.checked
    });
    
    updateManualRateInputsState();
    notifyContentScript('offlineModeChanged', { offlineMode: offlineModeToggle.checked });
  });

  // Handle refresh rates button
  refreshRatesButton.addEventListener('click', async () => {
    refreshRatesButton.disabled = true;
  refreshRatesButton.textContent = tstr('refreshing');
    
    try {
      // Force refresh rates
      await chrome.storage.local.remove(['convertili_rates', 'convertili_cache_time']);
      notifyContentScript('refreshRates', {});
      
      // Reload popup data after a short delay
      setTimeout(() => {
        location.reload();
      }, 1000);
    } catch (error) {
      console.error('Failed to refresh rates:', error);
  refreshRatesButton.disabled = false;
  refreshRatesButton.textContent = tstr('refreshRates');
    }
  });

  // Handle reset rates button
  resetRatesButton.addEventListener('click', () => {
    chrome.storage.local.remove(['convertili_manual_rates']);
    generateManualRateInputs(selectedCurrencies, {});
    notifyContentScript('manualRatesChanged', { manualRates: {} });
  });

  // Add provider from input fields
  addProviderButton.addEventListener('click', () => {
    const name = newProviderName.value.trim();
    const url = newProviderUrl.value.trim();
    const key = newProviderKey.value.trim();
    if (!url) return;
    providers.push({ name, url, key });
    newProviderName.value = '';
    newProviderUrl.value = '';
    newProviderKey.value = '';
    renderProviders();
  announce({ key: 'providerAdded' });
  });

  clearProvidersButton.addEventListener('click', () => {
    providers = [];
    renderProviders();
  announce({ key: 'providersCleared' });
  });

  // Save providers
  saveProvidersButton.addEventListener('click', () => {
    // Basic URL validation
    try {
      providers.forEach(p => {
        if (!p.url) throw new Error('Provider URL cannot be empty');
        new URL(p.url);
      });
    } catch (err) {
  alert(tstr('invalidProviderUrl') || 'One or more provider URLs are invalid. Please check and try again.');
      return;
    }

    // Persist provider objects
  chrome.storage.sync.set({ convertili_providers: providers });
  notifyContentScript('providersChanged', { providers });
  saveProvidersButton.textContent = tstr('savedShort');
  announce({ key: 'providersSaved' });
  setTimeout(() => { saveProvidersButton.textContent = tstr('saveProviders'); }, 1500);
  });

  // Reset providers to default
  resetProvidersButton.addEventListener('click', () => {
    providers = [{ name: 'ExchangeRate-API', url: 'https://api.exchangerate-api.com/v4/latest/TRY', key: '' }];
    renderProviders();
    chrome.storage.sync.set({ convertili_providers: providers });
    notifyContentScript('providersChanged', { providers });
  });

  // Handle currency selection
  currencyCheckboxes.forEach(checkbox => {
    checkbox.addEventListener('change', () => {
      console.log('Convertili: Currency checkbox changed:', checkbox.value, checkbox.checked);
      const checked = Array.from(currencyCheckboxes).filter(cb => cb.checked);
      
      if (checked.length > 3) {
        checkbox.checked = false;
        currencyWarning.style.display = 'block';
        setTimeout(() => {
          currencyWarning.style.display = 'none';
        }, 3000);
        return;
      }

      currencyWarning.style.display = 'none';
      
      const newSelectedCurrencies = checked.map(cb => cb.value);
      console.log('Convertili: New selected currencies:', newSelectedCurrencies);
      chrome.storage.sync.set({
        convertili_currencies: newSelectedCurrencies
      });

      // Update the currency list display
      updateCurrencyListDisplay(newSelectedCurrencies);
      
      // Regenerate manual rate inputs for new currencies
      generateManualRateInputs(newSelectedCurrencies, settings);

      // Notify content scripts of the change
      console.log('Convertili: Notifying content script of currency change');
      notifyContentScript('currenciesChanged', { currencies: newSelectedCurrencies });
    });
  });

  // Update currency list display
  updateCurrencyListDisplay(selectedCurrencies);

  // Load exchange rates
  try {
    if (settings.convertili_rates) {
      displayExchangeRates(settings.convertili_rates, selectedCurrencies);
    } else {
      exchangeRatesElement.textContent = tstr('notLoaded');
      exchangeRatesElement.className = 'value error';
    }
  } catch (error) {
    console.error('Failed to load exchange rates:', error);
    exchangeRatesElement.textContent = tstr('noRatesAvailable');
    exchangeRatesElement.className = 'value error';
  }

  // Load last updated time
  if (settings.convertili_cache_time) {
    const lastUpdated = new Date(settings.convertili_cache_time);
    lastUpdatedElement.textContent = formatRelativeTime(lastUpdated);
  } else {
  lastUpdatedElement.textContent = tstr('never');
  }

  // Get current tab info
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url) {
      const url = new URL(tab.url);
      currentHostname = url.hostname;
      let siteType = 'Unknown';
      let siteClass = 'error';
      
      if (url.hostname.includes('trendyol.com')) {
        siteType = tstr('trendyolLabel');
        siteClass = 'success';
      } else if (url.hostname.includes('akakce.com')) {
        siteType = tstr('akakceLabel');
        siteClass = 'success';
      } else if (url.hostname.includes('sahibinden.com')) {
        siteType = tstr('sahibindenLabel');
        siteClass = 'success';
      } else if (url.hostname.endsWith('.tr')) {
        siteType = tstr('turkishSiteLabel');
        siteClass = 'warning';
      } else {
        siteType = tstr('notTurkishSite');
        siteClass = 'error';
      }
      
      activeSiteElement.textContent = siteType;
      activeSiteElement.className = `value ${siteClass}`;
      
      // Update site-specific settings
      setupSiteSettings(currentHostname, siteSettings);
    }
  } catch (error) {
    console.error('Failed to get tab info:', error);
    activeSiteElement.textContent = tstr('notTurkishSite');
    activeSiteElement.className = 'value error';
  }

  // Setup language and format preferences
  currentLanguage = settings.convertili_language || 'en';
  languageSelect.value = currentLanguage;
  formatSelect.value = settings.convertili_number_format || 'en';
  displayModeSelect.value = settings.convertili_display_mode || 'inline';

  // Handle language change
  languageSelect.addEventListener('change', () => {
    currentLanguage = languageSelect.value;
    chrome.storage.sync.set({
      convertili_language: currentLanguage
    });
    updateUILanguage();
    notifyContentScript('languageChanged', { language: currentLanguage });
  });

  // Handle format change
  formatSelect.addEventListener('change', () => {
    chrome.storage.sync.set({
      convertili_number_format: formatSelect.value
    });
    notifyContentScript('formatChanged', { format: formatSelect.value });
  });

  // Handle display mode change
  displayModeSelect.addEventListener('change', () => {
    chrome.storage.sync.set({
      convertili_display_mode: displayModeSelect.value
    });
    notifyContentScript('displayModeChanged', { displayMode: displayModeSelect.value });
  });

  // Initialize UI language
  updateUILanguage();

  // Handle export settings
  exportSettingsButton.addEventListener('click', async () => {
    const allSettings = {
      ...settings,
      exportDate: new Date().toISOString(),
      extensionVersion: '2.0.0'
    };
    
    const blob = new Blob([JSON.stringify(allSettings, null, 2)], {
      type: 'application/json'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `convertili-settings-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  // Handle import settings
  importFileInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const importedSettings = JSON.parse(e.target.result);
        
        // Validate and import settings
        const syncSettings = {};
        const localSettings = {};
        
        // Sync settings
        if (importedSettings.convertili_enabled !== undefined) {
          syncSettings.convertili_enabled = importedSettings.convertili_enabled;
        }
        if (importedSettings.convertili_currencies) {
          syncSettings.convertili_currencies = importedSettings.convertili_currencies;
        }
        if (importedSettings.convertili_offline_mode !== undefined) {
          syncSettings.convertili_offline_mode = importedSettings.convertili_offline_mode;
        }
        if (importedSettings.convertili_site_settings) {
          syncSettings.convertili_site_settings = importedSettings.convertili_site_settings;
        }
        if (importedSettings.convertili_language) {
          syncSettings.convertili_language = importedSettings.convertili_language;
        }
        if (importedSettings.convertili_number_format) {
          syncSettings.convertili_number_format = importedSettings.convertili_number_format;
        }
        if (importedSettings.convertili_display_mode) {
          syncSettings.convertili_display_mode = importedSettings.convertili_display_mode;
        }
        
        // Local settings
        if (importedSettings.convertili_manual_rates) {
          localSettings.convertili_manual_rates = importedSettings.convertili_manual_rates;
        }
        
        // Apply settings
        if (Object.keys(syncSettings).length > 0) {
          await chrome.storage.sync.set(syncSettings);
        }
        if (Object.keys(localSettings).length > 0) {
          await chrome.storage.local.set(localSettings);
        }
        
        // Show success message and reload
        alert('Settings imported successfully! The popup will reload.');
        location.reload();
        
      } catch (error) {
        alert('Failed to import settings. Please check the file format.');
        console.error('Import error:', error);
      }
    };
    reader.readAsText(file);
    
    // Reset file input
    event.target.value = '';
  });

  // Handle debug mode toggle
  debugModeToggle.addEventListener('change', () => {
    debugActions.style.display = debugModeToggle.checked ? 'flex' : 'none';
  });

  // Debug actions
  highlightPricesButton.addEventListener('click', () => {
    notifyContentScript('debugHighlightPrices', {});
  });

  showParsingInfoButton.addEventListener('click', () => {
    notifyContentScript('debugShowParsingInfo', {});
  });

  clearHighlightsButton.addEventListener('click', () => {
    notifyContentScript('debugClearHighlights', {});
  });

  // Rate comparison tool
  quickAmountButtons.forEach(button => {
    button.addEventListener('click', () => {
      // Remove active class from all buttons
      quickAmountButtons.forEach(btn => btn.classList.remove('active'));
      // Add active class to clicked button
      button.classList.add('active');
      // Set amount in input
      const amount = parseFloat(button.dataset.amount);
      comparisonAmountInput.value = amount;
      // Calculate comparison
      calculateRateComparison(amount);
    });
  });

  comparisonAmountInput.addEventListener('input', () => {
    // Remove active class from quick buttons when user types
    quickAmountButtons.forEach(btn => btn.classList.remove('active'));
    const amount = parseFloat(comparisonAmountInput.value);
    if (amount > 0) {
      calculateRateComparison(amount);
    } else {
      comparisonResultsDiv.style.display = 'none';
    }
  });

  calculateComparisonButton.addEventListener('click', () => {
    const amount = parseFloat(comparisonAmountInput.value);
    if (amount > 0) {
      calculateRateComparison(amount);
    }
  });

  // Handle toggle changes
  enableToggle.addEventListener('change', async () => {
    console.log('Convertili: Enable toggle changed to:', enableToggle.checked);
    await chrome.storage.sync.set({
      convertili_enabled: enableToggle.checked
    });

    // Notify content scripts of the change
    notifyContentScript('toggleEnabled', { enabled: enableToggle.checked });
  });

  // Handle replace mode toggle
  replaceToggle.addEventListener('change', async () => {
    await chrome.storage.sync.set({
      convertili_replace_mode: replaceToggle.checked
    });

    // Update the info display
    updateReplaceModeInfo();

    // Notify content scripts of the change
    notifyContentScript('toggleReplaceMode', { 
      replaceMode: replaceToggle.checked 
    });

    // Show feedback to user
    console.log('Replace mode:', replaceToggle.checked ? 'enabled' : 'disabled');
  });




});

function updateCurrencyListDisplay(currencies) {
  const currencyListElement = document.getElementById('currencyList');
  currencyListElement.innerHTML = '';
  
  currencies.forEach(currency => {
    const tag = document.createElement('span');
    tag.className = 'currency-tag';
    tag.textContent = currency;
    currencyListElement.appendChild(tag);
  });
}

function notifyContentScript(action, data) {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      if (!tab || !tab.id) return resolve(false);
      try {
        chrome.tabs.sendMessage(tab.id, { action, ...data }, () => {
          // callback runs even if receiver doesn't send response; resolve true
          resolve(true);
        });
      } catch (e) {
        // content script not available or sendMessage failed
        resolve(false);
      }
    });
  });
}

function displayExchangeRates(rates, selectedCurrencies = null) {
  const exchangeRatesElement = document.getElementById('exchangeRates');
  
  if (rates && Object.keys(rates).length > 0) {
    const currenciesToShow = selectedCurrencies || Object.keys(rates);
    const rateStrings = currenciesToShow
      .filter(currency => rates[currency])
      .map(currency => {
    return `${tstr('oneTRYEquals')} ${rates[currency].toFixed(4)} ${currency}`;
      });
    
    exchangeRatesElement.innerHTML = rateStrings.join('<br>');
    exchangeRatesElement.className = 'value';
  } else {
  exchangeRatesElement.textContent = tstr('noRatesAvailable');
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

function generateManualRateInputs(currencies, settings) {
  const container = document.getElementById('manualRatesContainer');
  const manualRates = settings.convertili_manual_rates || {};
  const apiRates = settings.convertili_rates || {};
  
  container.innerHTML = '';
  
  // local copy to accumulate manual rate changes before persisting
  let stagedManualRates = { ...manualRates };

  // small debounce helper to batch writes
  function debounce(fn, wait) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
  }

  const persistStaged = debounce(() => {
    chrome.storage.local.set({ convertili_manual_rates: stagedManualRates });
    notifyContentScript('manualRatesChanged', { manualRates: stagedManualRates });
  }, 250);

  currencies.forEach(currency => {
    const group = document.createElement('div');
    group.className = 'rate-input-group';
    
    const label = document.createElement('label');
    label.textContent = `1 TRY =`;
    
    const input = document.createElement('input');
    input.type = 'number';
    input.step = '0.0001';
    input.placeholder = apiRates[currency] ? apiRates[currency].toFixed(4) : '0.0000';
    input.value = manualRates[currency] || '';
    input.id = `rate-${currency}`;
    
    const currencyLabel = document.createElement('span');
    currencyLabel.textContent = currency;
    currencyLabel.style.marginLeft = '8px';
    currencyLabel.style.minWidth = '40px';
    currencyLabel.style.fontWeight = '500';
    
    // Handle input changes
    input.addEventListener('input', () => {
      const value = parseFloat(input.value);
      if (!isNaN(value) && value > 0) {
        stagedManualRates[currency] = value;
      } else if (input.value === '') {
        delete stagedManualRates[currency];
      }
      // Persist after debounce
      persistStaged();
    });
    
    group.appendChild(label);
    group.appendChild(input);
    group.appendChild(currencyLabel);
    container.appendChild(group);
  });
  
  updateManualRateInputsState();
}

function updateManualRateInputsState() {
  const offlineMode = document.getElementById('offlineMode').checked;
  const inputs = document.querySelectorAll('#manualRatesContainer input');
  const refreshButton = document.getElementById('refreshRates');
  
  inputs.forEach(input => {
    input.disabled = !offlineMode;
  });
  
  refreshButton.disabled = offlineMode;
}

function setupSiteSettings(hostname, siteSettings) {
  const currentSiteToggle = document.getElementById('currentSiteEnabled');
  const currentSiteLabel = document.getElementById('currentSiteLabel');
  const advancedToggle = document.getElementById('advancedToggle');
  const advancedSettings = document.getElementById('advancedSettings');
  const customSelectors = document.getElementById('customSelectors');
  const testSelectorsButton = document.getElementById('testSelectors');
  const saveSelectorsButton = document.getElementById('saveSelectors');
  
  if (!hostname) {
    document.querySelector('.site-settings').style.display = 'none';
    return;
  }
  
  // Update label
  currentSiteLabel.textContent = `Enable for ${hostname}`;
  
  // Set current site toggle state
  const siteSetting = siteSettings[hostname];
  currentSiteToggle.checked = siteSetting ? siteSetting.enabled !== false : true;
  
  // Set custom selectors
  customSelectors.value = siteSetting ? (siteSetting.selectors || []).join(', ') : '';
  
  // Handle current site toggle (use property assignment to avoid duplicate listeners)
  currentSiteToggle.onchange = () => {
    const newSiteSettings = { ...siteSettings };
    if (!newSiteSettings[hostname]) newSiteSettings[hostname] = {};
    newSiteSettings[hostname].enabled = currentSiteToggle.checked;
    chrome.storage.sync.set({ convertili_site_settings: newSiteSettings });
    notifyContentScript('siteSettingsChanged', { hostname, settings: newSiteSettings[hostname] });
  };
  
  // Handle advanced toggle
  advancedToggle.onclick = () => {
    const isVisible = advancedSettings.style.display !== 'none';
    advancedSettings.style.display = isVisible ? 'none' : 'block';
    advancedToggle.textContent = isVisible ? '⚙️ Advanced' : '✖️ Close';
  };
  
  // Handle test selectors
  testSelectorsButton.onclick = () => {
    const selectors = customSelectors.value.split(',').map(s => s.trim()).filter(Boolean);
    notifyContentScript('testSelectors', { selectors });
  };
  
  // Handle save selectors
  saveSelectorsButton.onclick = () => {
    const selectors = customSelectors.value.split(',').map(s => s.trim()).filter(Boolean);
    const newSiteSettings = { ...siteSettings };
    if (!newSiteSettings[hostname]) newSiteSettings[hostname] = {};
    newSiteSettings[hostname].selectors = selectors;
    chrome.storage.sync.set({ convertili_site_settings: newSiteSettings });
    notifyContentScript('siteSettingsChanged', { hostname, settings: newSiteSettings[hostname] });
  // Visual feedback
  saveSelectorsButton.textContent = tstr('savedShort');
  setTimeout(() => { saveSelectorsButton.textContent = tstr('save'); }, 2000);
  };
}

function updateUILanguage() {
  const t = translations[currentLanguage];
  
  // Update text content based on current language
  document.querySelector('label[for="enableToggle"]').textContent = t.enableConversion;
  document.querySelector('.currency-selection h3').textContent = t.targetCurrencies;
  document.querySelector('#currencyWarning small').textContent = t.maxCurrencyWarning;
  document.querySelector('.manual-rates h3').textContent = t.exchangeRateSettings;
  document.querySelector('.offline-toggle span').textContent = t.offlineMode;
  document.querySelector('#refreshRates').textContent = t.refreshRates;
  document.querySelector('#resetRates').textContent = t.resetRates;
  document.querySelector('.site-settings h3').textContent = t.siteSpecificSettings;
  document.querySelector('#advancedToggle').textContent = t.advanced;
  document.querySelector('label[for="customSelectors"]').textContent = t.customSelectors;
  document.querySelector('#testSelectors').textContent = t.testSelectors;
  document.querySelector('#saveSelectors').textContent = t.save;
  document.querySelector('.display-settings h3').textContent = t.displayLanguageSettings;
  
  // Update labels
  document.querySelector('label[for="languageSelect"]').textContent = t.language;
  document.querySelector('label[for="formatSelect"]').textContent = t.numberFormat;
  document.querySelector('label[for="displayModeSelect"]').textContent = t.displayMode;
  
  // Update select options
  const displayOptions = document.querySelectorAll('#displayModeSelect option');
  displayOptions[0].textContent = t.inline;
  displayOptions[1].textContent = t.below;
  displayOptions[2].textContent = t.compact;

  // Update other runtime button labels
  const saveProvidersBtn = document.getElementById('saveProviders');
  if (saveProvidersBtn) saveProvidersBtn.textContent = tstr('saveProviders');
  const addProviderBtn = document.getElementById('addProvider');
  if (addProviderBtn) addProviderBtn.textContent = t.save || 'Add Provider';
  const clearProvidersBtn = document.getElementById('clearProviders');
  if (clearProvidersBtn) clearProvidersBtn.textContent = t.maxCurrencyWarning ? 'Clear All' : 'Clear All';
}

// Historical Charts Feature - New in v3.2
let exchangeRateChart = null;
let chartData = [];

async function initializeCharts() {
  try {
    // Initialize chart on load
    await refreshChart();
    
    // Set up event listeners
    const refreshBtn = document.getElementById('refresh-chart');
    const currencySelect = document.getElementById('chart-currency');
    
    if (refreshBtn) {
      refreshBtn.addEventListener('click', refreshChart);
    }
    if (currencySelect) {
      currencySelect.addEventListener('change', refreshChart);
    }
  } catch (error) {
    console.error('Error initializing charts:', error);
  }
}

async function refreshChart() {
  const currencySelect = document.getElementById('chart-currency');
  const loading = document.getElementById('chart-loading');
  const canvas = document.getElementById('rate-chart');
  
  if (!currencySelect || !canvas) return;
  
  const currency = currencySelect.value;
  const ctx = canvas.getContext('2d');
  
  // Show loading state
  if (loading) loading.style.display = 'block';
  
  try {
    // Get historical data (simulate for now - in production would fetch real historical data)
    const historicalData = await getHistoricalExchangeRates(currency);
    
    // Clear previous chart
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw new chart
    drawChart(ctx, historicalData, currency);
    
    // Update stats
    updateChartStats(historicalData, currency);
    
  } catch (error) {
    console.error('Error refreshing chart:', error);
    // Show error state
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ef4444';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Failed to load chart data', canvas.width / 2, canvas.height / 2);
  } finally {
    if (loading) loading.style.display = 'none';
  }
}

async function getHistoricalExchangeRates(currency) {
  // In a real implementation, this would fetch from historical API
  // For now, generate simulated data based on current rates
  try {
    const result = await chrome.storage.local.get(['convertili_rates']);
    const currentRates = result.convertili_rates || {};
    const currentRate = currentRates[currency] || 1;
    
    // Generate 30 days of simulated historical data with realistic variation
    const data = [];
    const now = new Date();
    
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      // Add realistic variation (±3% of current rate) with some trending
      const trendFactor = Math.sin(i / 10) * 0.02;
      const randomFactor = (Math.random() - 0.5) * 0.06;
      const rate = currentRate * (1 + trendFactor + randomFactor);
      
      data.push({
        date: date,
        rate: Math.max(0.001, rate) // Ensure positive rate
      });
    }
    
    return data;
  } catch (error) {
    console.error('Error generating historical data:', error);
    return [];
  }
}

function drawChart(ctx, data, currency) {
  if (!data || data.length === 0) return;
  
  const canvas = ctx.canvas;
  const width = canvas.width;
  const height = canvas.height;
  const padding = 30;
  
  // Set up chart area
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  
  // Find min and max values for scaling
  const rates = data.map(d => d.rate);
  const minRate = Math.min(...rates);
  const maxRate = Math.max(...rates);
  const rateRange = maxRate - minRate || 0.001;
  
  // Clear and set background
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(0, 0, width, height);
  
  // Draw grid lines
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.3)';
  ctx.lineWidth = 1;
  
  // Horizontal grid lines
  for (let i = 0; i <= 4; i++) {
    const y = padding + (chartHeight * i / 4);
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(width - padding, y);
    ctx.stroke();
  }
  
  // Vertical grid lines
  for (let i = 0; i <= 6; i++) {
    const x = padding + (chartWidth * i / 6);
    ctx.beginPath();
    ctx.moveTo(x, padding);
    ctx.lineTo(x, height - padding);
    ctx.stroke();
  }
  
  // Create gradient for line
  const gradient = ctx.createLinearGradient(0, padding, 0, height - padding);
  gradient.addColorStop(0, '#22d3ee');
  gradient.addColorStop(1, '#0891b2');
  
  // Draw chart line
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 2;
  ctx.beginPath();
  
  data.forEach((point, index) => {
    const x = padding + (chartWidth * index / (data.length - 1));
    const y = padding + chartHeight - ((point.rate - minRate) / rateRange * chartHeight);
    
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  
  ctx.stroke();
  
  // Draw area under the line
  ctx.fillStyle = 'rgba(34, 211, 238, 0.1)';
  ctx.beginPath();
  data.forEach((point, index) => {
    const x = padding + (chartWidth * index / (data.length - 1));
    const y = padding + chartHeight - ((point.rate - minRate) / rateRange * chartHeight);
    
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.lineTo(width - padding, height - padding);
  ctx.lineTo(padding, height - padding);
  ctx.closePath();
  ctx.fill();
  
  // Draw data points
  ctx.fillStyle = '#22d3ee';
  data.forEach((point, index) => {
    const x = padding + (chartWidth * index / (data.length - 1));
    const y = padding + chartHeight - ((point.rate - minRate) / rateRange * chartHeight);
    
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  });
  
  // Draw labels
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '10px Arial';
  
  // Y-axis labels (rates)
  for (let i = 0; i <= 4; i++) {
    const rate = minRate + (rateRange * i / 4);
    const y = padding + chartHeight - (chartHeight * i / 4);
    ctx.textAlign = 'right';
    ctx.fillText(rate.toFixed(4), padding - 5, y + 3);
  }
  
  // X-axis labels (dates)
  ctx.textAlign = 'center';
  for (let i = 0; i <= 6; i++) {
    const dataIndex = Math.floor((data.length - 1) * i / 6);
    if (dataIndex < data.length) {
      const date = data[dataIndex].date;
      const x = padding + (chartWidth * i / 6);
      ctx.fillText(
        `${date.getMonth() + 1}/${date.getDate()}`,
        x,
        height - padding + 15
      );
    }
  }
  
  // Chart title
  ctx.fillStyle = '#f1f5f9';
  ctx.font = 'bold 12px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(`TRY to ${currency} - 30 Day Trend`, width / 2, 15);
}

function updateChartStats(data, currency) {
  if (!data || data.length === 0) return;
  
  const rates = data.map(d => d.rate);
  const currentRate = rates[rates.length - 1];
  const firstRate = rates[0];
  const change = ((currentRate - firstRate) / firstRate * 100);
  
  // Update current rate
  const currentRateEl = document.getElementById('current-rate');
  if (currentRateEl) {
    currentRateEl.textContent = `${currentRate.toFixed(4)} ${currency}`;
  }
  
  // Update change
  const changeElement = document.getElementById('rate-change');
  if (changeElement) {
    const changeText = `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`;
    changeElement.textContent = changeText;
    changeElement.style.color = change >= 0 ? '#10b981' : '#ef4444';
  }
}

// Initialize charts when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  // Small delay to ensure all elements are rendered
  setTimeout(initializeCharts, 100);
});

async function calculateRateComparison(amount) {
  if (!amount || amount <= 0) {
    comparisonResultsDiv.style.display = 'none';
    return;
  }

  try {
    // Get current rates and settings
    const result = await chrome.storage.local.get([
      'convertili_rates', 
      'convertili_manual_rates',
      'convertili_cache_time'
    ]);
    
    const syncResult = await chrome.storage.sync.get([
      'convertili_currencies',
      'convertili_offline_mode',
      'convertili_number_format'
    ]);

    const rates = result.convertili_rates || {};
    const manualRates = result.convertili_manual_rates || {};
    const selectedCurrencies = syncResult.convertili_currencies || ['EUR', 'TND', 'USD'];
    const offlineMode = syncResult.convertili_offline_mode || false;
    const numberFormat = syncResult.convertili_number_format || 'en';

    // Get effective rates (manual overrides API rates)
    const effectiveRates = { ...rates, ...manualRates };

    const comparisons = [];
    
    for (const currency of selectedCurrencies) {
      if (effectiveRates[currency]) {
        const convertedAmount = amount * effectiveRates[currency];
        comparisons.push({
          currency,
          amount: convertedAmount,
          rate: effectiveRates[currency],
          isManual: manualRates.hasOwnProperty(currency)
        });
      }
    }

    // Display results
    displayComparisonResults(comparisons, numberFormat, amount);
    
  } catch (error) {
    console.error('Error calculating rate comparison:', error);
    comparisonResultsDiv.innerHTML = '<div style="color: #e74c3c; text-align: center;">Error calculating rates</div>';
    comparisonResultsDiv.style.display = 'block';
  }
}

function displayComparisonResults(comparisons, numberFormat, originalAmount) {
  if (comparisons.length === 0) {
  comparisonResultsDiv.innerHTML = `<div style="color: #7f8c8d; text-align: center;">${tstr('noRatesAvailable')}</div>`;
    comparisonResultsDiv.style.display = 'block';
    return;
  }

  // use shared maps

  let html = '';
  
  comparisons.forEach(comp => {
  const formattedAmount = formatCurrency(comp.amount, comp.currency, numberFormat);
  const flag = CURRENCY_FLAGS[comp.currency] || '';
  const symbol = CURRENCY_SYMBOLS[comp.currency] || comp.currency;
    const manualIndicator = comp.isManual ? ' 📌' : '';
    
    html += `
      <div class="comparison-row">
        <div class="comparison-currency">
          ${flag} ${comp.currency}${manualIndicator}
        </div>
        <div class="comparison-amount">${formattedAmount}</div>
      </div>
    `;
  });

  // Add rate info at the bottom
  const formattedOriginal = formatNumber(originalAmount, numberFormat);
  html += `
    <div style="margin-top: 10px; padding-top: 8px; border-top: 1px solid #eee; font-size: 11px; color: #666; text-align: center;">
      ${formattedOriginal} ₺ = ${comparisons.map(c => formatCurrency(c.amount, c.currency, numberFormat)).join(' • ')}
    </div>
  `;

  comparisonResultsDiv.innerHTML = html;
  comparisonResultsDiv.style.display = 'block';
}

function formatCurrency(amount, currency, locale) {
  const symbol = CURRENCY_SYMBOLS[currency] || currency;
  // For currencies like JPY that don't use decimals
  if (currency === 'JPY') return `${Math.round(amount)} ${symbol}`;
  return `${formatNumber(amount, locale)} ${symbol}`;
}

function formatNumber(number, locale) {
  switch (locale) {
    case 'tr':
      return number.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    case 'ar':
      return number.toLocaleString('ar-TN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    default:
      return number.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
}

// Helper function to format currency for display
function formatCurrency(amount, currency) {
  const symbols = {
    'EUR': '€', 'USD': '$', 'TND': 'د.ت', 'GBP': '£',
    'CHF': 'CHF', 'CAD': 'CA$', 'AUD': 'AU$', 'JPY': '¥', 'TRY': '₺'
  };
  
  if (currency === 'JPY') {
    return `${Math.round(amount)} ${symbols[currency] || currency}`;
  }
  
  return `${amount.toFixed(2)} ${symbols[currency] || currency}`;
}

// Initialize script on load
console.log('Convertili popup script loaded successfully');
