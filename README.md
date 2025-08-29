# Convertili 🔄

**Multi-Currency Turkish Lira Price Converter for Turkish E-commerce Websites**

Convertili is a Chrome extension that automatically converts prices from Turkish Lira (TRY) to multiple currencies (EUR, TND, USD) on Turkish e-commerce websites with optimized support for major platforms like Trendyol, Akakce, and Sahibinden.

## 🌟 Features

- **Multi-Currency Support**: Converts TRY to EUR, TND, and USD simultaneously
- **Site-Specific Optimization**: Enhanced support for major Turkish e-commerce platforms:
  - 🛒 **Trendyol** - Product pages, search results, favorites
  - 💰 **Akakce** - Price comparison listings, product cards
  - 🏪 **Sahibinden** - Classified ads, product listings
  - 🌐 **Generic .tr sites** - Universal support for all Turkish domains
- **Automatic Detection**: Intelligent price recognition with site-specific parsing
- **Real-time Conversion**: Fetches current exchange rates from reliable API sources
- **Smart Caching**: Caches exchange rates locally to minimize API calls (refreshes hourly)
- **Dynamic Content Support**: Uses MutationObserver to handle single-page applications and dynamic content
- **Turkish Number Formatting**: Correctly parses various Turkish price formats
- **Non-intrusive Display**: Shows converted prices alongside original prices with site-appropriate styling
- **Error Handling**: Graceful fallbacks when API is unavailable
- **Performance Optimized**: Site-specific selectors for efficient price detection
- **Toggle Control**: Enable/disable conversion through popup interface

## 🎯 Supported Sites & Optimizations

### Primary Supported Platforms
| Site | Status | Features |
|------|--------|----------|
| **Trendyol** | ✅ Fully Optimized | Product cards, current prices, discounted prices, sponsored products |
| **Akakce** | ✅ Fully Optimized | Price comparison tables, vendor listings, product cards |
| **Sahibinden** | ✅ Fully Optimized | Classified ads, search results, detailed listings |
| **All .tr domains** | ✅ Generic Support | Universal Turkish site compatibility |

### Site-Specific Features
- **Trendyol**: Detects prices in product cards, favorites, search results
- **Akakce**: Handles price comparison tables and vendor price displays
- **Sahibinden**: Works with classified ad prices and table listings
- **Generic**: Fallback text-based scanning for any Turkish site

## 💰 Supported Price Formats

The extension recognizes various Turkish price formats:
- `1.234,56 ₺` (standard Turkish format)
- `₺ 1.234,56`
- `1.234,56 TL`
- `1.234,56 Türk Lirası`

## 🎯 Example Output

When you visit a Turkish e-commerce site, prices will be displayed like this:
```
Original: 1.500 ₺
Converted: 1.500 ₺ (≈ 43.50 € • 141.00 د.ت • 45.00 $)
```

## 🚀 Installation

### Development/Testing Installation

1. Clone this repository:
   ```bash
   git clone https://github.com/zolixar/convertili.git
   cd convertili
   ```

2. Open Chrome and navigate to `chrome://extensions/`

3. Enable "Developer mode" (toggle in top-right corner)

## 🎯 Usage

1. **Install the Extension**: Follow installation steps above
2. **Visit Turkish E-commerce Sites**: Navigate to sites like trendyol.com.tr or hepsiburada.com
3. **Automatic Conversion**: Prices will be automatically detected and converted
4. **View Conversions**: Converted prices appear next to original prices
5. **Toggle Feature**: Use the extension popup to enable/disable conversions

## 📁 Project Structure

```
convertili/
├── manifest.json          # Extension configuration (Manifest V3)
├── content.js             # Main conversion logic and DOM manipulation
├── background.js          # Service worker for lifecycle management
├── styles.css             # Styling for converted price display
├── popup.html             # Extension popup interface
├── popup.js               # Popup functionality and status display
├── icons/                 # Extension icons (placeholders)
│   └── README.md          # Icon guidelines
└── README.md              # This file
```

## ⚙️ Technical Details

### Manifest V3 Compliance
- Uses modern Chrome extension APIs and service workers
- Proper host permissions for target sites and API
- Content scripts with CSS injection

