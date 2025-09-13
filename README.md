# Convertili - Simple Currency Converter 💱

A lightweight Chrome extension that automatically converts Turkish Lira (TRY) prices to other currencies while browsing Turkish websites.

## ✨ Features

- **Automatic Price Detection**: Detects Turkish Lira prices on websites and shows conversions
- **Multi-Currency Support**: Convert to EUR, USD, and TND simultaneously  
- **Real-time Exchange Rates**: Fetches current exchange rates with 1-hour caching
- **Simple Interface**: Clean popup with easy enable/disable toggle
- **Lightweight**: Minimal resource usage with efficient price scanning

## 🚀 Installation

1. Download or clone this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the `dist` folder
5. The extension icon will appear in your toolbar

## 🎯 Usage

1. **Enable the extension** by clicking the Convertili icon in your toolbar
2. **Toggle conversion** on/off using the switch in the popup
3. **Select currencies** you want to see (up to 3: EUR, USD, TND)
4. **Visit Turkish websites** like Trendyol, Akakce, or Sahibinden
5. **See conversions** displayed next to Turkish Lira prices

### Example
- Original: `1.299,99 ₺`
- With conversion: `1.299,99 ₺ [40.00 EUR | 43.62 USD | 134.71 TND]`

## 🔧 Technical Details

### File Structure
```
dist/
├── manifest.json       # Extension configuration
├── content.js         # Price detection and conversion
├── popup.html         # Extension popup interface  
├── popup.js           # Popup functionality
├── background.js      # Service worker
├── styles.css         # Conversion styling
└── icons/            # Extension icons
```

### Key Features
- **Manifest V3**: Modern Chrome extension architecture
- **Efficient Scanning**: Uses TreeWalker for fast DOM traversal
- **Smart Caching**: 1-hour cache for exchange rates
- **Regex Patterns**: Comprehensive Turkish price format detection
- **WeakSet Tracking**: Prevents duplicate processing of elements

### Exchange Rate API
- Primary: `api.exchangerate-api.com`
- Fallback: Uses default rates if API unavailable
- Cache: 1 hour local storage caching

## 🌍 Supported Sites

Works on all Turkish websites (`.tr` domains) including:
- Trendyol.com
- Akakce.com  
- Sahibinden.com
- Any Turkish e-commerce site

## ⚙️ Settings

- **Enable/Disable**: Toggle conversion on/off
- **Currency Selection**: Choose EUR, USD, and/or TND
- **Automatic Updates**: Settings sync across Chrome instances

## 🔒 Permissions

- `activeTab`: Access current tab for price conversion
- `storage`: Save settings and cache exchange rates  
- `host_permissions`: Access Turkish websites for conversion

## 📱 Browser Compatibility

- Chrome 88+
- Chromium 88+
- Microsoft Edge 88+

## 🛠️ Development

The extension uses:
- **Vanilla JavaScript**: No external dependencies
- **Chrome Extension API**: Storage, tabs, runtime
- **CSS**: Simple styling for conversion display
- **Regex**: Turkish price pattern matching

## 🐛 Troubleshooting

**Conversions not showing?**
- Check if extension is enabled in popup
- Verify you're on a Turkish website (.tr or Turkish e-commerce)
- Refresh the page after changing settings

**Wrong exchange rates?**
- Rates update every hour automatically
- Check your internet connection
- Extension falls back to default rates if API unavailable

## 📄 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

- Exchange rates provided by exchangerate-api.com
- Icons and Turkish Lira symbol support
- Community feedback and testing

---

**Version**: 1.0.0 (Simplified)  
**Size**: ~15KB total  
**Performance**: Minimal resource usage  
**Compatibility**: All modern browsers

Enjoy simple and fast currency conversion while shopping on Turkish websites! 🛍️
