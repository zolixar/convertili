# Convertili 💱

**Advanced Turkish Lira Price Converter - Dark/Silver Moody Edition**

A premium Chrome extension that automatically converts Turkish Lira (TRY) prices to multiple currencies with a stunning dark/silver interface, glass-morphism effects, and comprehensive price tracking capabilities.

## ✨ **Key Features**

### 🎨 **Stunning Dark/Silver Interface**
- **Moody Glass-Morphism**: Beautiful dark theme with silver accents and glass effects
- **Premium Gradients**: Sophisticated color schemes with backdrop blur
- **Smooth Animations**: Professional spring-based transitions and micro-interactions
- **Site-Specific Themes**: Custom color schemes for Trendyol (amber), Akakce (blue), Sahibinden (green)

### 🔄 **Advanced Price Conversion**
- **Normal Mode**: Shows conversions alongside original prices with glass-morphism badges
- **Replace Mode**: 🆕 Directly replaces Turkish Lira prices with your preferred currency
- **Multi-Currency Support**: EUR, USD, TND, GBP, CHF, CAD, AUD, JPY (select up to 3)
- **Smart Formatting**: Enhanced dark-themed currency indicators with glow effects

### 📊 **Smart Price Tracking** 🆕
- **Real-time Monitoring**: Track price changes with 📊 buttons on any converted price
- **Price History**: Stores up to 30 data points per tracked product
- **Smart Alerts**: Notifications when prices drop below tracked averages
- **Management Interface**: View, remove, and manage all tracked prices from popup
- **Persistent Storage**: Data saved across browser sessions

### 🌐 **Enhanced Site Support**
- **Premium Optimized Sites**: Trendyol.com, Akakce.com, Sahibinden.com with custom themes
- **Universal Support**: All .tr domains with intelligent price detection
- **Custom Selectors**: Advanced CSS selector customization for any site
- **Per-Site Controls**: Granular enable/disable controls with visual feedback

### ⚙️ **Professional Features**
- **Multiple Exchange Rate Providers**: Robust API management with automatic fallback
- **Offline Mode**: Manual rate override with real-time validation
- **Rate Comparison Tool**: Built-in currency calculator with quick amount buttons
- **Debug Tools**: Advanced price highlighting and parsing diagnostics
- **Backup & Import**: Complete settings export/import with validation

## 🚀 **Installation**

### Quick Install
1. **Download** or clone this repository
2. **Open Chrome** and navigate to `chrome://extensions/`
3. **Enable Developer mode** in the top right corner
4. **Click "Load unpacked"** and select the `dist` folder
5. **Pin the extension** icon to your toolbar for easy access

### System Requirements
- Chrome/Chromium 88+ or Edge 88+
- JavaScript enabled
- Internet connection for live exchange rates

## 🎯 **Usage Guide**

### 🔧 **Basic Setup**
1. **Click the extension icon** to open the stunning dark interface
2. **Enable conversion** using the toggle in the Essential Status section
3. **Select target currencies** (up to 3) with flag indicators
4. **Visit Turkish e-commerce sites** to see automatic conversions with glass effects

### 📊 **Price Tracking Setup** 🆕
1. **Enable Price Tracking** in the Price Tracking section
2. **Click 📊 buttons** that appear next to converted prices
3. **Monitor tracked prices** in the popup interface
4. **Receive notifications** when prices drop significantly

### 🎨 **Interface Customization**
- **Collapsible Sections**: Click section headers to expand/collapse
- **Priority Badges**: Essential (green), Common (amber), Advanced (purple)
- **Dark Theme**: Automatic dark mode with silver accents
- **Glass Effects**: Backdrop blur and transparency throughout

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

## 🎨 **Visual Showcase**

### **Dark/Silver Moody Interface** 🆕
- **Glass-Morphism Cards**: Translucent sections with backdrop blur effects
- **Premium Gradients**: Multi-layered dark gradients with silver highlights
- **Interactive Animations**: Smooth hover effects and micro-interactions
- **System Typography**: Optimized fonts with enhanced readability

