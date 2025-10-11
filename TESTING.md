# Convertili Extension Testing Instructions

## Testing the Latest Trendyol Fixes

1. **Load the Extension:**
   - Open Chrome
   - Go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `dist` folder from this project

2. **Test on Real Trendyol:**
   - Go to https://www.trendyol.com
   - Search for any product (e.g., "telefon", "laptop")
   - Open DevTools (F12) and check Console for debug messages:
     - Look for "Convertili: Detected Trendyol..." messages
     - Check if price elements are being found
     - Verify conversions appear next to prices

3. **Test with Local Test Page:**
   - Open `test-trendyol.html` in Chrome (make sure extension is loaded)
   - You should see conversions appear next to all TL prices
   - Check console for debug messages

4. **Debugging Steps:**
   - If no conversions appear, check console for errors
   - Look for "Convertili: Found Trendyol price element:" messages
   - Verify exchange rates are loading (check storage in DevTools)

## What Should Work Now:

✅ **Trendyol React Compatibility:**
- Detects React component mounting
- Handles dynamic content loading
- Monitors for navigation changes
- Extended timing for React rendering

✅ **Enhanced Price Detection:**
- More comprehensive selectors for Trendyol
- Better handling of nested price structures
- Improved mutation observer for React changes

✅ **Debug Logging:**
- Console messages for troubleshooting
- Clear indication of what's being detected
- Step-by-step process visibility

## Troubleshooting:

If prices still don't convert on Trendyol:
1. Check if JavaScript is enabled
2. Verify extension permissions
3. Look at console for specific error messages
4. Test on simpler Trendyol pages first
5. Compare with working Akakce/Sahibinden pages

## Expected Console Output on Trendyol:
```
Convertili: Detected Trendyol, setting up React monitoring...
Convertili: Setting up Trendyol React content monitoring...
Convertili: React containers found: X
Convertili: Price containers found: Y
Convertili: Found Trendyol price element: [className] [price text]
```