# Convertili - Advanced Chrome Extension Development Guide

## Project Overview

Convertili is a **Chrome Manifest V3 extension** that converts Turkish Lira (TL) prices to EUR/USD/TND on Turkish e-commerce sites (Trendyol, Akakce, Sahibinden). Built for performance with sophisticated price detection, adaptive optimization, accessibility features, and minimal DOM impact.

## Architecture & Core Components

- **`dist/manifest.json`**: Manifest V3 config with content scripts, permissions, accessibility descriptions, and keyboard shortcuts
- **`dist/content.js`**: Advanced price conversion engine with adaptive performance, memory leak prevention, and accessibility support
- **`dist/popup.html/js`**: iOS-style settings UI with glassmorphism design, status notifications, and full accessibility
- **`dist/background.js`**: Service worker with keyboard shortcuts, badge notifications, and storage management
- **`dist/styles.css`**: CSS styling for conversion overlays with glassmorphism effects and accessibility enhancements

## Key Development Patterns

### Unified Logging System
- **Debug-gated logging**: `this._log(message, ...args)` - Only logs when `this.debug = true`
- **Always-on warnings**: `this._warn(message, ...args)` - Logs with [WARN] prefix
- **Always-on errors**: `this._error(message, ...args)` - Logs with [ERROR] prefix
- **Prefix consistency**: All logs prefixed with "Convertili: " for easy filtering
- **Usage pattern**: Never use `console.log` directly - always use wrappers for consistent control

### Static Configuration Constants
17 centralized constants define all magic numbers and thresholds:
- **Caching**: `CACHE_TTL_MS` (3600000), `SELECTOR_CACHE_TTL_MS` (60000)
- **Performance**: `MUTATION_DELAY_MIN/MAX` (300/800ms), `MAX_PENDING_CONVERSIONS` (10)
- **Network**: `API_TIMEOUT_MS` (3000), `MAX_RETRY_ATTEMPTS` (3), `RETRY_BACKOFF_MS` (1000)
- **Price validation**: `MIN_PRICE_TL` (50), `MIN_PRICE_TND` (1), `MAX_SCAN_PER_PAGE` (3)
- **DOM limits**: `MAX_NODES_TO_PROCESS` (800), `SCROLL_THROTTLE_MS` (200)
- **Cleanup**: `CLEANUP_DEBOUNCE_MS` (5000), `CONVERSION_CLICK_COOLDOWN_MS` (300)
- **Notifications**: `TOAST_DURATION_MS` (2000), `VISIBLE_THRESHOLD` (0.1)

### Adaptive Performance System
- **Site profiling**: Automatic detection of page complexity (low/medium/high)
- **Dynamic settings**: Adaptive delays, scan limits, and node processing based on site characteristics
- **Smart initialization**: Conservative timing with multiple readyState checks
- **Memory management**: Comprehensive cleanup system with timer tracking and observer disconnection

### Price Detection Strategy
- **Site-specific selectors**: Targeted CSS selectors for each e-commerce platform:
  - Akakce: `.pt_v8`, `.pb_v8`, `.up_v8` classes
  - Trendyol: `.ty-plus-price-*`, `.discounted`, `.lowest-price` structures
  - Sahibinden: `.classified-price-wrapper`, `.searchResultsPriceValue`, `.favorite-feature-price-position`
- **Turkish number parsing**: Advanced parsing for formats like `1.044,90 TL`, `29.999 TL`, `123,45 TL`
- **Performance limits**: Adaptive max scans per page, WeakSet for processed elements, optimized TreeWalker

### Advanced Features
- **Click-to-copy**: Interactive conversions with clipboard API and visual feedback
- **Status notifications**: iOS-style toast notifications for user actions
- **Accessibility**: Full ARIA support, keyboard navigation, screen reader compatibility
- **Analytics tracking**: Usage statistics with privacy-first local storage

### DOM Manipulation Approach
```javascript
// Pattern: Accessibility-aware insertion with comprehensive duplicate prevention
const conversionSpan = document.createElement('div');
conversionSpan.className = 'convertili-conversion';
conversionSpan.setAttribute('role', 'complementary');
conversionSpan.setAttribute('aria-label', `Converted prices: ${conversions}`);
// Enhanced insertion with surrounding area checks
```

