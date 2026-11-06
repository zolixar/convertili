# Privacy

Convertili is built to do one job without collecting personal data.

## What is stored

- **Preferences** are stored in `chrome.storage.sync`: whether conversion is enabled, the selected currencies and the product-card display mode. Chrome may sync these values between the user's signed-in browsers; that is a Chrome feature, not a Convertili server.
- **Exchange rates** are cached in `chrome.storage.local` together with fetch/provider timestamps.

Convertili does not have a backend, an account system, analytics, crash reporting, advertising or tracking pixels. UI localization is bundled with the extension and does not make any request.

## Network requests

The extension makes exactly one kind of network request: a fetch to

```text
https://open.er-api.com/v6/latest/TRY
```

from the background service worker. This request is needed to obtain exchange rates. As with any HTTP request, the provider can see the user's IP address and request metadata. No page URL, page content, selected text or browsing history is included. The request is made from the extension service worker, not from the content script.

The provider's terms and privacy policy are available at [open.er-api.com](https://open.er-api.com/) and [exchangerate-api.com](https://www.exchangerate-api.com/).

## Page access

Content scripts run automatically on Trendyol, Akakce and Sahibinden to find TL prices and insert conversion buttons.

On any other page, a generic converter is injected **only after the user clicks “Convert this page”** in the popup. It uses the temporary `activeTab` grant for that page and stops existing when the page is navigated away. A page can also expose a `Product` JSON-LD offer in TRY, which is read locally for the fallback panel.

In all cases the price text is processed locally in the browser. It is never transmitted.

## Clipboard

Converted prices are written to the clipboard only after the user activates a conversion button. The clipboard is not read.

## Permissions

- `storage` — save preferences and the rate cache.
- `alarms` — periodically refresh rates.
- `activeTab` — ask the current tab whether the extension is active and access it for the on-demand generic converter after a user click.
- `scripting` — inject the generic converter and its stylesheet into the active tab after the user clicks **Convert this page**. It is never injected automatically.
- Host permission for `open.er-api.com` — fetch rates.
- Content-script site matches — find and convert prices on the three built-in sites.

## Removing data

Uninstalling the extension removes its local extension storage. Preferences stored by Chrome Sync can be cleared from Chrome's sync settings.

## Contact

Open an issue at [github.com/zolixar/convertili/issues](https://github.com/zolixar/convertili/issues).
