# Convertili Extension Testing Instructions

## Critical Fixes Applied

### ✅ **Fixed: Akakce Double Conversion Issue**
- **Problem**: Prices in nested structures (pt_v8 inside pb_v8) were being converted twice
- **Solution**: Enhanced duplicate detection specifically for Akakce nested price containers
- **Test**: Look for single conversion on nested price structures

### ✅ **Fixed: Trendyol Complete Non-Detection**
- **Problem**: Extension wasn't detecting any prices on Trendyol
- **Solution**: Aggressive React content monitoring with forced scanning and comprehensive selectors
- **Test**: Should now detect prices on Trendyol pages with detailed console logging

### ✅ **Fixed: Trendyol Multiple Prices Issue**
- **Problem**: Extension worked on single prices but not when multiple prices in same container (original + discounted)
- **Solution**: Enhanced selectors for `.price-view span.original` and `.price-view span.discounted`, relaxed duplicate detection for Trendyol
- **Test**: Both original and discounted prices should now show conversions in same container

### ✅ **Fixed: Chrome API Initialization Error**
- **Problem**: `Cannot read properties of undefined (reading 'sync')` error when Chrome APIs not ready
- **Solution**: Added robust Chrome API detection with retry logic and standalone fallback mode
- **Test**: Extension should work even if Chrome APIs load slowly or are unavailable

## Testing the Latest Fixes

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
Convertili: Force scanning Trendyol...
Convertili: Selector ".discounted" found X elements
Convertili: Found price text: 319 TL in element: discounted
Convertili: Successfully processed Trendyol price
```

## Expected Console Output on Akakce:
```
Convertili: pt_v8 skipped - pb_v8 parent already has conversion
(Should see only ONE conversion per nested price structure)
```

## Troubleshooting Specific Issues:

### If Trendyol Still Doesn't Work:
1. **Check Console for "Force scanning Trendyol" messages**
2. **Look for "Found price text" messages - if missing, selectors need adjustment**
3. **Check if processElementPrice is being called with correct data**

### If Chrome API Errors Occur:
1. **Check extension is properly loaded** in chrome://extensions/
2. **Look for "Chrome APIs not ready" messages** - extension will retry automatically
3. **Check "standalone mode" fallback** - extension should work with default settings
4. **Reload the page** if APIs fail to initialize

## Expected Console Output with Chrome API Issues:
```
Convertili: Chrome APIs not ready, retry 1/5
Convertili: Chrome APIs not available after retries, using standalone mode
(Extension should still convert prices using default rates)
```