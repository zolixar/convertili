// Minimal i18n helper used by tests (copied for runtime)
const translations = {
  en: {
    refreshing: '🔄 Refreshing...',
    savedShort: '✓ Saved',
    saveProviders: 'Save Providers',
    notLoaded: 'Not loaded',
    never: 'Never',
    noRatesAvailable: 'No rates available',
    oneTRYEquals: '1 TRY =',
    announcements: {
      providerAdded: 'Provider added',
      providerRemoved: 'Provider removed',
      providersCleared: 'All providers cleared',
      providersSaved: 'Providers saved',
      providerMovedTo: 'Provider moved to position {pos}',
      providersCount: '{count} providers configured'
    },
    ui: {
      invalidProviderUrl: 'One or more provider URLs are invalid. Please check and try again.'
    }
  },
  tr: {
    refreshing: '🔄 Yenileniyor...',
    savedShort: '✓ Kaydedildi',
    saveProviders: 'Sağlayıcıları Kaydet',
    notLoaded: 'Yüklenmedi',
    never: 'Hiçbir zaman',
    noRatesAvailable: 'Kur bilgisi mevcut değil',
    oneTRYEquals: '1 TRY =',
    announcements: {
      providerAdded: 'Sağlayıcı eklendi',
      providerRemoved: 'Sağlayıcı kaldırıldı',
      providersCleared: 'Tüm sağlayıcılar temizlendi',
      providersSaved: 'Sağlayıcılar kaydedildi',
      providerMovedTo: 'Sağlayıcı {pos} konumuna taşındı',
      providersCount: '{count} sağlayıcı yapılandırıldı'
    },
    ui: {
      invalidProviderUrl: 'Bir veya daha fazla sağlayıcı URL\'si geçersiz. Lütfen kontrol edip tekrar deneyin.'
    }
  }
};

function tstr(currentLanguage, key, params) {
  const t = translations[currentLanguage] || translations.en;
  let val = t[key];
  if (val === undefined && t.ui && t.ui[key]) val = t.ui[key];
  if (val === undefined && t.announcements && t.announcements[key]) val = t.announcements[key];
  if (val === undefined) {
    const te = translations.en;
    val = te[key] || (te.ui && te.ui[key]) || (te.announcements && te.announcements[key]) || key;
  }
  if (params) {
    val = String(val).replace(/\{(\w+)\}/g, (_, p) => (params[p] !== undefined ? params[p] : ''));
  }
  return val;
}

function announce(announcerEl, currentLanguage, message) {
  if (!announcerEl) return;
  let final = message;
  if (typeof message === 'object' && message.key) {
    final = tstr(currentLanguage, message.key, message.params || {});
  }
  announcerEl.textContent = '';
  setTimeout(() => { announcerEl.textContent = final; }, 10);
}

// Expose global
try { if (typeof window !== 'undefined') {
  window.__convertili_i18n = { translations, tstr: (lang,key,params)=>tstr(lang,key,params), announce: (el,lang,msg)=>announce(el,lang,msg) };
}} catch(e) {}

// CommonJS exports for tests
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { tstr, announce, translations };
}
