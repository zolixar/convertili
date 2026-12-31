# Privacy

Convertili does not collect personal data. It has no server, no accounts, no analytics and no ads.

## What is stored

- **Your settings**: on or off, currencies, card fee, display and accent colour. They are kept in Chrome's storage. If you use Chrome Sync, Chrome may copy them to your other browsers.
- **Exchange rates**: the rates, when they were fetched and published, and the provider's name. They stay on your computer.
- **Sites you always convert**: Chrome keeps these as site permissions. You can remove them in the popup or at `chrome://extensions`.

## What is sent

Convertili makes one kind of request: it downloads exchange rates.

- From `https://open.er-api.com/v6/latest/TRY`
- Only if that fails, from `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/try.json`

As with any website, the provider can see your IP address and basic request details. Convertili never sends the pages you visit, their content, the text you select or your settings.

Provider terms: [Exchange Rate API](https://www.exchangerate-api.com/), [currency-api](https://github.com/fawazahmed0/exchange-api) on [jsDelivr](https://www.jsdelivr.com/terms/privacy-policy-jsdelivr-net).

## What it reads

- **Built-in shops** (Trendyol, Hepsiburada, N11, Akakce, Sahibinden): prices on the page, automatically.
- **Any other site**: prices on the page, only after you click **Convert this page** or if you ticked **Always convert** for that site.
- **Right-click**: only the text you selected.

To find a price, it can read the page's visible text and its product data. Everything is converted in your browser.

## Clipboard

Convertili writes to the clipboard only when you copy a conversion or click **Report a problem**. It never reads it.

The report holds the extension version, the page address without its query string, the site, how many prices were found and converted, your settings, the rate dates, and your browser's version and language. It has no page content, and nothing is sent unless you paste it somewhere.

## Permissions

| Permission | Why |
|---|---|
| `storage` | Save settings and rates |
| `alarms` | Refresh rates in the background |
| `activeTab` | Check and convert the current tab when you ask |
| `scripting` | Add the converter to a page after you click, and to sites you always convert |
| `contextMenus` | The right-click menu item |
| `open.er-api.com` | Download rates |
| The five built-in shops | Convert their prices |
| Any other site (optional) | Asked for one site at a time, when you tick **Always convert**. Nothing is granted at install |

## Removing your data

Uninstall the extension to remove its data and site permissions. To clear settings saved by Chrome Sync, use Chrome's sync settings.

## Contact

[Open an issue](https://github.com/zolixar/convertili/issues).
