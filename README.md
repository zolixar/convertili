# Convertili 🔄

[![Version](https://img.shields.io/badge/version-3.0.0-blue.svg)](https://github.com/zolixar/convertili/releases)
[![Chrome Web Store](https://img.shields.io/badge/Chrome-Web%20Store-orange.svg)](https://chrome.google.com/webstore)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-green.svg)](https://developer.chrome.com/docs/extensions/mv3/intro/)

**Advanced Multi-Currency Turkish Lira Price Converter for Turkish E-commerce Websites**

Convertili is a feature-rich Chrome extension that automatically converts Turkish Lira (TRY) prices to multiple user-selectable currencies with comprehensive customization options, offline capabilities, advanced debugging tools, full accessibility support, and internationalization features.

## 📋 Table of Contents

- [🌟 Features](#-features)
- [🎯 Supported Sites](#-supported-sites)
- [💰 Supported Currencies](#-supported-currencies)
- [🚀 Installation](#-installation)
- [🎯 Usage](#-usage)
- [📁 Project Structure](#-project-structure)
- [⚙️ Technical Details](#️-technical-details)
- [🛡️ Privacy & Security](#️-privacy--security)
- [🐛 Troubleshooting](#-troubleshooting)
- [🔧 Development](#-development)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)
- [🙏 Acknowledgments](#-acknowledgments)
- [📞 Support](#-support)
- [🔄 Version History](#-version-history)

## 🌟 Features

### Core Functionality
- **🔄 User-Selectable Currencies**: Choose up to 3 currencies from 8 available options
- **🌐 Multi-Provider Exchange Rates**: Fetches rates from multiple APIs with automatic fallback
- **📴 Offline Mode**: Manual rate override with offline functionality
- **⚡ Smart Caching**: Intelligent caching with 1-hour refresh intervals
- **🎛️ Advanced Provider Management**: Drag-and-drop provider reordering with keyboard accessibility
- **🔧 Rate Comparison Tool**: Instantly convert any TL amount to all selected currencies

### Site Support & Customization
- **🎯 Enhanced Site Support**: Optimized for Trendyol, Akakce, Sahibinden, and all .tr domains
- **🎛️ Per-Site Controls**: Enable/disable conversion on specific sites
- **🎨 Custom CSS Selectors**: Advanced users can define custom price detection selectors
- **🧪 Selector Testing**: Built-in tools to test and validate custom selectors

### Accessibility & Internationalization
- **♿ Full Accessibility Support**: ARIA attributes, screen reader compatibility, keyboard navigation
- **🌍 Multi-Language Support**: English, Turkish, and Arabic interface with proper RTL support
- **🔢 Number Format Options**: English (1,234.56), Turkish (1.234,56), Arabic (١٬٢٣٤٫٥٦)
- **📱 Display Modes**: Inline, below price, or compact formatting
- **🎭 Cultural Formatting**: Proper currency symbol placement for each locale
- **📢 Live Announcements**: Screen reader announcements for dynamic content changes

### Advanced Features
- **🔄 Settings Sync**: Synchronize preferences across devices using Chrome sync
- **💾 Backup & Import**: Export/import settings as JSON for sharing and backup
- **🔍 Debug Tools**: Price highlighting, parsing information, and troubleshooting
- **⚡ Dynamic Content Support**: MutationObserver for single-page applications
- **🎯 Provider Management UI**: Drag-and-drop reordering with Alt+Arrow keyboard shortcuts
- **🧪 Unit Testing**: Comprehensive test suite with Jest for reliability
- **🌐 Internationalization System**: Complete i18n system with parameter substitution

## 🎯 Supported Sites

### Primary Supported Platforms

| Site | Status | Features |
|------|--------|----------|
| **🛒 Trendyol** | ✅ Fully Optimized | Product cards, current prices, discounted prices, sponsored products |
| **💰 Akakce** | ✅ Fully Optimized | Price comparison tables, vendor listings, product cards |
| **🏪 Sahibinden** | ✅ Fully Optimized | Classified ads, search results, detailed listings |
| **🌐 All .tr domains** | ✅ Generic Support | Universal Turkish site compatibility with custom selectors |

### Site-Specific Features
- **Trendyol**: Detects prices in product cards, favorites, search results
- **Akakce**: Handles price comparison tables and vendor price displays
- **Sahibinden**: Works with classified ad prices and table listings
- **Generic**: Fallback text-based scanning for any Turkish site

## 💰 Supported Currencies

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
[![Chrome Web Store](https://img.shields.io/badge/Get%20it%20on-Chrome%20Web%20Store-blue.svg)](https://chrome.google.com/webstore)
*Ready for Chrome Web Store submission - all features implemented and tested.*

### Development Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/zolixar/convertili.git
   cd convertili
   ```

2. **Open Chrome extensions page:**
   - Navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top-right corner)

3. **Load the extension:**
   - Click "Load unpacked"
   - Select the `convertili/dist` folder (not the root folder)
   - The extension will be installed and ready to use

4. **Verify installation:**
   - Look for the Convertili icon in your Chrome toolbar
   - Click it to open the settings popup

## 🎯 Usage

### Basic Usage

1. **Install the Extension** following the installation steps above
2. **Visit Turkish E-commerce Sites** like trendyol.com.tr, akakce.com, or sahibinden.com
3. **Automatic Conversion** - prices will be automatically detected and converted
4. **View Conversions** - converted prices appear next to original prices
5. **Customize Settings** - click the extension icon to access advanced options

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

### Runtime Files (dist/)
The `dist/` folder contains all files needed to run the Chrome extension:

```
dist/
├── 📄 manifest.json          # Extension configuration (Manifest V3)
├── 📄 content.js             # Main conversion logic and DOM manipulation
├── 📄 background.js          # Service worker for lifecycle management
├── 📄 styles.css             # Styling for converted price display
├── 📄 popup.html             # Extension popup interface
├── 📄 popup.js               # Popup functionality and settings management
├── 📁 src/                   # Shared modules
│   └── 📄 i18n.js            # Internationalization system
└── 📁 icons/                 # Extension icons
    └── 📄 README.md          # Icon guidelines
```

### Development Files
```
convertili/
├── 📁 dist/                  # Chrome extension runtime files (load this folder)
├── 📁 tests_backup/          # Unit test suite (Jest)
│   ├── 📄 i18n.test.js       # Internationalization tests
│   ├── 📄 parse.test.js      # Price parsing tests
│   └── 📄 providers.test.js  # Provider management tests
├── 📄 package.json           # Node.js dependencies for development
├── 📄 LICENSE                # MIT License
└── 📄 README.md              # This file
```

### Installation Note
When installing the extension in Chrome, load the `dist/` folder (not the root folder) to ensure proper loading without reserved filename conflicts.

## ⚙️ Technical Details

### Manifest V3 Compliance
- Uses modern Chrome extension APIs and service workers
- Proper host permissions for target sites and APIs
- Content scripts with CSS injection for optimal performance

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

### Provider Configuration
You can now manage exchange-rate providers directly from the popup UI with full accessibility support:

- **Visual Management**: Drag-and-drop providers to reorder priority
- **Keyboard Accessibility**: Use Alt+Arrow keys to reorder providers when focused
- **Screen Reader Support**: Full ARIA labeling and live announcements
- **API Key Management**: Secure handling of API keys with placeholder replacement
- **Real-time Validation**: Immediate feedback on provider configuration

The system accepts provider objects and replaces placeholders in URLs:
- Use `{API_KEY}` or `YOUR_API_KEY` in the URL and enter the key in the API Key field
- The popup will securely inject keys when saving configuration
- Content script tries providers in configured order with smart fallback
- Automatic skipping of placeholder-only providers

Example provider entries:

1. ExchangeRate-API (no key required)
   - URL: https://api.exchangerate-api.com/v4/latest/TRY

2. CurrencyLayer (key required)
   - URL: https://api.currencylayer.com/live?access_key={API_KEY}&source=TRY
   - API Key: paste your key into the API Key field in the popup

#### API Providers & Keys
Some fallback providers used by the extension may require an API key. The repository ships a placeholder key for one of the fallback providers in `content.js` (look for `YOUR_API_KEY`).

If you plan to use that provider (CurrencyLayer) in production, replace the placeholder key with your own API key or remove the provider entry and add another public provider that does not require a key. To change providers or keys:

1. Open `content.js` and find the `apiProviders` array near the top of the file.
2. For providers that require keys, update the URL to include your access key (or use environment-based templating during build).
3. If you remove a provider, make sure the host permission (if any) is updated in `manifest.json`.

Note: Some exchange-rate APIs enforce CORS restrictions. If you hit CORS errors while fetching rates, prefer providers that allow browser-based access or proxy the requests through a simple backend.

### Performance Optimizations
- **Efficient DOM Traversal**: TreeWalker for text node scanning
- **Selective Processing**: Only elements with currency indicators
- **Minimal API Calls**: Smart caching with provider fallback
- **Debounced Updates**: Prevents excessive processing on dynamic pages

## 🛡️ Privacy & Security

- **🔒 No Data Collection**: Extension doesn't collect, store, or transmit user data
- **💾 Secure Storage**: Settings stored locally or synced via Chrome's secure sync
- **⚖️ Minimal Permissions**: Only requests necessary permissions for functionality
- **📖 Open Source**: Full source code available for security review
- **🚫 No User Tracking**: No analytics or tracking mechanisms

## 📝 Permissions

| Permission | Purpose | Required |
|------------|---------|----------|
| `storage` | For caching exchange rates and settings locally | ✅ Required |
| `activeTab` | For popup to display current tab information | ✅ Required |
| `*://*.tr/*` | Access to Turkish websites for price conversion | ✅ Required |
| `https://api.exchangerate-api.com/*` | Access to primary exchange rate API | ✅ Required |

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

### Performance Issues
1. Extension is optimized but may impact very heavy pages
2. Disable and re-enable if needed via popup toggle
3. Clear browser cache if experiencing slowdowns
4. Check debug tools for performance metrics

## 🔧 Development

### Prerequisites
- Chrome/Chromium browser (version 88+)
- Basic knowledge of JavaScript ES6+
- Understanding of Chrome Extension APIs (Manifest V3)

### Local Development Setup

### Local Development Setup

1. **Clone and setup:**
   ```bash
   git clone https://github.com/zolixar/convertili.git
   cd convertili
   npm install  # For development dependencies (Jest, etc.)
   ```

2. **Load extension in Chrome:**
   - Go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `dist/` folder

3. **Run tests (optional):**
   ```bash
   npm test
   ```

4. **Make changes:**
   - Edit files in the `dist/` folder for runtime changes
   - Modify tests in `tests_backup/` as needed
   - Reload extension in Chrome to test changes

### Testing Checklist

- Load the extension unpacked via `chrome://extensions/` using the `dist/` folder
- Verify the popup opens and your selected currencies are shown
- Test accessibility features:
  - Use Tab/Shift+Tab to navigate through popup interface
  - Try Alt+Arrow keys to reorder providers in provider management
  - Verify screen reader announcements work (test with browser dev tools)
- On a target site (example: `trendyol.com.tr`) confirm:
   - Prices containing `₺` or `TL` are detected and conversion elements are injected
   - The Rate Comparison tool in the popup converts arbitrary TL amounts as expected
- Toggle Offline Mode in the popup and verify manual rates are used instead of network rates
- Use the selector testing tool to validate any custom CSS selectors you add
- Test internationalization by switching languages and number formats
- Open DevTools console on a page with conversions to look for errors

### Accessibility Testing
- Use a screen reader (NVDA, JAWS, or VoiceOver) to test navigation
- Verify all interactive elements are keyboard accessible
- Check that drag-and-drop operations have keyboard alternatives
- Ensure color contrast meets WCAG guidelines
- Test with high contrast mode enabled


### Code Architecture

#### **CurrencyConverter Class** (`content.js`)
- Manages multi-currency exchange rate fetching from multiple providers
- Handles intelligent price detection with comprehensive regex patterns
- Processes DOM mutations for dynamic content support
- Creates and injects conversion display elements with proper formatting
- Supports advanced debugging and troubleshooting features

#### **Popup Interface** (`popup.html/js`)
- Comprehensive settings management with tabbed interface
- Real-time currency selection with validation
- Exchange rate display with manual override capabilities
- Site-specific configuration and custom selector management
- Language, formatting, and display mode selection
- Import/export functionality for settings backup
- Debug tools for troubleshooting and development
- Full accessibility support with ARIA attributes and keyboard navigation

#### **Service Worker** (`background.js`)
- Handles extension lifecycle events
- Manages settings synchronization between local and sync storage
- Provides message passing between components
- Handles cleanup operations for cache management

### Unit Testing

The extension includes a comprehensive test suite using Jest:

#### **Test Coverage**
- **Internationalization Tests** (`tests_backup/i18n.test.js`): tstr() function, parameter substitution, language switching
- **Price Parsing Tests** (`tests_backup/parse.test.js`): Turkish price format detection, currency symbol recognition  
- **Provider Management Tests** (`tests_backup/providers.test.js`): API provider validation, drag-and-drop logic

#### **Running Tests**
```bash
npm install  # Install Jest and dependencies
npm test     # Run all tests
```

Tests are preserved in `tests_backup/` to avoid Chrome extension loading conflicts while maintaining development capabilities.

## 🤝 Contributing

We welcome contributions! Here's how to help:

### Getting Started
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
- Accessibility improvements and testing
- Translation improvements for Turkish and Arabic
- UI/UX enhancements
- Performance optimizations
- Documentation improvements
- Unit test coverage expansion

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

### 🆕 v3.0.0 (Current) - Major Accessibility & Internationalization Update
- **🔥 NEW: Complete Accessibility Support**
  - Full ARIA compliance with screen reader support
  - Keyboard navigation for all interactive elements
  - Alt+Arrow key shortcuts for provider reordering
  - Live announcements for dynamic content changes
- **🌍 NEW: Advanced Internationalization**  
  - Complete i18n system with parameter substitution
  - Proper RTL support for Arabic interface
  - Cultural number formatting with locale-specific separators
  - Enhanced translation coverage across all UI elements
- **🎯 NEW: Enhanced Provider Management**
  - Drag-and-drop interface with visual affordances
  - Keyboard-accessible reordering with Alt+Arrow keys
  - Real-time validation and error handling
  - Secure API key management with placeholder injection
- **🧪 NEW: Unit Testing Framework**
  - Comprehensive Jest test suite for core functionality
  - Tests for i18n, price parsing, and provider management
  - Development-friendly test structure in tests_backup/
- **📁 NEW: Optimized Project Structure**
  - Clean dist/ folder for Chrome extension runtime
  - Separation of development and deployment files
  - Resolved Chrome extension loading conflicts
  - Improved development workflow

### v2.1.0 - Rate Comparison & Performance Update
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

### v2.0.0 - Major Feature Update
- User-selectable currencies (up to 3 from 8 options)
- Manual rate override and offline mode
- Per-site enable/disable with custom CSS selectors
- Multiple exchange rate provider support with fallback
- Cross-device settings synchronization
- Multi-language support (EN/TR/AR) with number formatting
- Settings export/import functionality
- Advanced debug tools and parsing information
- Enhanced UI with tabbed settings interface

### v1.0.0 - Initial Release
- Basic multi-currency support (EUR, TND, USD)
- Real-time exchange rates with smart caching
- Dynamic content support via MutationObserver
- Site-specific optimizations for major Turkish platforms
- Non-intrusive design with performance optimizations

---

**Made with ❤️ for the Turkish-Tunisian e-commerce community**

[![GitHub stars](https://img.shields.io/github/stars/zolixar/convertili.svg?style=social&label=Star)](https://github.com/zolixar/convertili)
[![GitHub forks](https://img.shields.io/github/forks/zolixar/convertili.svg?style=social&label=Fork)](https://github.com/zolixar/convertili/fork)
