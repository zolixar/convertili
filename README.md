# Convertili - Simple Currency Converter 💱

A lightweight Chrome extension that automatically converts Turkish Lira (TRY) prices to other currencies while browsing Turkish websites. Features a beautiful dark glass-morphism popup interface and clean price conversions.

## ✨ Features

- **Automatic Price Detection**: Detects Turkish Lira prices on websites and shows conversions
- **Multi-Currency Support**: Convert to EUR, USD, and TND simultaneously  
- **Real-time Exchange Rates**: Fetches current exchange rates with 1-hour caching from exchangerate-api.com
- **Dark Glass Interface**: Beautiful dark theme with glass-morphism effects and smooth animations
- **Clean Price Display**: Simple red italic text conversions without boxes or backgrounds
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
- With conversion: `1.299,99 ₺` *40.00 EUR | 43.62 USD | 134.71 TND* (in red italic text)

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
- **Glass-morphism UI**: Dark theme with backdrop blur and glass effects
- **Clean Conversions**: Red italic text without boxes or backgrounds

### Exchange Rate API
- Primary: `api.exchangerate-api.com` with automatic fetching
- Fallback: Uses default rates if API unavailable
- Cache: 1 hour local storage caching with smart refresh
- Error Handling: Graceful fallback to default rates

## � Visual Design

### Dark Glass-Morphism Popup
- **Modern Dark Theme**: Deep blue gradient background with glass effects
- **Backdrop Blur**: Beautiful translucent sections with blur effects
- **Smooth Animations**: Glass toggle switches and hover transitions
- **Premium Feel**: Subtle shadows, borders, and gradients

### Clean Price Conversions
- **Red Italic Text**: Simple, clean conversion display
- **No Boxes**: Removed backgrounds and borders for minimal look  
- **Hover Effects**: Subtle color changes on interaction
- **High Contrast**: Easy to distinguish from original prices

## �🌍 Supported Sites

Works on all Turkish websites (`.tr` domains) including:
- Trendyol.com
- Akakce.com  
- Sahibinden.com
- Any Turkish e-commerce site

## ⚙️ Settings

- **Enable/Disable**: Sleek glass toggle to turn conversion on/off
- **Currency Selection**: Choose EUR, USD, and/or TND with flag indicators
- **Dark Glass Interface**: Beautiful backdrop blur with smooth animations
- **Automatic Updates**: Settings sync across Chrome instances
- **Real-time Rates**: Live exchange rates with visual indicators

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
- **CSS3**: Glass-morphism effects with backdrop-filter and gradients
- **Regex**: Advanced Turkish price pattern matching
- **Modern UI**: Dark theme with smooth animations and transitions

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

**Version**: 1.0.0 (Refined)  
**Size**: ~12KB total  
**Performance**: Minimal resource usage with smart caching  
**Design**: Dark glass-morphism with modern aesthetics  
**Compatibility**: All modern browsers supporting backdrop-filter

Enjoy beautiful and fast currency conversion while shopping on Turkish websites! 🛍️✨
