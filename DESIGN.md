# Convertili design system

Convertili has three surfaces:

- the toolbar **popup**,
- the **welcome page**, a landing page opened once after install,
- the **injected UI** it adds to shop pages: conversion chips and the floating product/selection panel.

All three share one set of design tokens and one look, **Monochrome Glass**: black, white and grey, solid paper for what is read, glass only for what floats. The popup and welcome page follow the system's light or dark setting. Injected UI matches whatever page it lands on.

```text
src/styles/tokens.css      colour, glass, type, spacing, shape and motion, and the themes
src/styles/fonts.css       bundled Inter, for devices without San Francisco
src/styles/components.css  shared extension-page components (imports fonts.css)
src/popup/popup.css        popup layout and controls      (tokens + components)
src/welcome/welcome.css    landing page                   (tokens + components)
src/styles/content.css     injected UI                    (tokens only, system font)
```

`npm run build` bundles each stylesheet with esbuild: tokens and components are inlined, and font files are copied to `dist/fonts/`. Fonts ship inside the extension and never load from the network.

---

## Visual language

| Principle | How |
|---|---|
| Grey by default | Importance comes from size, weight, position, then ink against grey |
| Colour has three places | The red logo, `--cv-alert` for error text, and an accent if the user picks one |
| Paper for what is read | The popup, cards, the launcher, chips and the injected panel are solid |
| Glass for what floats | Only the welcome page's top bar (`.glass-bar`) and the popup's toast (`.glass-panel`) |
| One filled button per view | "Convert this page", "Try the converter", "Copy". Everything beside it is a quiet `--cv-tint` capsule |
| Capsules and soft rectangles | What you press is fully round. What holds things has a radius of 12 to 20px, and inner corners are smaller than outer ones |
| Type | San Francisco on Apple devices, Inter elsewhere. No monospace: amounts use tabular figures |
| Motion | Presses give way (`scale(.97)`, 160ms), hover changes colour only and needs a mouse, chips fade in without moving. Nothing animates from the keyboard |

### Status without colour

The words carry the meaning. The mark in front of them helps.

| Mark | `data-tone` | Used for |
|---|---|---|
| Filled dot | `success` | Active, ready, fresh rates |
| Hollow dot | none | Paused, not active, checking |
| Triangle | `warning` | No lira prices found, stale rates, a toast that needs a look |
| Check | `success` on a toast | Something was done |
| `--cv-alert` text | `danger` | Something failed |

The toolbar badge says ON or OFF, in ink or grey.

### Accent

The design system has no accent colour. Convertili offers one as a setting, and starts with none (Graphite): Blue, Green, Purple, Pink and Orange. Red is left out, because it belongs to the logo and to errors.

An accent colours conversions, the filled button, the on switch and checked boxes, in the popup, on the welcome page and on shop pages. Text, icons, status marks, focus rings and surfaces stay grey. `applyAccent()` (`src/content/ui.js`) adds `.convertili-ui--accent-<name>` to an element that has `.convertili-ui`. The choice is stored as `convertili_accent`, and open tabs follow it without redrawing a chip.

### Logo

The logo keeps its red gradient (`#FF7B72` → `#FF5257` → `#B3172F`) and its geometric Lira sign, drawn as round-capped strokes (no font, so it renders the same everywhere). It has no glow around it.

| File | Use |
|---|---|
| `src/icons/logo.svg` | Master artwork, 48px and up: store icon, welcome hero, README |
| `src/icons/logo-small.svg` | 16–32px: heavier strokes, no shadow; toolbar, popup and top bar |
| `src/icons/icon{16,32,48,128}.png` | Rendered by `npm run icons`; used by the manifest and as favicons |

Edit the SVGs, then run `npm run icons` and commit the PNGs.

---

## Tokens

All tokens use the `--cv-` prefix and live in `tokens.css`, the only file with raw values.

| Group | Tokens |
|---|---|
| Surfaces, back to front | `canvas`, `paper`, `surface`, `fill`, `mat` |
| Ink | `ink`, `ink-muted`, `ink-muted-on-glass`, `alert`. There is no third grey: make it smaller or leave it out |
| Accent | `accent-{light,dark}` and their `-hover`, `-chip`, `-chip-hover`, `-edge`, `-line`: the only tokens an accent sets. Each theme takes its half as `signal`, `signal-hover` and `chip*` |
| Chips | `chip`, `chip-hover`, `chip-edge`, `chip-line` (border on hover). Their text is `signal` |
| Controls | `signal`, `signal-hover`, `on-signal` (filled button, switch), `tint` (quiet button), `selection` (chosen row or tab), `control` (field borders) |
| Lines | `hairline` (between rows), `frame`, `edge` (cards), `underline` (links), `focus`, `focus-halo` |
| Glass | `glass-page`, `glass-panel`, `glass-blur`, `glass-lift`, `glass-rim`, `rim-light`, `rim-mask` |
| Shadows | `lift-card`, `lift-glass`, `lift-window`, and `lift-chosen` for a segmented control |
| Marks | `icon-check`, `icon-warning`: masks painted in ink |
| Type | `font-sans` (extension pages), `font-system` (injected UI); `font-size-{label,detail,small,row,text,card,amount,intro,title,headline}`; weights; line heights; `tracking-*` |
| Spacing | `space-px` (1), `025` (2), `050` (4), `075` (6), `100` (8), `125` (10), `150` (12), `175` (14), `200` (16), `250` (20), `300` (24), `400` (32), `500` (40), `600` (48), `800` (64), `1200` (96) |
| Corners | `r-{small,tile,row,card,list,panel,window,toast,bar,full}` (6–26px, and a capsule) |
| Motion | `duration-{hover,press,leave,arrive,spin}`, `ease-out`, `ease-window` |
| Stacking | `z-{raised,sticky,toast,overlay}` |