### Storage & Caching
- **Settings**: `chrome.storage.sync` for user preferences (enabled state, currencies)
- **Rates**: `chrome.storage.local` with 1-hour cache, automatic refresh with fallback
- **Analytics**: Privacy-first usage tracking (conversions, copies, sites visited)
- **Memory cleanup**: Automatic timer tracking and observer disconnection
- **Selector cache**: TTL-based caching (60s) for frequently used DOM selectors

### Content Script Performance
- **Adaptive initialization**: Dynamic delays based on site complexity detection
- **Smart mutation observer**: Limited to relevant DOM changes with cleanup tracking
- **Regex pre-compilation**: Cached compiled patterns as instance variables
- **Advanced skip patterns**: Comprehensive filtering for ratings, reviews, non-price numbers
- **Memory leak prevention**: Full cleanup system with timer management, WeakMap/WeakSet usage
- **Intersection Observer**: Lazy loading for off-screen conversions (battery-friendly)
- **Batch DOM updates**: requestAnimationFrame for smooth, grouped updates
- **Exponential backoff**: Network retry with increasing delays (1s → 2s → 4s)

## Site-Specific Implementations

### Trendyol Discount Structure
```javascript
// Handle nested price containers and TY Plus pricing with React compatibility
const tyPlusContainers = document.querySelectorAll('.ty-plus-price, .price-wrapper');
// High complexity mode: 800ms delays, 4 max scans, 800 node limit
```

### Sahibinden Price Handling
```javascript
// Comprehensive structures for listing, search results, and favorites
const classifiedPrices = document.querySelectorAll('.classified-price-wrapper');
const searchResultPrices = document.querySelectorAll('.classified-price-container span');
const favoritesPrices = document.querySelectorAll('.favorite-feature-price-position');
```

### Akakce Optimization
```javascript
// Fast mode for simple pages: 300ms delays, 2 max scans, 300 node limit
// Medium mode for account/search pages: 500ms delays, 3 max scans
```

## Development Workflows

### Extension Loading
1. Build extension files in `dist/` directory
2. Load unpacked extension in Chrome from `dist/` folder
3. Test on target sites with DevTools console monitoring

### CSS Styling Approach
- **iOS 18+ glassmorphism**: Advanced `backdrop-filter: blur(40px)` with iOS system colors
- **Accessibility**: High contrast focus indicators, screen reader support
- **Responsive design**: Adaptive to dark/light themes with proper ARIA labels
- **Interactive animations**: Click-to-copy feedback, hover states, entrance animations

### Exchange Rate Integration
- **API**: exchangerate-api.com with AbortController timeout (3s)
- **Fallback**: Hardcoded rates if API fails
- **Manual refresh**: User-triggered rate updates with visual feedback
- **Status notifications**: Real-time feedback for all user actions

## Testing & Debugging

- **Console monitoring**: Look for "Convertili: " prefixed logs
- **Storage inspection**: Check `chrome.storage.sync/local` in DevTools
- **Element inspection**: Verify `.convertili-conversion` elements are properly inserted
- **Performance**: Monitor scan counts and mutation observer activity
- **Automated tests**: Run `npm test` to validate parsing logic (50+ assertions)
- **Syntax validation**: Run `npm run lint` to check all files
- **Code statistics**: Run `npm run stats` to get line counts

### Test Suite

The `test/price_parse_test.js` file contains comprehensive unit tests:
- **Price Parsing Tests**: 12 tests for various Turkish number formats
- **Skip Logic Tests**: 11 tests for filtering non-price content
- **Format Validation Tests**: 7 tests for price format detection
- **Edge Case Tests**: 7 tests for boundary conditions

All tests use Node.js built-in `assert` module with colored terminal output.

## Extension Patterns

### Manifest V3 Service Worker
```javascript
// Background script handles keyboard shortcuts and settings sync
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'toggle-conversion') { /* toggle logic */ }
});
```

### Content Script Communication
```javascript
// Listen for settings changes from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'toggleChanged') { /* reload conversion */ }
});
```

## Critical Implementation Details

- **Duplicate prevention**: Use WeakSet for processed elements and surrounding area checks
- **Price validation**: Minimum thresholds (50+ TL, 1+ TND) to avoid false positives
- **Error handling**: Silent failures to prevent console spam and performance impact
- **Click-to-copy**: Conversion elements are interactive with clipboard API integration
- **Animation system**: CSS transitions with entrance animations and copy feedback
- **Memory management**: Comprehensive cleanup with timer tracking and observer disconnection
- **Accessibility**: Full ARIA support, keyboard navigation, screen reader compatibility
- **Adaptive performance**: Site-aware optimization with complexity detection
- **Debug logging**: All logging gated by `this.debug` flag for production performance

