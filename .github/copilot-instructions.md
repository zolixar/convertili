# Guide for coding assistants

Convertili is a Manifest V3 Chrome extension that converts Turkish Lira prices on Turkish shops. Read [CONTRIBUTING.md](../CONTRIBUTING.md) for how it works and its rules, and [DESIGN.md](../DESIGN.md) before touching the interface.

## Where things are

| Task | Start in |
|---|---|
| Price parsing | `src/shared/price-parser.js` |
| Rates, fees, freshness | `src/shared/rates.js`, `src/background/rate-service.js` |
| Settings | `src/shared/settings.js`, `src/shared/constants.js` |
| Shop selectors and placement | `src/content/selectors.js`, `src/content/linked-conversions.js` |
| Adding and removing conversions | `src/content/converter.js`, `src/content/runtime.js` |
| Always-converted sites | `src/background/site-access.js`, `src/shared/sites.js` |
| Right-click | `src/background/context-menu.js`, `src/content/selection.js` |
| Texts | `src/shared/locales/` |
| Look | `src/styles/tokens.css`, then `components.css` |

## Easy to get wrong

- Edit `src/`, never `dist/`. Run `npm run build` and commit `dist/` with the change.
- Do not change a conversion's size, margin or font without checking live shop pages.
- Do not put buttons inside links, or new items into a shop's grid. Use the placeholder in `linked-conversions.js`.
- Do not convert crossed-out prices, other currencies or unclear digits.
- Do not add a rate by hand.
- The converter runs on other sites only after a click, or where the user ticked **Always convert**.
- Only the background worker fetches rates.
- Every text needs all four languages. Currency names come from `Intl`.
- Raise the version when permissions or worker APIs change.

## Commands

```bash
npm run check       # lint, types and unit tests
npm run test:e2e    # browser tests
npm run build       # build dist/
```

Do not push a `v*` tag unless asked: it publishes a release.