Shares of ink such as `focus` are written out, because `color-mix()` needs Chrome 111 and Convertili supports 105.

---

## Themes and scope

Tokens are declared on **`.convertili-ui`**, never `:root`, so they never leak into a host page.

- **Light** (base): injected chips and panel on light shop pages.
- **Dark** (`.convertili-ui--dark`): added to injected UI when `isDarkSurface()` (`src/content/theme.js`) finds a dark background behind the price.
- **Auto** (`.convertili-ui--auto`): the popup and welcome page. It follows `prefers-color-scheme` in CSS alone, so a page never flashes the wrong theme. The example chips on the welcome page use it too, because `.convertili-ui` on its own means light. CSS cannot share values across a media query, so this block repeats the dark one and a test keeps them identical.

Fallbacks:

| Someone has | They get |
|---|---|
| Reduce transparency | Solid paper instead of glass |
| More contrast | The same, plus ink for muted text and `control` for every line |
| Reduce motion | No travel, no smooth scrolling |
| Forced colours | System colours, real borders, an outline on what is chosen |

Injected roots reset host styles with `all: initial`, which keeps custom properties, and mark every declaration `!important`. They use the system font, never the bundled one. They stay out of a shadow root on purpose: a chip has to take part in the shop's own layout.

---

## Components

### Shared (`components.css`)

| Component | Classes |
|---|---|
| Base | box sizing, `[hidden]`, body type, links, focus ring (3px, ink at 70%) |
| Utilities | `.visually-hidden`, `.truncate` |
| Glass | `.glass-bar`, `.glass-panel` |
| Type | `.heading`, `.caption`, `.credit`, `.notice` |
| Key | `.kbd` (small), `.keycap` on the welcome page (large, gives way while the key is held) |
| Fact | `.badge` (a capsule, not clickable) |
| Status | `.status` and `.caption` with `data-tone` |
| Brand | `.brand`, `.brand__mark/__name/__tagline` |
| Button | `.btn` + `--primary`, `--small`, `--block`, `--icon` |
| Check row | `.check-row`, `.check-row__input` |
| Card | `.card` |

### Popup (`popup.css`)

Layout (`.app-*`, `.section`), `.switch`, amount field and `.field--compact` (card fee), rate rows and tiles, currency chips (`.chip`, `.chip__remove`) with the searchable picker (`.picker`), segmented control, accent swatches (`.swatch`), remembered-sites disclosure, toast. Selection always comes from native inputs. Chrome cuts popups off at 600px, so controls are smaller than on the welcome page.

### Welcome page (`welcome.css`)

Floating `.nav` (edge to edge up to 860px), `.hero`, the `.launcher` (a working converter in the style of a search panel: combobox input, tabs, options with an `↵` key), the `.bento` feature grid, `.keyboard` with `.keycap`s, `.filters` and `.shop-grid`, and a minimal `.footer`. There are no testimonials or newsletter form: Convertili has neither, and the page does not invent them. There is no wallpaper either.

### Injected UI (`content.css`)

| Component | Classes |
|---|---|
| Conversion chip | `.convertili-conversion`, `--compact`, `--copied`, `--linked`; `convertili-slot` is its invisible sizing twin |
| Layer | `.convertili-layer` for buttons of prices inside links |
| Panel | `.convertili-jsonld-panel` (product price, right-click result, messages) |
| Live region | `.convertili-sr-only` |

Chips are opaque, so their text is readable on any shop's background, and use `width: fit-content` so they never stretch in a host's flex column or grid cell. **A chip's margin, padding, border, font size and line height are part of the shop's layout.** Check live pages after changing any of them. For the same reason a chip is about 19 to 22px high and cannot be a 44px touch target.

---

## Rules (enforced by `test/design-tokens.test.js`)

1. Component CSS has **no raw colours**. Forced-colours system keywords are allowed.
2. Component CSS uses **only tokens that exist**.
3. Spacing, type, radius, z-index, transitions and animations use tokens (`0` allowed). Component-specific `width`/`height` may be literal.
4. Every colour has a light and a dark value, and the auto theme matches the dark one.
5. Every colour is a **grey**, except `--cv-alert` and the accents, and each accent sets exactly the accent tokens.
6. Text pairs meet **WCAG AA (4.5:1)** in both themes and with every accent, including translucent tints painted over the background. Control borders and focus rings reach 3:1.
7. Glass is used by the top bar and the toast, and never by injected UI.
8. Extension pages follow the system theme and import `tokens.css` then `components.css`; injected UI imports tokens only.

The end-to-end tests also check rendered colours, both themes, the chip width in a stretching column, sideways overflow, and that the bundled font loads.

---

## Recipes

**Change a colour.** Edit the token in the light block and in both dark blocks, then run `npm test`. The contrast test reports any pair that drops below AA. The toolbar badge colours in `src/background/index.js` copy tokens by hand, because `chrome.action` cannot read CSS; update them too.

**Add an accent.** Add its name to `ACCENTS` in `src/shared/constants.js`, a block to `tokens.css`, a swatch to `popup.html` and an `accent.<name>` string to all four locales. The tests check the contrast and catch anything missing.

**Add a component.** Shared pieces go in `components.css`; page-specific ones in that page's stylesheet. Use tokens, native elements for interaction, and translate every visible string in all four locales (`data-i18n`, `data-i18n-aria-label`, `data-i18n-title` or `data-i18n-placeholder`).

**Inject a new element into pages.** Build it with `createElement`, add `UI_CLASS` to its root, start its rule with `all: initial !important`, mark declarations `!important`, and use `--cv-font-system`. The content runtime then ignores its mutations and excludes its text from price parsing.
