# Convertili 💱

**Advanced Turkish Lira Price Converter for Turkish E-commerce Websites**

A feature-rich Chrome extension that automatically converts Turkish Lira (TRY) prices to multiple currencies with modern UI, price replacement mode, and comprehensive customization options.

## ✨ Key Features

### 🔄 **Price Conversion Modes**
- **Normal Mode**: Shows conversions alongside original prices
- **Replace Mode**: 🆕 Directly replaces Turkish Lira prices with your preferred currency
- **Multi-Currency Support**: EUR, USD, TND, GBP, CHF, CAD, AUD, JPY (select up to 3)
- **Smart Formatting**: Currency-specific colors and visual indicators

### 🎨 **Modern Interface**
- **Collapsible Sections**: Organized UI with Essential/Common/Advanced priority levels
- **Smooth Animations**: Professional gradients and hover effects
- **State Persistence**: Remembers your preferred section states
- **Full Accessibility**: ARIA support, keyboard navigation, screen reader compatible

### 🌐 **Site Support**
- **Optimized Sites**: Trendyol.com, Akakce.com, Sahibinden.com
- **Generic Support**: All .tr domains
- **Custom Selectors**: Advanced users can define custom price detection rules
- **Per-Site Controls**: Enable/disable conversion on specific sites

### ⚙️ **Advanced Features**
- **Smart Price Tracking**: 📊 Monitor price changes and set alerts for tracked products 🆕
- **Multiple Exchange Rate Providers**: Automatic fallback and provider management
- **Offline Mode**: Manual rate override capabilities
- **Rate Comparison Tool**: Quick currency calculator
- **Debug Tools**: Price highlighting and parsing information
- **Backup & Import**: Settings export/import functionality

## 🚀 Installation

1. Download or clone this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the `dist` folder
5. The extension icon will appear in your toolbar

## 🎯 Usage

### Basic Setup
1. **Click the extension icon** to open the popup
2. **Enable conversion** using the toggle in the Status section
3. **Select currencies** (up to 3) in the Target Currencies section
4. **Visit Turkish e-commerce sites** to see automatic price conversions

### Price Replacement Mode 🆕
1. **Toggle "Replace Prices"** in the Status section
2. **Select your preferred currency** as the first option
3. **Browse sites** - original prices will be replaced with converted amounts
4. **Hover over replaced prices** to see original amounts and conversion details
5. **Toggle off** to return to normal conversion display

### Example
- **Normal Mode**: `1.299,99 ₺` → `1.299,99 ₺ [866.93 € | 2939.28 د.ت]`
- **Replace Mode**: `1.299,99 ₺` → `🔄 866.93 €` (hover shows original)

### Smart Price Tracking 📊 🆕
Track price changes and get alerts when prices drop:

1. **Enable Price Tracking** in the popup
2. **Click 📊 track buttons** next to converted prices on product pages
3. **View tracked prices** in the popup with price history
4. **Set alert thresholds** for your target currencies
5. **Get notifications** when prices drop below your thresholds

**Features:**
- **Automatic price updates** when revisiting tracked pages
- **Price history tracking** (last 30 data points)
- **Multi-currency alerts** for EUR, USD, TND
- **Product name detection** for easy identification
- **One-click access** to tracked product pages

## 📁 Project Structure

```
convertili/
├── dist/                          # Production files
│   ├── background.js              # Service worker
│   ├── content.js                 # Content script (main logic)
│   ├── popup.html                 # Extension popup interface
│   ├── popup.js                   # Popup functionality
│   ├── styles.css                 # Conversion styling
│   ├── manifest.json              # Extension manifest
│   └── icons/                     # Extension icons
│       ├── icon16.svg
│       ├── icon32.svg
│       ├── icon48.svg
│       └── icon128.svg
├── background.js                  # Root service worker (compatibility)
├── manifest.json                  # Root manifest (compatibility)
└── README.md                      # This file
```

## ⚙️ Technical Details

### Architecture
- **Manifest V3**: Modern Chrome extension architecture
- **Content Script**: Handles price detection and conversion display
- **Service Worker**: Manages extension lifecycle and API calls
- **Popup Interface**: Collapsible sections with priority-based organization

### Price Detection
- **Multiple Patterns**: Detects various Turkish price formats
- **Site-Specific Optimization**: Enhanced detection for major Turkish sites
- **Custom Selectors**: Support for user-defined CSS selectors

### Storage & Performance
- **Chrome Storage API**: Synced settings across devices
- **Intelligent Caching**: 1-hour refresh intervals for exchange rates
- **Performance Optimized**: Minimal impact on page load times

## 🛠️ Development

### File Overview
- **`content.js`**: Main conversion logic, price detection, UI injection
- **`popup.js`**: Settings interface, collapsible sections, state management
- **`background.js`**: Service worker, API calls, message handling
- **`styles.css`**: Conversion styling, replaced price indicators
- **`popup.html`**: Modern UI with gradients and smooth animations

### Key Technologies
- **JavaScript**: ES6+ features, async/await, Chrome APIs
- **CSS3**: Gradients, transitions, animations, responsive design
- **HTML5**: Semantic markup, accessibility attributes

## 📄 License

MIT License - see LICENSE file for details.

## 🔄 Version History

### v3.0.0 (Latest)
- ✅ **Price Replacement Mode**: Direct price replacement with target currency
- ✅ **Modern UI**: Collapsible sections with priority organization
- ✅ **Enhanced Accessibility**: Full ARIA support and keyboard navigation
- ✅ **Visual Improvements**: Gradients, animations, and hover effects
- ✅ **Optimized Icons**: Proper SVG icons with Turkish Lira symbol
- ✅ **Code Cleanup**: Improved file structure and organization

### Previous Versions
- v2.x: Multi-provider support, offline mode, accessibility features
- v1.x: Basic conversion functionality, site-specific support

## 🚀 Ready for Production

The extension is fully functional and ready for:
- ✅ Chrome Web Store submission
- ✅ Production use on Turkish e-commerce sites
- ✅ Further development and customization

**Enjoy seamless currency conversion while shopping Turkish sites!** 🛍️
