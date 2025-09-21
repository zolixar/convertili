# Convertili

Chrome extension that converts Turkish Lira prices to EUR, USD, and TND on Turkish e-commerce websites.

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

## Technical Details

- **Exchange Rates**: Fetched from api.exchangerate-api.com (cached 1 hour)
- **Price Detection**: Regex patterns for Turkish number formats (29,999 TL, 1.044,90 TL)
- **Performance**: TreeWalker DOM traversal with duplicate prevention
- **Architecture**: Manifest V3 with content scripts

## File Structure

```
dist/
├── manifest.json    # Extension config
├── content.js       # Price detection & conversion
├── popup.html/js    # Extension interface
├── background.js    # Service worker
└── styles.css       # Conversion styling
```

## Supported Sites

- Trendyol.com
- Akakce.com
- Sahibinden.com
- Any Turkish e-commerce site

## License

MIT