## Recent Improvements (Code Review 2024)

### Fixed Issues
1. **Removed unused i18n.js**: Deleted 100 lines of dead internationalization code (never imported)
2. **Fixed duplicate event listeners**: Removed redundant global beforeunload listener (already in setupCleanup)
3. **Fixed async message handlers**: Added `return true` in chrome.runtime.onMessage listeners to keep response channel open
4. **Improved background.js**: Added explicit return values for async/sync message handling

### Known Issues (Documented)
1. **Duplicate hasExistingConversion method**: Line 384 (simple) vs 1095 (comprehensive) - comprehensive version is used, low priority refactor
2. **Trendyol basket first item**: First product in basket may not convert on initial load - requires user console logs for diagnosis
3. **Site detection helpers**: _isTrendyol, _isAkakce, _isSahibinden methods could be extracted for reusability

### Code Quality Metrics
- **Total LOC**: 4,053 lines across all dist/ files
- **Main content.js**: 2,974 lines (SimpleCurrencyConverter class)
- **Grade**: A- (Excellent) - Production-ready with minor refactoring opportunities
- **Test Coverage**: Manual testing on all three target sites

### Code Quality Assessment

**Performance** ✅:
- Proper use of WeakMap/WeakSet for memory efficiency
- Selector caching with TTL (_cachedQuery method)
- Batch DOM updates via requestAnimationFrame
- IntersectionObserver for lazy loading
- Debounced cleanup operations
- Comprehensive memory leak prevention

**Error Handling** ✅:
- Unified logging system (_log, _warn, _error)
- Try/catch blocks in all critical sections
- Graceful degradation when Chrome APIs unavailable
- Network retry logic with exponential backoff
- Fallback exchange rates

**Maintainability** ✅:
- All magic numbers extracted to static constants
- Consistent code style throughout
- Comprehensive comments explaining complex logic
- Clear separation of concerns (scan/process/insert)

**Security** ✅:
- No use of eval() or innerHTML with user content
- Proper CSP compliance (Manifest V3)
- Sanitized text content insertion
- No sensitive data in storage

**Accessibility** ✅:
- ARIA labels on conversion elements
- Keyboard shortcuts implemented
- Screen reader support
- High contrast mode compatible

## Performance Optimization Opportunities

### Already Implemented ✅
1. **Intersection Observer**: Off-screen conversions deferred until visible (battery-friendly)
2. **Batch DOM Updates**: requestAnimationFrame groups conversions for smooth 60fps performance
3. **Selector Caching**: TTL-based caching (60s) eliminates redundant querySelector calls
4. **Price Caching**: WeakSet prevents re-processing same elements
5. **Lazy Loading**: Conversions only processed when scrolled into view
6. **Adaptive Scanning**: Site complexity detection adjusts scan limits (2-4 max per page)
7. **Exponential Backoff**: Network retry with 1s → 2s → 4s delays

### Future Optimization Opportunities
1. **Worker Threads**: Move heavy Turkish number parsing to background worker
2. **Incremental DOM**: Process elements in smaller chunks across multiple frames
3. **Smart Invalidation**: Only re-scan DOM regions that actually changed (not entire page)
4. **Price Format Presets**: Cache site-specific number formats to skip regex tests

## Recommendations for Future Development

### High Priority
1. ✅ **DONE:** Remove unused i18n.js file
2. ✅ **DONE:** Fix duplicate event listeners
3. ✅ **DONE:** Fix async message handler
4. 🔄 **TODO:** Remove duplicate `hasExistingConversion` at line 384

### Medium Priority
5. 🔄 **TODO:** Extract site detection helpers (already in TODO list)
6. 🔄 **TODO:** Fix Trendyol basket first item conversion (requires user logs)
7. **Consider:** Add analytics dashboard in popup or remove tracking code
8. **Consider:** Add automated tests for price parsing logic

### Low Priority
9. **Consider:** Move inline styles from popup.html to styles.css
10. **Consider:** Add JSDoc comments for public methods
11. **Consider:** Create TypeScript definitions for better IDE support

When modifying this extension, prioritize performance over features and maintain compatibility across the three supported e-commerce platforms.