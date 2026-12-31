# Contributing

Thanks for helping. Issues and pull requests are welcome.

## Before a pull request

```bash
npm ci
npm run check       # lint, types and unit tests
npm run test:e2e    # browser tests (first run: npx playwright install chromium)
npm run build       # then commit dist/
```

CI fails if `dist/` does not match the source.

## How it works

```text
src/
  shared/       prices, rates, settings, languages (no chrome.* APIs)
  background/   fetches rates, remembers sites, right-click menu
  content/      finds prices on a page and adds conversions
  popup/        the toolbar popup
  welcome/      the page shown after install
  styles/       design tokens and shared styles
  icons/        logo SVGs and the PNGs made from them
scripts/        build, packaging, store images, release
test/, e2e/     unit tests, and browser tests with the real extension
```

1. The background worker fetches rates and stores them as lira per unit, with the time they were published. If the first provider fails, it asks the second. A failed fetch never replaces good rates.
2. On a page, the content script finds the final price, adds one conversion next to it, and follows changes to prices, rates and settings.
3. A price inside a link gets an invisible placeholder, and its button floats above it. That way no button sits inside a link and the shop's layout stays intact.
4. On shops that are not built in, it tries common price markup, then product data (JSON-LD, Open Graph, microdata), then the page text.

## Rules

**Code**

- Keep `src/shared/` free of `chrome.*`, so Node can test it. Pass browser APIs in.
- Never put page or remote data in `innerHTML`. Use `createElement`.
- Keep types (JSDoc), constants (`src/shared/constants.js`) and tests up to date with each change.
- Use `console.warn` and `console.error` only for real failures. Chrome lists them as extension errors.
- What `runtime.js` adds to a page, its `stop()` must remove: after an update, a new copy replaces the old one.
- Raise the version when you add a permission or a `chrome.*` API to the worker. Chrome keeps the old worker otherwise.

**Prices**

- Never hardcode a rate. Without rates, show no conversion and say why.
- Convert the final price only, never a crossed-out one or another currency. If digits are unclear, show nothing.

**Interface**

- Translate every text in all four `src/shared/locales/` files.
- Keep the link to the rate provider wherever rates are listed. Its free plan requires it.
- Follow [DESIGN.md](DESIGN.md). Use tokens, never raw colours.

## Adding or fixing a shop

1. Add the shop to `SITES` in `src/shared/constants.js` and to `src/manifest.json`.
2. Add selectors for the innermost final price to `src/content/selectors.js`. Prefer `data-test*` attributes to generated class names.
3. Save trimmed real markup in `test/fixtures/` and add tests.
4. **Check the live page.** Nothing may be clipped, covered or pushed out of line. Use `CHIP_ANCHORS` for price boxes with a fixed height.
5. If the layout has a trap, copy it into a test in `e2e/extension.spec.js`.

## Images

- **Logo**: edit `src/icons/logo.svg` (48px and up) and `logo-small.svg` (16 to 32px), then run `npm run icons`.
- **Store images**: run `npm run store-images` after a visible change. It uses your installed Chrome and a made-up shop.

## Releasing

1. Run `npm version X.Y.Z --no-git-tag-version`. Update the README badge, and move the `CHANGELOG.md` entries under `## [X.Y.Z] — YYYY-MM-DD`.
2. Run `npm run build` and `npm run store-images`. Commit and merge to `main`.
3. Push a tag: `git tag vX.Y.Z && git push origin vX.Y.Z`.

The tag starts a workflow that tests, builds and publishes a GitHub release with the zip. It also submits to the Chrome Web Store if these repository secrets exist. The first upload of a new item must be done by hand.

| Secret | Where to find it |
|---|---|
| `CWS_EXTENSION_ID` | Developer Dashboard → Package |
| `CWS_PUBLISHER_ID` | Developer Dashboard → Publisher → Settings |
| `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET` | A Google Cloud OAuth client with the Chrome Web Store API |
| `CWS_REFRESH_TOKEN` | A token for `https://www.googleapis.com/auth/chromewebstore`, from the account that owns the item |

Set the variable `CWS_PUBLISH_TYPE` to `STAGED_PUBLISH` to publish by hand after the review.
