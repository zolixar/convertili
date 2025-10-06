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

### Content Script Performance
- **Adaptive initialization**: Dynamic delays based on site complexity detection
- **Smart mutation observer**: Limited to relevant DOM changes with cleanup tracking
- **Regex pre-compilation**: Cached compiled patterns as instance variables
- **Advanced skip patterns**: Comprehensive filtering for ratings, reviews, non-price numbers
- **Memory leak prevention**: Full cleanup system with timer management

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

## Performance Optimization Opportunities

### Current Performance Bottlenecks
1. **DOM Scanning**: Currently scans entire page multiple times
2. **Regex Processing**: Multiple regex tests per element
3. **Element Processing**: Sequential processing without batching
4. **Mutation Observer**: Reacts to all DOM changes, not price-specific

### Optimization Strategies
1. **Intersection Observer**: Only process visible elements
2. **Batch Processing**: Group conversions in single DOM update
3. **Price Caching**: Cache parsed prices to avoid re-processing
4. **Lazy Loading**: Defer conversions until user scrolls
5. **Worker Threads**: Move heavy parsing to background
6. **Request Animation Frame**: Batch DOM updates for smooth performance

When modifying this extension, prioritize performance over features and maintain compatibility across the three supported e-commerce platforms.