### Multi-Currency Conversion
- **Target Currencies**: EUR (Euro), TND (Tunisian Dinar), USD (US Dollar)
- **Display Format**: `100 ₺ (≈ 2.90 € • 9.40 د.ت • 3.00 $)`
- **Currency Symbols**: €, د.ت, $ for clear identification

### Price Detection Algorithm
1. Scans text nodes using TreeWalker API for optimal performance
2. Applies multiple regex patterns for Turkish price formats
3. Parses Turkish number formatting (dot as thousand separator, comma as decimal)
4. Converts using cached exchange rates for all target currencies
5. Injects converted prices as styled DOM elements

### Dynamic Content Handling
- MutationObserver monitors DOM changes for SPA support
- Debounced processing (100ms) to avoid performance issues
- WeakSet tracking to prevent duplicate processing
- Selective scanning based on currency indicators

### Exchange Rate Management
- Fetches rates from ExchangeRate-API (free tier supported)
- Caches all target currency rates in chrome.storage.local
- 1-hour cache validity with automatic refresh
- Fallback to cached rates if API unavailable
- Hardcoded emergency fallback rates

### Performance Optimizations
- **Efficient DOM Traversal**: TreeWalker for text node scanning
- **Selective Processing**: Only elements with currency indicators
- **Minimal API Calls**: Smart caching with 1-hour refresh
- **Debounced Updates**: Prevents excessive processing on dynamic pages

## 🎯 Target Websites

The extension automatically activates on Turkish e-commerce websites:
- `*.tr/*` (all Turkish domains)
- Popular sites: Trendyol, Hepsiburada, GittiGidiyor, N11, Sahibinden, and others

## 🔧 Development

### Prerequisites
- Chrome/Chromium browser (version 88+)
- Basic knowledge of JavaScript ES6+
- Understanding of Chrome Extension APIs (Manifest V3)

### Local Development
1. Make changes to the source files
2. Go to `chrome://extensions/`
3. Click the refresh icon for Convertili
4. Test on Turkish e-commerce websites

### Code Architecture
- **CurrencyConverter Class** (`content.js`):
  - Manages multi-currency exchange rate fetching and caching
  - Handles price detection using comprehensive regex patterns
  - Processes DOM mutations for dynamic content support
  - Creates and injects conversion display elements

- **Service Worker** (`background.js`):
  - Handles extension lifecycle events
  - Manages settings and storage cleanup
  - Provides message passing between components

- **Popup Interface** (`popup.html/js`):
  - Shows current exchange rates for all currencies
  - Displays last update time and cache status
  - Provides toggle control for enabling/disabling conversions
  - Indicates if current site is supported

## 🛡️ Privacy & Security

- **No Data Collection**: Extension doesn't collect, store, or transmit user data
- **Local Storage Only**: Exchange rates cached locally in browser storage
- **Minimal Permissions**: Only requests necessary permissions for functionality
- **Secure API Communication**: Only communicates with trusted exchange rate API
- **No User Tracking**: No analytics or tracking mechanisms

## 📝 Permissions

- `storage`: For caching exchange rates and settings locally
- `activeTab`: For popup to display current tab information
- `*://*.tr/*`: Access to Turkish websites for price conversion
- `https://api.exchangerate-api.com/*`: Access to exchange rate API

## 🐛 Troubleshooting

### Extension Not Working
1. Verify you're on a Turkish website (.tr domain)
2. Refresh the page after installing the extension
3. Check browser console (F12) for error messages
4. Ensure extension is enabled in chrome://extensions/

### No Converted Prices Showing
1. Confirm the page contains Turkish Lira prices (₺, TL symbols)
2. Check internet connection for API access
3. Try refreshing the page or reloading the extension
4. Verify extension is enabled via popup interface

### API Issues
1. Check if ExchangeRate-API is accessible from your network
2. Review browser console for network errors
3. Extension will automatically use cached rates as fallback
4. Hardcoded emergency rates available if all else fails

### Performance Issues
1. Extension is optimized but may impact very heavy pages
2. Disable and re-enable if needed via popup toggle
3. Clear browser cache if experiencing slowdowns

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Implement your changes with proper testing
4. Commit your changes: `git commit -am 'Add feature'`
5. Push to the branch: `git push origin feature-name`
6. Submit a pull request with detailed description

