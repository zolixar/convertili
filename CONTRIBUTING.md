# Contributing

Thanks for helping improve Convertili.

## Before opening a pull request

```bash
npm ci
npm run check       # lint + type check + unit tests
npm run test:e2e    # build, then Playwright in Chromium (first time: npx playwright install chromium)
```

`dist/` is committed so the extension can be loaded unpacked without a build. Run `npm run build` and commit the regenerated `dist/` with your source changes; CI fails when it is stale.

If you load `dist/` in Chrome, switching branches swaps the installed extension on disk. Click **reload** on `chrome://extensions` afterwards; see [README → Updating](README.md#updating-and-fixing-errors-after-a-branch-switch).

## Code conventions

- Source lives in `src/`; never edit `dist/` by hand.
- Keep `src/shared/` free of `chrome.*` APIs so it can be tested in Node. Pass browser APIs in (see `createRateService`, `createSiteAccess`, `createContextMenu`).
- Types are JSDoc, checked by `npm run typecheck` (`tsconfig.json`, `checkJs`). Keep it clean.
- Use `createElement` / `textContent` for inserted UI; never put remote or page data in `innerHTML`.
- Share names through constants: storage keys, message types (`MESSAGES`), URLs, limits and timings live in `src/shared/constants.js` or `src/content/ui.js`.
- Keep the rate credit (`RATE_CREDITS`, `#rateCredit`) visible wherever the extension lists rates; the primary provider's free plan requires the link. A new provider needs an entry.
- Do not add hardcoded exchange rates. If rates are unavailable, show no conversion and say why.
- Localize every user-facing string in all four `src/shared/locales/*.js` files; the parity test catches gaps. Currency names come from `Intl`, not locale files.
- Add a regression test for every parsing, DOM, settings or rate change.
- Bump `version` in `package.json` in the same change that adds a permission or a `chrome.*` API to the worker. Chrome keeps a cached worker while the version is unchanged, and an old manifest with a new worker fails to start.
- `console.warn` and `console.error` appear under **Errors** on `chrome://extensions`. Use them only for unexpected failures, not for pages Chrome protects or tabs left open during an update.
- Content scripts outlive an extension update in open tabs. Anything new that `runtime.js` adds to a page must be removed in its `stop()`, so the next copy can take over (`TAKEOVER_EVENT`).

## Adding or fixing a shop

1. Add the site to `SITES` in `src/shared/constants.js` and its match pattern to `src/manifest.json`.
2. Study the live markup (search results, product pages, deals) and add selectors to `src/content/selectors.js`. Target the **innermost final price**; never the crossed-out one. Prefer stable `data-test*` attributes over hashed class names.
3. Save trimmed real markup as `test/fixtures/<site>-*.html` and add tests to `test/converter.test.js`.
4. **Check the live page for layout shifts.** After conversions render, measure whether cards change height, rows misalign, prices are pushed out of fixed-height boxes, or chips stretch in flex columns. Same-row cards growing together is acceptable; clipping, overlap and misalignment are not. If a price box is fixed-height, use `CHIP_ANCHORS` to place the conversion outside it.
5. For a new layout trap, add a Playwright test in `e2e/extension.spec.js` with CSS that reproduces it (see the Hepsiburada tests).

## Design conventions

The extension pages and injected UI share one token-based design system. See [DESIGN.md](DESIGN.md).

- Style with tokens (`--cv-ink`, `--cv-paper`, `--cv-space-*`, `--cv-font-*`, `--cv-r-*`, …). No raw colours or off-scale spacing in component CSS; `test/design-tokens.test.js` fails if you use them.
- Keep every text pair at WCAG AA. The contrast test checks the light and dark themes.
- The interface is white, mist and charcoal. Signal colours (`--cv-sig-*`, `--cv-ring-*`) are for status marks and the freshness ring only. The accent a user picks reaches components through `--cv-signal` and `--cv-chip*`; never use an accent token directly.
- Frosted glass is for what floats: the welcome page's bar and the popup's toast. Controls get their depth from the sculpted-glass tokens (`--cv-groove`, `--cv-lens`, `--cv-knob`, `--cv-bead`, `--cv-key`).
- Extension pages follow the system's light or dark setting; injected UI follows the page's background.
- BEM class names, `is-*` for transient state, `data-tone` for the kind of status, `:has(input:checked)` for selection.
- Every root element injected into a page carries `UI_CLASS`, resets host styles with `all: initial !important`, and marks its declarations `!important`.

## Changing the logo

Edit `src/icons/logo.svg` (48px and up) and `src/icons/logo-small.svg`
(16–32px), then run `npm run icons` to re-render the PNGs with Playwright's
Chromium, and commit both. See DESIGN.md → Logo.

## Store images

`npm run store-images` rebuilds the extension, runs it in your installed Chrome with a throwaway profile, and writes the Chrome Web Store screenshots (1280×800) and promo tile (440×280) to `store/`. The shop in them is a made-up one (`scripts/store-pages.mjs`), so no real shop's branding or product photos end up in the listing. Re-run it after a visible UI change.

## Releasing

1. Move the `## [Unreleased]` entries in `CHANGELOG.md` under `## [X.Y.Z] — YYYY-MM-DD` and set `"version": "X.Y.Z"` in `package.json`.
2. `npm run build`, commit `dist/`, and merge to `main`.
3. Tag and push: `git tag vX.Y.Z && git push origin vX.Y.Z`.

`.github/workflows/release.yml` then checks that the tag matches `package.json`, takes the notes from that CHANGELOG section, runs every test, attaches `convertili-X.Y.Z.zip` to a GitHub release, and submits it to the Chrome Web Store if these repository secrets exist:

| Secret | Where to find it |
|---|---|
| `CWS_EXTENSION_ID` | The item's 32-character ID (Developer Dashboard → Package) |
| `CWS_PUBLISHER_ID` | Developer Dashboard → Publisher → Settings |
| `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET` | A Google Cloud OAuth client with the Chrome Web Store API enabled |
| `CWS_REFRESH_TOKEN` | A refresh token for the `https://www.googleapis.com/auth/chromewebstore` scope, from the account that owns the item (2-step verification required) |

Optionally set the repository variable `CWS_PUBLISH_TYPE` to `STAGED_PUBLISH` to publish manually after review (default `DEFAULT_PUBLISH`). Without the secrets, the workflow stops after the GitHub release, and you can upload the zip by hand. The first version of a new item must always be uploaded in the dashboard; the API cannot create items.

## Reporting a broken site

Use **Report a problem** (the flag in the popup footer): it copies a report without page content and opens the issue form. A screenshot helps a lot for layout problems.
