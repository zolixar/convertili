# Changelog

All notable changes to Convertili are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## Table of Contents

1. [Version History](#version-history)
2. [Build & Testing](#build--testing)
3. [Development Guide](#development-guide)

---

# Version History

## [2.0.0] - 2025-12-30

### Major Code Simplification
- **83% code reduction**: Simplified content.js from 2,787 lines to 464 lines
- **Removed custom selector caching**: Browsers already optimize querySelectorAll
- **Consolidated 6 scanning methods into 1**: Single unified `scan()` method
- **Simplified duplicate prevention**: Single WeakSet + adjacent sibling check
- **Removed batch update system**: Direct insertion is simpler and prevents duplicates
- **Removed adaptive performance profiling**: Consistent settings for all sites
- **Simplified logging**: Single `log()` method instead of 3 wrapper methods

### Fixed
- **Duplicate conversions bug**: Simplified insertion logic eliminates root cause
- **Test file syntax error**: Removed orphaned code block in price_parse_test.js

### Removed (Simplification)
- Custom selector cache with TTL and cleanup intervals
- Batch update queue and requestAnimationFrame batching
- Adaptive site profiling (low/medium/high complexity)
- IntersectionObserver for lazy processing (not needed with efficient selectors)
- Over-engineered logging wrappers with try-catch
- Unused methods: `createConversionDisplay()`, `scanSpecificElements()`, etc.

### Maintained
- All price parsing logic (36 tests passing)
- Site-specific selectors for Trendyol, Akakce, Sahibinden
- Click-to-copy functionality
- Exchange rate caching
- Settings sync via Chrome storage
- Accessibility attributes (ARIA labels)
- Mutation observer for dynamic content

---

## [1.1.1] - 2025-11-17

### Fixed
- **Critical: Eliminated duplicate conversions** - Fixed 5x duplication issue on Trendyol product pages
  - Changed parent grouping from string-based keys to DOM node references
  - Removed redundant `processTrendyolDiscounts()` method calls
  - Added early return in `scanPriceElements()` for Trendyol to prevent generic selectors from running
  - Trendyol now uses site-specific patterns only, preventing multiple matches of same price
- **Basket summary prices** - Added missing selectors for cart totals (`.summary-item .price`, `.order-total .price`)
- **Orders page prices** - Added selectors for past orders (`.order-amount-info-section .payment-info .price`)

### Changed
- **Trendyol selector strategy** - Consolidated into dedicated patterns with early return to prevent overlap
- **Improved selector targeting** - Focus on innermost price elements to avoid container/text duplication

---

## [1.1.0] - 2024-10-31

### Added
- Adaptive cache cleanup (80% CPU reduction)
- IntersectionObserver fallback for older browsers
- Visual copy feedback with tooltip animation
- Site detection helpers (`isTrendyol()`, `isAkakce()`, `isSahibinden()`)
- Integration tests with Puppeteer
- Build/minification script with Terser

### Fixed
- Duplicate basket conversions selector issue
- Regex DOS vulnerability (500 char limit)
- Enhanced duplicate detection with WeakMap caching

### Performance
- 80% reduction in idle CPU usage
- 40% faster duplicate checking
- Reduced querySelector overhead

---

## [1.0.0] - 2024-09-13

### Added
- Initial release
- Auto-detect prices on Trendyol, Akakce, Sahibinden
- Convert TL to EUR, USD, TND
- Click-to-copy functionality
- Keyboard shortcut (Cmd/Ctrl+Shift+C)
- iOS 18+ glassmorphism design
- Full accessibility support

---

# Build & Testing

## 📦 Production Build

Install dependencies (optional):
```bash
npm install  # Installs terser for minification
```

Build minified version (~60% smaller):
```bash
npm run build
```

This creates:
- `content.min.js`, `background.min.js`, `popup.min.js`
- Source maps for debugging (*.min.js.map)
- `manifest.production.json`

## 🧪 Testing

**Unit tests** (no dependencies):
```bash
npm test  # 50+ assertions for price parsing
```

**Integration tests** (requires puppeteer):
```bash
npm install puppeteer --save-dev
npm run test:integration  # Browser-based tests
```

**All tests:**
```bash
npm run test:all
```

## � Using Minified Build

1. Build: `npm run build`
2. Switch manifest: `cp dist/manifest.production.json dist/manifest.json`
3. Reload extension in Chrome
4. Revert: `git checkout dist/manifest.json`

---

# Development Guide

## Commands

| Command | Description |
|---------|-------------|
| `npm test` | Run unit tests |
| `npm run test:integration` | Run browser tests |
| `npm run build` | Build production version |
| `npm run lint` | Check syntax |
| `npm run stats` | Show line counts |

## Best Practices

1. **Unified Logging**: Use `this._log()`, `this._warn()`, `this._error()` - never `console.log`
2. **Static Constants**: Extract magic numbers to class-level constants
3. **Error Recovery**: Wrap critical sections in try/catch
4. **Memory Safety**: Use WeakMap/WeakSet, track timers
5. **Accessibility**: Add ARIA labels, keyboard support
6. **Testing**: Run `npm test` before commits
7. **Documentation**: Update CHANGELOG for changes

## Code Quality

- **Version**: 1.1.1
- **Lines**: 2,745 lines (content.js)
- **Tests**: 50+ unit assertions + 6 integration tests
- **Browser Support**: Chrome 88+, Edge 88+, Firefox ESR

---

**For technical details, see [.github/copilot-instructions.md](.github/copilot-instructions.md)**