### Development Guidelines
- Follow existing code style and patterns
- Test on multiple Turkish e-commerce sites
- Ensure performance optimizations are maintained
- Update documentation for new features

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Exchange rates provided by [ExchangeRate-API](https://exchangerate-api.com/)
- Turkish e-commerce community for feature inspiration
- Chrome Extensions development community for best practices

## 📞 Support

If you encounter any issues or have suggestions:
- **GitHub Issues**: Open an issue with detailed description
- **Documentation**: Review troubleshooting section above
- **Browser Console**: Check F12 console for error messages
- **Community**: Share feedback with the Turkish e-commerce community

# Convertili 🔄

**Advanced Multi-Currency Turkish Lira Price Converter for Turkish E-commerce Websites**

Convertili is a feature-rich Chrome extension that automatically converts prices from Turkish Lira (TRY) to multiple user-selectable currencies with comprehensive customization options, offline capabilities, and advanced debugging tools.

## 🌟 Features

### Core Functionality
- **User-Selectable Currencies**: Choose up to 3 currencies from EUR, USD, TND, GBP, CHF, CAD, AUD, JPY
- **Multi-Provider Exchange Rates**: Fetches rates from multiple APIs with automatic fallback
- **Offline Mode**: Manual rate override with offline functionality
- **Smart Caching**: Intelligent caching with 1-hour refresh intervals

### Site Support & Customization
- **Enhanced Site Support**: Optimized for Trendyol, Akakce, Sahibinden, and all .tr domains
- **Per-Site Controls**: Enable/disable conversion on specific sites
- **Custom CSS Selectors**: Advanced users can define custom price detection selectors
- **Selector Testing**: Built-in tools to test and validate custom selectors

### Localization & Display
- **Multi-Language Support**: English, Turkish, and Arabic interface
- **Number Format Options**: English (1,234.56), Turkish (1.234,56), Arabic (١٬٢٣٤٫٥٦)
- **Display Modes**: Inline, below price, or compact formatting
- **Cultural Formatting**: Proper currency symbol placement for each locale

### Advanced Features
- **Settings Sync**: Synchronize preferences across devices using Chrome sync
- **Backup & Import**: Export/import settings as JSON for sharing and backup
- **Debug Tools**: Price highlighting, parsing information, and troubleshooting
- **Dynamic Content Support**: MutationObserver for single-page applications

## 🎯 Supported Sites & Optimizations

### Primary Supported Platforms
| Site | Status | Features |
|------|--------|----------|
| **Trendyol** | ✅ Fully Optimized | Product cards, current prices, discounted prices, sponsored products |
| **Akakce** | ✅ Fully Optimized | Price comparison tables, vendor listings, product cards |
| **Sahibinden** | ✅ Fully Optimized | Classified ads, search results, detailed listings |
| **All .tr domains** | ✅ Generic Support | Universal Turkish site compatibility with custom selectors |

## 💰 Supported Currencies & Formats

### Available Currencies
- 🇪🇺 **EUR** (Euro)
- 🇺🇸 **USD** (US Dollar)  
- 🇹🇳 **TND** (Tunisian Dinar)
- 🇬🇧 **GBP** (British Pound)
- 🇨🇭 **CHF** (Swiss Franc)
- 🇨🇦 **CAD** (Canadian Dollar)
- 🇦🇺 **AUD** (Australian Dollar)
- 🇯🇵 **JPY** (Japanese Yen)

### Supported Price Formats
The extension recognizes various Turkish price formats:
- `1.234,56 ₺` (standard Turkish format)
- `₺ 1.234,56`
- `1.234,56 TL`
- `1.234,56 Türk Lirası`

## 🎯 Example Output

When you visit a Turkish e-commerce site, prices will be displayed like this:
```
Original: 1.500 ₺
Converted: 1.500 ₺ (≈ 43.50 € • 141.00 د.ت • 45.00 $)
```

Display format adapts to your language and number format preferences.

## 🚀 Installation

### Chrome Web Store (Recommended)
Coming soon - extension will be available on the Chrome Web Store.

### Development Installation

1. Clone this repository:
   ```bash
   git clone https://github.com/zolixar/convertili.git
   cd convertili
   ```

2. Open Chrome and navigate to `chrome://extensions/`

3. Enable "Developer mode" (toggle in top-right corner)

4. Click "Load unpacked" and select the `convertili` folder

## 🎯 Usage

### Basic Usage
1. **Install the Extension**: Follow installation steps above
2. **Visit Turkish E-commerce Sites**: Navigate to sites like trendyol.com.tr or hepsiburada.com
3. **Automatic Conversion**: Prices will be automatically detected and converted
4. **View Conversions**: Converted prices appear next to original prices

### Advanced Configuration

#### Currency Selection
- Click the extension icon to open settings
- Select up to 3 target currencies from the available options
- Changes apply immediately to all open tabs

#### Exchange Rate Management
- **Online Mode**: Automatic rate fetching from multiple providers
- **Offline Mode**: Use manual rates when internet is unavailable
- **Manual Override**: Set custom exchange rates for any currency
- **Rate Refresh**: Force refresh rates or reset to defaults

#### Site-Specific Settings
- **Per-Site Toggle**: Enable/disable conversion for specific domains
- **Custom Selectors**: Define CSS selectors for advanced price detection
- **Selector Testing**: Test selectors with visual highlighting

#### Localization Options
- **Language**: Choose between English, Turkish, or Arabic interface
- **Number Format**: Select formatting style (English, Turkish, Arabic)
- **Display Mode**: Choose inline, below, or compact display

#### Backup & Sync
- **Settings Sync**: Automatically sync preferences across Chrome browsers
- **Export Settings**: Download settings as JSON file for backup
- **Import Settings**: Restore settings from previously exported file

## 📁 Project Structure

```
convertili/
├── manifest.json          # Extension configuration (Manifest V3)
├── content.js             # Main conversion logic and DOM manipulation
├── background.js          # Service worker for lifecycle management
├── styles.css             # Styling for converted price display
├── popup.html             # Extension popup interface
├── popup.js               # Popup functionality and settings management
├── icons/                 # Extension icons
│   └── README.md          # Icon guidelines
└── README.md              # This file
```

## ⚙️ Technical Details

### Manifest V3 Compliance
- Uses modern Chrome extension APIs and service workers
- Proper host permissions for target sites and APIs
- Content scripts with CSS injection

### Multi-Currency Conversion
- **Target Currencies**: User-selectable from 8 supported currencies
- **Display Format**: Customizable based on locale preferences
- **Smart Formatting**: Automatic handling of different decimal places (JPY vs others)

### Advanced Price Detection
1. **Multi-Strategy Detection**: CSS selectors + text scanning
2. **Site-Specific Optimization**: Custom selectors for major Turkish sites
3. **User Customization**: Advanced users can add custom CSS selectors
4. **Dynamic Content Support**: MutationObserver for SPA compatibility

### Exchange Rate Management
- **Multiple Providers**: Primary and fallback API providers
- **Smart Caching**: Local storage with configurable refresh intervals
- **Offline Support**: Manual rate override capabilities
- **Fallback System**: Emergency rates when all APIs fail

### Performance Optimizations
- **Efficient DOM Traversal**: TreeWalker for text node scanning
- **Selective Processing**: Only elements with currency indicators
- **Minimal API Calls**: Smart caching with provider fallback
- **Debounced Updates**: Prevents excessive processing on dynamic pages

## 🛡️ Privacy & Security

- **No Data Collection**: Extension doesn't collect, store, or transmit user data
- **Secure Storage**: Settings stored locally or synced via Chrome's secure sync
- **Minimal Permissions**: Only requests necessary permissions for functionality
- **Open Source**: Full source code available for security review
- **No User Tracking**: No analytics or tracking mechanisms

## 📝 Permissions

- `storage`: For caching exchange rates and settings locally
- `activeTab`: For popup to display current tab information
- `*://*.tr/*`: Access to Turkish websites for price conversion
- `https://api.exchangerate-api.com/*`: Access to primary exchange rate API

## 🐛 Troubleshooting

### Extension Not Working
1. Verify you're on a Turkish website (.tr domain)
2. Check if extension is enabled via popup toggle
3. Refresh the page after installing the extension
4. Check browser console (F12) for error messages

### No Converted Prices Showing
1. Confirm the page contains Turkish Lira prices (₺, TL symbols)
2. Check internet connection for API access
3. Try enabling Debug Mode to see detected prices
4. Verify target currencies are selected in settings

### API Issues
1. Extension automatically tries multiple rate providers
2. Enable Offline Mode if persistent API issues occur
3. Set manual rates for critical currencies
4. Check debug information for detailed status

### Site-Specific Issues
1. Try custom CSS selectors for better price detection
2. Use selector testing tools to validate selectors
3. Enable debug highlighting to see detection results
4. Report specific sites for improved built-in support

## 🔧 Development

### Prerequisites
- Chrome/Chromium browser (version 88+)
- Basic knowledge of JavaScript ES6+
- Understanding of Chrome Extension APIs (Manifest V3)

### Local Development
1. Make changes to the source files
2. Go to `chrome://extensions/`
3. Click the refresh icon for Convertili
4. Test on Turkish e-commerce websites

### Code Architecture

#### **CurrencyConverter Class** (`content.js`)
- Manages multi-currency exchange rate fetching from multiple providers
- Handles intelligent price detection with comprehensive regex patterns
- Processes DOM mutations for dynamic content support
- Creates and injects conversion display elements with proper formatting
- Supports advanced debugging and troubleshooting features

#### **Service Worker** (`background.js`)
- Handles extension lifecycle events
- Manages settings synchronization between local and sync storage
- Provides message passing between components
- Handles cleanup operations for cache management

#### **Popup Interface** (`popup.html/js`)
- Comprehensive settings management with tabbed interface
- Real-time currency selection with validation
- Exchange rate display with manual override capabilities
- Site-specific configuration and custom selector management
- Language, formatting, and display mode selection
- Import/export functionality for settings backup
- Debug tools for troubleshooting and development

## 🤝 Contributing

We welcome contributions! Here's how to help:

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature-name`
3. **Implement your changes** with proper testing
4. **Test thoroughly** on multiple Turkish e-commerce sites
5. **Commit your changes**: `git commit -am 'Add feature'`
6. **Push to the branch**: `git push origin feature-name`
7. **Submit a pull request** with detailed description

### Development Guidelines
- Follow existing code style and patterns
- Test on multiple Turkish e-commerce sites
- Ensure performance optimizations are maintained
- Update documentation for new features
- Add appropriate debug tools for new functionality

### Areas for Contribution
- Additional exchange rate providers
- Support for new e-commerce sites
- Translation improvements
- UI/UX enhancements
- Performance optimizations

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Exchange rates provided by [ExchangeRate-API](https://exchangerate-api.com/) and other providers
- Turkish e-commerce community for feature inspiration and feedback
- Chrome Extensions development community for best practices
- Localization contributors for Turkish and Arabic translations

## 📞 Support

If you encounter any issues or have suggestions:

### Getting Help
- **GitHub Issues**: Open an issue with detailed description
- **Debug Tools**: Use built-in debug mode for troubleshooting
- **Browser Console**: Check F12 console for error messages
- **Documentation**: Review this comprehensive guide

### Reporting Issues
Please include:
- Extension version
- Browser version
- Website where issue occurred
- Steps to reproduce
- Debug information (if applicable)

### Feature Requests
We welcome suggestions for:
- New currency support
- Additional e-commerce sites
- UI/UX improvements
- Performance enhancements

## 🔄 Version History


## 🆕 v2.1.0 (Current)

- **New: Rate Comparison Tool**
  - Instantly convert any TL amount to all selected currencies in the popup
  - Quick amount buttons for common values (100, 500, 1000, etc.)
  - Results adapt to your language and number format settings
- **Performance Improvements**
  - Improved MutationObserver debounce and scan lock for better performance on dynamic sites
  - Reduced CPU usage on heavy e-commerce pages
- **Manifest & UI Updates**
  - Updated manifest version to 2.1.0
  - Minor UI/UX tweaks for clarity and accessibility

---

- **v2.0.0**: Major feature update
  - User-selectable currencies (up to 3 from 8 options)
  - Manual rate override and offline mode
  - Per-site enable/disable with custom CSS selectors
  - Multiple exchange rate provider support with fallback
  - Cross-device settings synchronization
  - Multi-language support (EN/TR/AR) with number formatting
  - Settings export/import functionality
  - Advanced debug tools and parsing information
  - Enhanced UI with tabbed settings interface

- **v1.0.0**: Initial release
  - Basic multi-currency support (EUR, TND, USD)
  - Real-time exchange rates with smart caching
  - Dynamic content support via MutationObserver
  - Site-specific optimizations for major Turkish platforms
  - Non-intrusive design with performance optimizations

---

**Made with ❤️ for the Turkish-Tunisian e-commerce community**