### **Enhanced Conversion Displays**
- **Trendyol Theme**: Warm amber glass badges with subtle glow effects
- **Akakce Theme**: Cool blue glass badges with depth shadows
- **Sahibinden Theme**: Fresh green glass badges with premium feel
- **Generic Sites**: Sophisticated silver-toned glass badges

### **Premium UI Elements**
- **Priority Badges**: Color-coded Essential (green), Common (amber), Advanced (purple)
- **Collapsible Sections**: Smooth expand/collapse animations
- **Status Indicators**: Real-time visual feedback for all operations
- **Loading States**: Elegant pulse animations for better UX

## 🔧 **Technical Excellence**

### **Performance Optimizations** ⚡
- **Debounced Scanning**: Intelligent DOM monitoring with minimal CPU usage
- **Memory Management**: Automatic cleanup and resource optimization  
- **RequestAnimationFrame**: Butter-smooth 60fps animations
- **Efficient Observers**: Smart mutation detection with early exit conditions

### **Accessibility & Standards** ♿
- **WCAG 2.1 AA Compliance**: Full accessibility support
- **Keyboard Navigation**: Complete keyboard-only operation
- **Screen Reader Support**: Comprehensive ARIA implementation
- **High Contrast Mode**: Enhanced visibility for accessibility needs
- **Reduced Motion**: Respects user motion sensitivity preferences

### **Advanced Configuration** ⚙️
- **Exchange Rate Providers**: Multi-API support with automatic failover
- **Site-Specific Rules**: Custom CSS selectors for any website
- **Multi-Language**: English, Turkish, Arabic interface support
- **Display Modes**: Inline, below, or compact conversion layouts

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
- **Popup Interface**: Dark-themed collapsible sections with priority-based organization

### **Enhanced Price Detection** 🎯
- **Advanced Patterns**: Comprehensive Turkish price format recognition
- **Site-Specific Optimization**: Custom themes for major Turkish e-commerce sites
- **Custom Selectors**: User-defined CSS selectors with real-time validation
- **Smart Caching**: Intelligent element tracking with WeakSet optimization

### **Robust Storage & Performance** 💾
- **Chrome Storage API**: Synced settings with local cache optimization
- **Exchange Rate Management**: Multiple providers with automatic failover
- **Memory Efficiency**: Proper cleanup and resource management
- **Minimal Footprint**: Optimized for zero impact on page performance

## 🌟 **What's New in v3.2**

### **🎨 Dark/Silver Moody Theme**
- Complete interface redesign with sophisticated dark aesthetics
- Glass-morphism effects with backdrop blur throughout
- Premium gradient backgrounds with silver accents
- Enhanced contrast and readability

### **📊 Advanced Price Tracking**
- Real-time price monitoring with historical data
- Smart alert system for price drops
- Persistent storage across browser sessions
- Elegant management interface

### **⚡ Performance Enhancements**
- Optimized mutation observers with debouncing
- Memory leak prevention with proper cleanup
- Smooth 60fps animations with hardware acceleration
- Early exit conditions for better responsiveness

### **♿ Enhanced Accessibility**
- WCAG 2.1 AA compliance throughout
- Comprehensive keyboard navigation
- Screen reader optimization
- High contrast and reduced motion support

## 🤝 **Contributing**

We welcome contributions! Please feel free to:
- Report bugs and issues
- Suggest new features
- Submit pull requests
- Improve documentation

## 📜 **License**

This project is open source and available under the [MIT License](LICENSE).

## 🙏 **Acknowledgments**

- Exchange rate data provided by various API services
- Icons and design inspiration from modern UI/UX practices
- Community feedback and contributions

---

**Convertili v3.2** - Experience the future of currency conversion with our stunning dark/silver interface! 💫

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
