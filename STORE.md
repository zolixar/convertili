# Chrome Web Store listing

## Listing

| Field | Value |
|---|---|
| Name | Convertili — Turkish Lira Converter |
| Short description | Convert Turkish Lira prices to EUR, USD and TND on Trendyol, Hepsiburada, N11, Akakce, Sahibinden and shops you choose. |
| Category | Productivity |
| Languages | English, Turkish, French, Arabic |
| Website | https://github.com/zolixar/convertili |
| Privacy policy | https://github.com/zolixar/convertili/blob/main/PRIVACY.md |

The name and short description come from `src/shared/locales/`, in all four languages.

**Single purpose:** Show Turkish Lira prices on web pages in the currencies the user chooses.

## Detailed description

Plain text, ready to paste:

```text
Convertili shows Turkish Lira prices in the currencies you actually use, right next to the original price.

AUTOMATIC ON
Trendyol, Hepsiburada, N11, Akakce and Sahibinden. Conversions appear next to the price and are placed to keep the product grid tidy.

ANY OTHER SHOP
• Convert a page with one click.
• Or tick "Always convert" for a shop you visit often. Chrome asks for access to that one site only.
• Select any amount, right-click it and convert it.

MADE FOR REAL SHOPPING
• Pick up to six of 150+ currencies.
• Add your bank's card fee to every conversion.
• Click a conversion to copy it.
• Quick converter in the popup.
• See when the rates were published. A second provider steps in if the first is down.

FOR EVERYONE
• English, Turkish, French and Arabic.
• Works with the keyboard and screen readers.
• Matches light and dark pages.

PRIVATE
No account, no ads, no analytics, no tracking. Prices are converted inside your browser, and page content is never sent anywhere.

Rates are daily reference rates by Exchange Rate API (https://www.exchangerate-api.com). Your bank's rate may differ.

Convertili is an independent project. It is not affiliated with or endorsed by the shops it supports.
```

## Permission justifications

| Permission | Justification |
|---|---|
| `storage` | Save preferences and cache exchange rates locally. |
| `alarms` | Refresh exchange rates periodically in the background. |
| `activeTab` | Access the current tab only when the user opens the popup, clicks **Convert this page** or uses the right-click menu item. |
| `scripting` | Add the converter after a click, register it for sites the user chose to always convert, and show right-click results. |
| `contextMenus` | A **Convert "…" with Convertili** item for selected text. |
| `https://open.er-api.com/*` | Fetch exchange rates from the service worker. |
| Optional access to `https://*/*`, `http://*/*` | Requested for one site at a time, when the user ticks **Always convert** on it. Never requested at install; removable from the popup. |
| Trendyol, Hepsiburada, N11, Akakce and Sahibinden | Find and convert prices automatically on the built-in shops. |

## Privacy answers

Answer **No** to all of these: personal information; health, financial, authentication, communication, location or web history data; remote code; selling or transferring data; use for unrelated purposes; use for credit decisions.

The only requests go to `open.er-api.com`, and to `cdn.jsdelivr.net` if that fails, to fetch exchange rates. The provider can see the user's IP address. No page address or content is sent.

## Images

Upload in this order. `npm run store-images` redraws them.

| File | Shows |
|---|---|
| `src/icons/icon128.png` | Store icon |
| `store/1-shop-grid.png` | Conversions in a product grid |
| `store/2-popup.png` | The popup |
| `store/3-product-page.png` | A product page with every currency |
| `store/4-right-click.png` | A right-click conversion |
| `store/5-welcome.png` | The welcome page |
| `store/promo-small.png` | Small promo tile |

## Before uploading

- [ ] Release the version first. See [CONTRIBUTING.md](CONTRIBUTING.md#releasing).
- [ ] Open the links above in a private window.
- [ ] In a clean Chrome profile, try a built-in shop, **Convert this page**, **Always convert** and right-click.
- [ ] Update from the previous version with a shop tab open. There should be no errors at `chrome://extensions` and no doubled conversions.
