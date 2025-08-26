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

## 🔄 Version History

- **v1.0.0**: Initial release with multi-currency support
  - Support for EUR, TND, USD conversions
  - Real-time exchange rates with smart caching
  - Dynamic content support via MutationObserver
  - Non-intrusive design with performance optimizations
  - Toggle control via popup interface

## 🚧 Future features

These are prioritized, practical improvements that will make Convertili more flexible, robust and user-friendly. Each item includes a short implementation hint and the files likely to change.

1. User-selectable currencies (up to 3)
  - Priority: High — UX improvement many users expect.
  - What: Allow users to pick which target currencies appear (save selection in storage).
  - Files: `popup.html`, `popup.js`, `content.js`, `background.js` (optional for centralized settings).
  - Effort: Medium — add UI controls, storage read/write, use selections when formatting conversions.

2. Manual rate override & offline mode
  - Priority: High — works around API outages and gives power users control.
  - What: Let users edit a rate manually and enable an "offline/local rates" toggle that prevents network calls.
  - Files: `popup.html`, `popup.js`, `content.js`, `background.js`.
  - Effort: Medium — storage UI + guard in rate-fetching logic.

3. Per-site enable/disable and custom selectors
  - Priority: High — reduce false positives and let power users tune behaviour per domain.
  - What: Provide site-specific toggles and an advanced panel to add custom CSS selectors for price detection.
  - Files: `popup.html`, `popup.js`, `content.js`.
  - Effort: Medium → High depending on UI polish.

4. Multiple exchange-rate providers & aggregator fallback
  - Priority: Medium — increase reliability and accuracy.
  - What: Query two or more APIs, prefer fastest/most-recent, fallback to cached or alternative provider if primary fails.
  - Files: `background.js`, `content.js`.
  - Effort: Medium.

5. Sync settings across devices (chrome.storage.sync)
  - Priority: Medium — convenient for users who use multiple browsers/devices.
  - What: Move user settings (selected currencies, per-site toggles, manual rates) to `chrome.storage.sync` where applicable.
  - Files: `popup.js`, `background.js`, `content.js`.
  - Effort: Low → Medium.

6. Localisation (TR / EN / AR) + number/currency formatting presets
  - Priority: Medium — improves accessibility for non-Turkish speakers and Tunisian users.
  - What: Add text translations for the popup and let users choose number formatting presets (decimals, separators, symbol placement).
  - Files: `popup.html`, `popup.js`, `styles.css`, `content.js`.
  - Effort: Medium.

7. Export / Import settings and presets
  - Priority: Low — useful for backup and sharing presets.
  - What: Add JSON export/import for the extension settings and custom selector lists.
  - Files: `popup.js`, `background.js`.
  - Effort: Low.

8. Visual options & accessibility improvements
  - Priority: Low → Medium
  - What: Theme options (compact/inline/stacked), contrast adjustments, larger fonts for better readability and WCAG considerations.
  - Files: `styles.css`, `popup.html`, `popup.js`.
  - Effort: Low.

9. Debug mode & selector tuning helper
  - Priority: Low
  - What: Provide a developer/debug panel that highlights detected price elements, shows parsed numeric values and applied selectors — useful for fine-tuning site support.
  - Files: `content.js`, `popup.js`.
  - Effort: Medium.

10. Automated tests, linting and CI
   - Priority: Medium (engineering quality)
   - What: Add unit tests for parsing logic, end-to-end tests for conversion rendering, ESLint/Prettier and a GitHub Actions workflow to run tests and lint on PRs.
   - Files: new `package.json`, test files (e.g., `test/parse.test.js`), GitHub Actions workflow.
   - Effort: Medium → High depending on test coverage.

11. Packaging & release automation
   - Priority: Low
   - What: Add a small build script to produce a versioned zip for Chrome Web Store upload and optionally automate releases/tags via CI.
   - Files: `package.json`, GitHub Actions workflows.
   - Effort: Low → Medium.

Notes & edge cases
- When adding per-site selectors or custom rules, keep a simple UI and provide sensible defaults (auto-detected per-host config).  
- Persist settings defensively and validate manual rate inputs to avoid bad conversions.  
- Keep performance in mind: prefer targeted selectors over full-text scans and debounce mutation handling.

---

**Made with ❤️ for the Turkish e-commerce community**

**Made with ❤️ for the Turkish-Tunisian e-commerce community**
