# Convertili

Chrome extension that converts Turkish Lira prices to EUR, USD, and TND on Turkish e-commerce websites.

## Features

✨ **Smart Price Detection**: Automatically detects and converts Turkish Lira prices on Trendyol, Akakce, and Sahibinden
🎯 **Multi-Currency Support**: Convert to EUR, USD, and TND simultaneously
⚡ **High Performance**: Adaptive optimization based on page complexity with lazy loading
🖱️ **Click-to-Copy**: Click any conversion to copy the value to clipboard
⌨️ **Keyboard Shortcuts**: Toggle conversions with Cmd/Ctrl+Shift+C
♿ **Full Accessibility**: ARIA support, keyboard navigation, screen reader compatible
🎨 **iOS-Style Design**: Glassmorphism UI with dark/light theme support
🔒 **Privacy-First**: No data collection, local-only analytics

## Installation

1. Clone this repository
2. Open Chrome → `chrome://extensions/`
3. Enable "Developer mode"
4. Click "Load unpacked" → select the `dist` folder

## Usage

1. Click the extension icon to enable/disable conversion
2. Select currencies (EUR, USD, TND) in the popup
3. Visit Turkish websites (Trendyol, Akakce, Sahibinden)
4. Price conversions appear next to Turkish Lira prices
5. Click any conversion to copy it to your clipboard

## Architecture

### Core Components

- **`content.js`** (2,974 lines): Main conversion engine with SimpleCurrencyConverter class
  - Adaptive performance system (site profiling: low/medium/high)
  - Smart mutation observer with cleanup tracking
  - Turkish number format parsing (1.044,90 TL, 29.999 TL)
  - Memory leak prevention (WeakMap/WeakSet, timer tracking)
  
- **`popup.js`** (298 lines): iOS-style settings UI
  - Glassmorphism design with backdrop-filter blur
  - Real-time status notifications (toast system)
  - Manual exchange rate refresh
  - Usage analytics dashboard
  
- **`background.js`** (78 lines): Manifest V3 service worker
  - Keyboard shortcut handling (Cmd/Ctrl+Shift+C)
  - Badge notifications
  - Settings synchronization
  
- **`manifest.json`**: Chrome extension configuration
  - Manifest V3 compliance
  - Content scripts for target sites
  - Permissions: storage, activeTab, clipboardWrite

### Technical Details

- **Exchange Rates**: Fetched from api.exchangerate-api.com (cached 1 hour)
- **Price Detection**: Site-specific CSS selectors + regex patterns for Turkish formats
- **Performance**: TreeWalker DOM traversal with IntersectionObserver for lazy loading
- **Caching**: Selector cache (60s TTL), exchange rate cache (1h TTL)
- **Network Resilience**: Exponential backoff retry (1s → 2s → 4s) with hardcoded fallbacks

### Performance Optimizations

✅ **Intersection Observer**: Off-screen conversions deferred until visible (battery-friendly)
✅ **Batch DOM Updates**: requestAnimationFrame groups updates for 60fps performance
✅ **Selector Caching**: TTL-based caching eliminates redundant querySelector calls
✅ **Adaptive Scanning**: Site complexity detection adjusts limits (2-4 max scans per page)
✅ **Memory Management**: Comprehensive cleanup with WeakSet duplicate prevention
✅ **Regex Pre-compilation**: Cached patterns as instance variables

### Configuration Constants

17 static constants control all behavior:
- Caching: `CACHE_TTL_MS` (1h), `SELECTOR_CACHE_TTL_MS` (60s)
- Performance: `MUTATION_DELAY_MIN/MAX` (300-800ms), `MAX_PENDING_CONVERSIONS` (10)
- Network: `API_TIMEOUT_MS` (3s), `MAX_RETRY_ATTEMPTS` (3)
- Validation: `MIN_PRICE_TL` (50), `MIN_PRICE_TND` (1)
- DOM: `MAX_NODES_TO_PROCESS` (800), `MAX_SCAN_PER_PAGE` (3)

## File Structure

```
dist/
├── manifest.json      # Extension config (Manifest V3)
├── content.js         # Price detection & conversion (2,974 lines)
├── popup.html         # Extension UI (516 lines)
├── popup.js           # Settings logic (298 lines)
├── background.js      # Service worker (78 lines)
└── styles.css         # Conversion styling (glassmorphism)

test/
└── price_parse_test.js  # Automated test suite (50+ assertions)

.github/
└── copilot-instructions.md  # Developer guide (249 lines)

package.json             # npm scripts (test, lint, stats)
```

Total: 4,053 lines of code

## Development

