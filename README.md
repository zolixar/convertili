# Convertili 💱

**Chrome Extension for Turkish Lira Price Conversions**

Automatically converts Turkish Lira prices to EUR, USD, and TND on Turkish e-commerce websites.

[![Version](https://img.shields.io/badge/version-1.0.1-blue.svg)](https://github.com/zolixar/convertili)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

---

## ✨ Features

- 🎯 **Auto-detect prices** on Trendyol, Akakce, and Sahibinden
- 💱 **Convert to EUR, USD, TND** simultaneously
- ️ **Click to copy** converted values
- ⌨️ **Keyboard shortcut**: `Cmd/Ctrl+Shift+C` to toggle
- � **Modern UI** with glassmorphism design
- ⚡ **Fast & lightweight** with worker thread optimization
- � **Privacy-first**: No data collection

---

## 🚀 Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/zolixar/convertili.git
   cd convertili
   ```

2. Load in Chrome:
   - Open `chrome://extensions/`
   - Enable **Developer mode**
   - Click **Load unpacked**
   - Select the `dist/` folder

3. Start using on Turkish e-commerce sites!

---

## 📖 Usage

1. Click extension icon to open settings
2. Select currencies (EUR, USD, TND)
3. Visit Trendyol, Akakce, or Sahibinden
4. Conversions appear automatically next to prices
5. Click any conversion to copy to clipboard

**Keyboard shortcut**: `Cmd/Ctrl+Shift+C` to toggle on/off

---

## 🏗️ Project Structure

```
dist/
├── manifest.json          # Chrome extension config
├── content.js             # Price detection engine (2,714 lines)
├── price-parser-worker.js # Web Worker for parsing (180 lines)
├── popup.html             # Settings UI (594 lines)
├── popup.js               # Settings logic (297 lines)
├── popup-glare.js         # UI effects (21 lines)
├── background.js          # Service worker (78 lines)
├── styles.css             # Styling (139 lines)
└── icons/                 # Extension icons
```

**Total: 4,083 lines of production code**

---

## 🎯 Supported Websites

- ✅ **Trendyol.com**: Product pages, search results, basket, favorites
- ✅ **Akakce.com**: Product listings, merchant prices, search
- ✅ **Sahibinden.com**: Classified listings, search results, favorites

---

## 🛠️ Development

### Debug Mode

Enable verbose logging in `dist/content.js`:
```javascript
this.debug = true; // Line ~130
```

### Code Guidelines

1. Use logging wrappers: `this._log()`, `this._warn()`, `this._error()`
2. Extract magic numbers to static constants
3. Add tests for new features
4. Maintain accessibility (ARIA labels)

### Common Tasks

- **Add new site**: Update selectors in `content.js` and `manifest.json`
- **Modify parsing**: Update `parsePrice()` method and add tests
- **Change UI**: Edit `popup.html` styles

---

## 🤝 Contributing

Contributions welcome! Please:

1. Fork & clone the repository
2. Create a feature branch
3. Make your changes in `dist/` folder
4. Test on all 3 supported sites
5. Submit a pull request

**Guidelines:**
- Follow the logging system (`_log`, `_warn`, `_error`)
- Add tests for new features
- Maintain accessibility
- Update README if needed

---

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

---

##  Support

- **Issues**: [github.com/zolixar/convertili/issues](https://github.com/zolixar/convertili/issues)
- **Documentation**: See `.github/copilot-instructions.md` for technical details

---

**Made with ❤️ for Turkish e-commerce shoppers**
