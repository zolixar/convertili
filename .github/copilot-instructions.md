# Convertili - Chrome Extension Development Guide

## Project Overview

Convertili is a **Chrome Manifest V3 extension** that converts Turkish Lira (TL) prices to EUR/USD/TND on Turkish e-commerce sites (Trendyol, Akakce, Sahibinden). Built for performance with sophisticated price detection and minimal DOM impact.

## Architecture & Core Components

- **`dist/manifest.json`**: Manifest V3 config with content scripts, permissions, and site-specific host permissions
- **`dist/content.js`**: Main price conversion engine with DOM traversal, regex price parsing, and performance optimizations
- **`dist/popup.html/js`**: Extension settings UI with glassmorphism design and real-time rate display
- **`dist/background.js`**: Service worker for keyboard shortcuts and storage management
- **`dist/styles.css`**: CSS-in-JS styling for conversion overlays with glassmorphism effects

## Key Development Patterns

### Price Detection Strategy
- **Site-specific selectors**: Use targeted CSS selectors for each e-commerce platform:
  - Akakce: `.pt_v8`, `.pb_v8`, `.up_v8` classes
  - Trendyol: `.ty-plus-price-*`, `.discounted`, `.lowest-price` structures
  - Sahibinden: `.classified-price-wrapper`, `.searchResultsPriceValue` elements
- **Turkish number parsing**: Handle formats like `1.044,90 TL`, `29.999 TL`, `123,45 TL`
- **Performance limits**: Max 3 scans per page, WeakSet for processed elements, TreeWalker for text nodes

### DOM Manipulation Approach
```javascript
// Pattern: Non-blocking insertion with duplicate prevention
const conversionSpan = document.createElement('div');
conversionSpan.className = 'convertili-conversion';
// Insert after price element, check for existing conversions
```

### Storage & Caching
- **Settings**: `chrome.storage.sync` for user preferences (enabled state, currencies)
- **Rates**: `chrome.storage.local` with 1-hour cache, fallback to defaults
- **Analytics**: Simple usage tracking (conversions, copies, sites visited)

### Content Script Performance
- **Conservative initialization**: Multiple delays and readyState checks
- **Mutation observer**: Limited to relevant DOM changes (ASTRO-ISLAND, price containers)
- **Regex pre-compilation**: Store compiled patterns as instance variables
- **Skip patterns**: Avoid processing ratings, reviews, non-price numbers

## Site-Specific Implementations

### Trendyol Discount Structure
```javascript
// Handle nested price containers and TY Plus pricing
const tyPlusContainers = document.querySelectorAll('.ty-plus-price, .price-wrapper');
```

### Sahibinden Price Handling
```javascript
// Different structures for listing vs. search results
const classifiedPrices = document.querySelectorAll('.classified-price-wrapper');
const searchResultPrices = document.querySelectorAll('.classified-price-container span');
```

## Development Workflows

### Extension Loading
1. Build extension files in `dist/` directory
2. Load unpacked extension in Chrome from `dist/` folder
3. Test on target sites with DevTools console monitoring

### CSS Styling Approach
- **Glassmorphism design**: `backdrop-filter: blur()` with rgba backgrounds
- **High specificity**: Use `!important` to override site styles
- **Dark/light adaptation**: Contrast-aware colors for different site themes
- **Responsive positioning**: Absolute positioning with overflow handling

### Exchange Rate Integration
- **API**: exchangerate-api.com with AbortController timeout (3s)
- **Fallback**: Hardcoded rates if API fails
- **Freshness indicators**: Emoji indicators for rate age (🟢🟡🟠🔴)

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

When modifying this extension, prioritize performance over features and maintain compatibility across the three supported e-commerce platforms.