### Debugging

Enable debug mode by setting `this.debug = true` in content.js constructor. This activates verbose logging:

```javascript
// Debug-gated logging (only when this.debug = true)
this._log('Processing price:', priceText);

// Always-on warnings
this._warn('Exchange rate fetch failed, using fallback');

// Always-on errors
this._error('Invalid price format:', priceText);
```

All logs are prefixed with "Convertili: " for easy filtering in DevTools console.

### Testing

See [TESTING.md](TESTING.md) for comprehensive testing instructions.

Quick test: Load extension → visit Trendyol.com → check console for "Convertili: Conversion initialized"

### Code Quality

- **Grade**: A- (Excellent) - Production-ready
- **Review**: See CODE_REVIEW_SUMMARY.md for latest audit
- **Known Issues**: Documented in copilot-instructions.md

### Contributing

1. Follow the unified logging system (use `_log`, `_warn`, `_error`)
2. Add new magic numbers to static constants section
3. **Run tests before committing**: `npm test` (all tests must pass)
4. Test on all three supported sites (Trendyol, Akakce, Sahibinden)
5. Maintain accessibility (ARIA labels, keyboard navigation)
6. Check performance impact (use IntersectionObserver for lazy features)
7. Run `npm run lint` to verify syntax
8. Update tests if modifying price parsing logic

## Accessibility

- **Screen Readers**: All conversions have ARIA labels ("Converted prices: €X.XX, $Y.YY")
- **Keyboard Navigation**: Tab through conversions, Enter to copy
- **High Contrast**: Focus indicators work in dark/light themes
- **Shortcuts**: Cmd/Ctrl+Shift+C to toggle conversions
- **Semantic HTML**: Proper role attributes (complementary, status)

## Supported Sites

- **Trendyol.com**: Product pages, search results, TY Plus pricing, basket
- **Akakce.com**: Product listings, account pages, search results
- **Sahibinden.com**: Classified listings, search results, favorites
- **Generic**: Any Turkish e-commerce site with TL prices

## Testing

### Quick Start

1. Load extension in Chrome (`chrome://extensions/` → Developer Mode → Load unpacked → `dist/`)
2. Visit any supported site (Trendyol, Akakce, Sahibinden)
3. Check console for `Convertili:` logs (enable debug mode for verbose output)

### Enable Debug Logging

Edit `dist/content.js` line ~107:

```javascript
constructor() {
  this.debug = true; // Set to true for verbose logging
  // ...
}
```

**With debug enabled**, you'll see detailed logs:
```
Convertili: [DEBUG] Initializing SimpleCurrencyConverter
Convertili: [DEBUG] Site complexity: medium
Convertili: [DEBUG] Processing price: 1.044,90 TL
Convertili: [DEBUG] Parsed price: 1044.90
Convertili: [DEBUG] Converted: €51.23, $55.47
```

**Production mode** (debug = false) shows only warnings and errors:
```
Convertili: [WARN] Exchange rate fetch failed, using fallback
Convertili: [ERROR] Invalid price format: ABC TL
```

### Testing Checklist

**Automated Tests:**
```bash
npm test                # Run test suite (50+ assertions)
npm run lint            # Check syntax of all files
npm run stats           # Show codebase statistics
```

**Manual Browser Tests:**

Test on each site:
- **Trendyol**: Search results, product pages, basket (note: first item may need refresh)
- **Akakce**: Product listings, search results, account pages (check for no double conversions)
- **Sahibinden**: Classified listings, search results, favorites

Interactive features:
- Click-to-copy: Click conversion → check clipboard → look for toast notification
- Keyboard shortcut: Press Cmd/Ctrl+Shift+C → conversions toggle
- Settings: Toggle currencies in popup → conversions update immediately
- Refresh rates: Click "Refresh Rates" → check success notification

### Console Filtering

In Chrome DevTools:
- `Convertili:` - Show all extension logs
- `Convertili: [DEBUG]` - Debug messages only
- `Convertili: [WARN]` - Warnings only
- `Convertili: [ERROR]` - Errors only

### Known Issues

1. **Trendyol basket first item**: May not convert on initial load (refresh page or scroll to trigger)
2. **React SPA navigation**: Full reload needed for route changes (mutation observer limitations)
3. **500+ prices**: May hit MAX_NODES_TO_PROCESS limit (800)

### Performance Benchmarks

Expected on typical pages:
- Trendyol search: <500ms initial scan, 30-50 conversions
- Akakce listings: <300ms initial scan, 20-40 conversions
- Sahibinden search: <400ms initial scan, 15-30 conversions

## License

MIT
