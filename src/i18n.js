// Minimal i18n helper used by tests
const translations = {
  en: {
    refreshing: '🔄 Refreshing...',
    savedShort: '✓ Saved',
    saveProviders: 'Save Providers',
    notLoaded: 'Not loaded',
    never: 'Never',
    noRatesAvailable: 'No rates available',
    oneTRYEquals: '1 TRY =',
    trendyolLabel: '🛒 Trendyol (Optimized)',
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
    never: 'Hiç',
    noRatesAvailable: 'Kurlar mevcut değil',
    oneTRYEquals: '1 TRY =',
    trendyolLabel: '🛒 Trendyol (Optimize)',
    announcements: {
      providerAdded: 'Sağlayıcı eklendi',
      providerRemoved: 'Sağlayıcı kaldırıldı',
      providersCleared: 'Tüm sağlayıcılar temizlendi',
      providersSaved: 'Sağlayıcılar kaydedildi',
      providerMovedTo: 'Sağlayıcı {pos} konumuna taşındı',
      providersCount: '{count} sağlayıcı yapılandırıldı'
    },
    ui: {
      invalidProviderUrl: 'Bir veya daha fazla sağlayıcı URLsi geçersiz. Lütfen kontrol edip tekrar deneyin.'
    }
  },
  ar: {
    refreshing: 'جارٍ التحديث 🔄',
    savedShort: '✓ تم الحفظ',
    saveProviders: 'حفظ المصادر',
    notLoaded: 'لم يتم التحميل',
    never: 'أبداً',
    noRatesAvailable: 'لا توجد أسعار متاحة',
    oneTRYEquals: '1 TRY =',
    trendyolLabel: '🛒 Trendyol (محسّن)',
    announcements: {
      providerAdded: 'تمت إضافة مصدر',
      providerRemoved: 'تمت إزالة المصدر',
      providersCleared: 'تم مسح جميع المصادر',
      providersSaved: 'تم حفظ المصادر',
      providerMovedTo: 'تم نقل المصدر إلى الموضع {pos}',
      providersCount: '{count} مصادر تم تكوينها'
    },
    ui: {
      invalidProviderUrl: 'عنوان URL الخاص بالمصدر غير صالح. يرجى التحقق والمحاولة مرة أخرى.'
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
  // small timeout to emulate behavior in popup
  setTimeout(() => { announcerEl.textContent = final; }, 10);
}

module.exports = { translations, tstr, announce };
// Expose a browser-friendly global for popup to consume without bundling
try {
  if (typeof window !== 'undefined') {
    window.__convertili_i18n = {
      translations,
      tstr: (lang, key, params) => tstr(lang, key, params),
      announce: (announcerEl, lang, message) => announce(announcerEl, lang, message)
    };
  }
} catch (e) {
  // noop
}
