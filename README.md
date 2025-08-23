# Convertili 🔄

**Real-time Turkish Lira to Tunisian Dinar price converter for Turkish e-commerce websites**

Convertili is a Chrome extension that automatically converts prices from Turkish Lira (TRY) to Tunisian Dinar (TND) on Turkish e-commerce websites like Trendyol, Hepsiburada, and others.

## 🌟 Features

- **Automatic Detection**: Scans Turkish e-commerce sites (.tr domains) for price elements
- **Real-time Conversion**: Fetches current exchange rates from reliable API sources
- **Smart Caching**: Caches exchange rates locally to minimize API calls (refreshes hourly)
- **Dynamic Content Support**: Uses MutationObserver to handle single-page applications and dynamic content
- **Turkish Number Formatting**: Correctly parses Turkish price formats (e.g., "1.234,56 ₺")
- **Non-intrusive Display**: Shows converted prices alongside original prices without modifying page content
- **Error Handling**: Graceful fallbacks when API is unavailable
- **Performance Optimized**: Only scans relevant elements to maintain page performance

## 💰 Supported Price Formats

The extension recognizes various Turkish price formats:
- `1.234,56 ₺` (standard Turkish format)
- `₺ 1.234,56`
- `1.234,56 TL`
- `1.234,56 lira`
- `TL 1.234,56`

## 🚀 Installation

### Development/Testing Installation

1. Clone this repository:
   ```bash
   git clone https://github.com/zolixar/convertili.git
   cd convertili
   ```

2. Open Chrome and navigate to `chrome://extensions/`

3. Enable "Developer mode" (toggle in top-right corner)

4. Click "Load unpacked" and select the `convertili` folder

5. The extension will be installed and active on Turkish websites

### API Key Setup (Optional)

If you want to use a premium API service:

1. Sign up for an API key at [ExchangeRate-API](https://app.exchangerate-api.com/sign-up)
2. Open `content.js` and replace `YOUR_API_KEY_HERE` with your actual API key
3. Reload the extension

## 📁 Project Structure

```
convertili/
├── manifest.json          # Extension configuration (Manifest V3)
├── content.js             # Main conversion logic and DOM manipulation
├── styles.css             # Styling for converted price display
├── popup.html             # Extension popup interface
├── popup.js               # Popup functionality and status display
├── icons/                 # Extension icons (placeholders)
│   └── README.md          # Icon guidelines
└── README.md              # This file
```

## ⚙️ Technical Details

### Manifest V3 Compliance
- Uses modern Chrome extension APIs
- Proper host permissions for target sites and API
- Content scripts with CSS injection

### Price Detection Algorithm
1. Scans text nodes using TreeWalker API
2. Applies multiple regex patterns for Turkish price formats
3. Parses Turkish number formatting (dot as thousand separator, comma as decimal)
4. Converts using cached exchange rate
5. Injects converted price as new DOM element

### Dynamic Content Handling
- MutationObserver monitors DOM changes
- Debounced processing to avoid performance issues
- Tracks processed elements to prevent duplicates

### Exchange Rate Management
- Fetches rates from ExchangeRate-API
- Caches rates in chrome.storage.local
- 1-hour cache validity with fallback to expired cache
- Graceful error handling

## 🎯 Target Websites

The extension automatically activates on Turkish e-commerce websites:
- `*.tr/*` (all Turkish domains)
- Trendyol, Hepsiburada, GittiGidiyor, N11, and others

## 🔧 Development

### Prerequisites
- Chrome/Chromium browser
- Basic knowledge of JavaScript ES6+
- Understanding of Chrome Extension APIs

### Local Development
1. Make changes to the source files
2. Go to `chrome://extensions/`
3. Click the refresh icon for Convertili
4. Test on Turkish e-commerce websites

### Code Structure
- **content.js**: Main extension logic
  - `PriceConverter` class handles all conversion operations
  - Modular design with separate methods for each functionality
  - Comprehensive error handling and logging

- **styles.css**: Non-intrusive styling
  - Uses `!important` to override site styles
  - Responsive design considerations
  - Dark theme support

- **popup.html/js**: User interface
  - Shows current exchange rate
  - Displays last update time
  - Indicates if current site is supported

## 🛡️ Privacy & Security

- **No Data Collection**: Extension doesn't collect or transmit user data
- **Local Storage Only**: Exchange rates cached locally in browser
- **Minimal Permissions**: Only requests necessary permissions
- **API Communication**: Only communicates with exchange rate API

## 📝 Permissions

- `storage`: For caching exchange rates locally
- `activeTab`: For popup to display current tab information
- `*://*.tr/*`: Access to Turkish websites for price conversion
- `https://api.exchangerate-api.com/*`: Access to exchange rate API

## 🐛 Troubleshooting

### Extension Not Working
1. Check if you're on a Turkish website (.tr domain)
2. Refresh the page after installing the extension
3. Check browser console for error messages

### No Converted Prices Showing
1. Ensure the page contains Turkish Lira prices
2. Check if your internet connection allows API access
3. Try refreshing the page

### API Issues
1. Check if ExchangeRate-API is accessible
2. Verify API key if using premium service
3. Extension will use cached rates as fallback

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit your changes: `git commit -am 'Add feature'`
4. Push to the branch: `git push origin feature-name`
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Exchange rates provided by [ExchangeRate-API](https://exchangerate-api.com/)
- Icons and design inspired by modern currency converter tools
- Thanks to the Turkish e-commerce community for inspiration

## 📞 Support

If you encounter any issues or have suggestions:
- Open an issue on GitHub
- Check the troubleshooting section above
- Review browser console for error messages

---

**Made with ❤️ for the Turkish-Tunisian e-commerce community**
