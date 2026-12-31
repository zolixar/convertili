<p align="center"><img src="src/icons/logo.svg" width="96" height="96" alt="Convertili logo"></p>

# Convertili

A Chrome extension that shows Turkish Lira prices in the currencies you use, right next to the original price.

[![Version](https://img.shields.io/badge/version-2.4.0-blue.svg)](CHANGELOG.md)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Chrome](https://img.shields.io/badge/Chrome-105%2B-4285F4.svg)](https://www.google.com/chrome/)

<p align="center"><img src="store/2-popup.png" width="720" alt="The Convertili popup open over a shop page with converted prices"></p>

## What it does

- **Converts automatically** on Trendyol, Hepsiburada, N11, Akakce and Sahibinden.
- **Works on any other shop**: convert a page with one click, or always convert that site.
- **Converts any amount** you select and right-click.
- **150+ currencies**, up to six at a time, plus your bank's card fee if you add one.
- **Click a conversion** to copy it.
- **Shows how fresh the rates are**, and uses a second provider if the first is down.
- **English, Turkish, French and Arabic**, in light and dark, with keyboard and screen-reader support.
- **Private**: no account, no tracking, and no page content leaves your browser. See [PRIVACY.md](PRIVACY.md).

Rates are daily reference rates by [Exchange Rate API](https://www.exchangerate-api.com), with [currency-api](https://github.com/fawazahmed0/exchange-api) as a fallback. Your bank's rate may differ.

## Install from source

You need Node.js 22.22.2 or later and Chrome 105 or later.

```bash
git clone https://github.com/zolixar/convertili.git
cd convertili
npm ci
npm run build
```

1. Open `chrome://extensions/` and turn on **Developer mode**.
2. Click **Load unpacked** and select the `dist/` folder.

`dist/` is committed, so you can also skip the build.

### After an update

Chrome reads the extension straight from `dist/`. After you pull, build or switch branches:

1. Click the **reload** arrow on the Convertili card at `chrome://extensions/`.
2. Reload the shop tabs that were already open.

An old icon, or an error such as "Service worker registration failed", means `dist/` changed without a reload. If an error stays, run `npm run build`, reload, and clear the old entries under **Errors**.

## Use

1. Click the toolbar icon to pick currencies, a card fee, the display and an accent colour.
2. On a built-in shop, prices are converted as you browse. On another shop, click **Convert this page** or tick **Always convert**.
3. Turn conversions on or off with `Alt+Shift+C`. Change the shortcut at `chrome://extensions/shortcuts`.

Product cards show one currency and a count. Set **Display** to **All** to show every one.

## Permissions

| Permission | Why |
|---|---|
| `storage` | Save your settings and the rates |
| `alarms` | Refresh the rates in the background |
| `activeTab`, `scripting` | Convert a page after you click, and on sites you always convert |
| `contextMenus` | The right-click menu item |
| `open.er-api.com` | Fetch the rates |
| The five built-in shops | Convert their prices automatically |
| Any other site (optional) | Asked for one site at a time, when you tick **Always convert** |

## Limits

- Amazon.com.tr is not supported yet. See [ROADMAP.md](ROADMAP.md).
- A shop can change its pages and break the conversion. Use **Report a problem** (the flag in the popup).
- On shops that are not built in, some prices can be missed.
- When an amount is unclear, Convertili shows nothing rather than a wrong number.

## Develop

```bash
npm run check         # lint, types and unit tests
npm run test:e2e      # browser tests (first run: npx playwright install chromium)
npm run build         # development build in dist/
npm run package       # release zip
```

- [CONTRIBUTING.md](CONTRIBUTING.md): how the code works, adding a shop, releasing
- [DESIGN.md](DESIGN.md): the design system
- [CHANGELOG.md](CHANGELOG.md): what changed

## License

[MIT](LICENSE). The bundled Inter font uses the SIL Open Font License 1.1.
