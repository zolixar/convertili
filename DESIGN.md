# Convertili design system

Convertili has three surfaces:

- the toolbar **popup**,
- the **welcome page**, a landing page opened once after install,
- the **injected UI** it adds to shop pages: conversion chips and the floating product/selection panel.

All three share one set of design tokens and one look, **Cloudlight**: white, mist blue and charcoal, frosted glass for what floats, and sculpted 3D glass for controls, medallions and the ring. The popup and welcome page follow the system's light or dark setting. Injected UI matches whatever page it lands on.

```text
src/styles/tokens.css      colour, glass, type, spacing, shape and motion, and the themes
src/styles/fonts.css       bundled Inter, for devices without San Francisco
src/styles/components.css  shared extension-page components (imports fonts.css)
src/shared/glass-ring.js   draws the 3D ring
src/popup/popup.css        popup layout and controls      (tokens + components)
src/welcome/welcome.css    landing page                   (tokens + components)
src/styles/content.css     injected UI                    (tokens only, system font)
```

`npm run build` bundles each stylesheet with esbuild: tokens and components are inlined, and font files are copied to `dist/fonts/`. Fonts ship inside the extension and never load from the network.

---

## Visual language

| Principle | How |
|---|---|
| The interface has no colour | Surfaces, text, bars and buttons are white, mist and charcoal |
| Colour means something | A status, the freshness ring, a wash on a feature card, an error, or the accent the user picked. The logo keeps its red |
| Mist behind, white in front | The popup is white cards (`.paper-card`) on `canvas-app`. The welcome page is mist cards (`.cloud-card`) on white |
| Frosted glass for what floats | Only the welcome page's bar (`.glass-bar`) and the popup's toast (`.glass-panel`) |
| Sculpted glass for what you touch or read off | See below |
| One filled button per view | "Convert this page", "Try the converter", "Copy". Everything beside it is a light raised capsule |
| Large, calm type | San Francisco on Apple devices, Inter elsewhere. Headings are 600 at most, tracked at -0.03em. Amounts use tabular figures |
| Motion | Presses push in (160ms), the filled button rises a little with light inside it, the ring fills once (520ms). Hover needs a mouse, and chips fade in without moving |

### Depth

Light always comes from the top left. Six building blocks, all made of tokens:

| Block | Tokens | Used for |
|---|---|---|
| Slab: a card with a lit edge and a lip | `slab*` (white), `mist-lift*`, `band-lift` | `.paper-card`, `.cloud-card`, the privacy card, the launcher (`lift-launcher`) |
| Raised: stands up, sinks when pressed | `raised*`, `tile-lift`; `convex*` for a filled one | `.btn`, shop filters, rate tiles, the chosen launcher row |
| Groove: pressed in | `groove`, `groove-deep`, `well` | Switch track, segmented control, currency chips, badges, fields |
| Lens: lies on top | `lens`, `lens-lift`, `knob`, `thumb` | `.medallion` (currency signs, shop icons), the switch's knob, the chosen segment, the ring's hub |
| Bead: a solid colour with light on it | `bead`, `bead-lift` | Accent swatches, status marks |
| Key: a dish in a cap on a lip | `key`, `key-dish`, `key-lift`, `key-down` | `.keycap`, `.kbd` |

**The ring** (`createGlassRing()`, `.glass-ring`) is a glass tube in a groove, in six layers: housing, groove, the light the tube casts, the tube with round ends, its shine, and the hub. It shows one real value: how much of their useful life the exchange rates have left (`freshnessLeft()` in `src/shared/rates.js`), full when just published and empty when stale, amber in the last quarter. In the popup it surrounds the refresh button; on the welcome page its hub shows the age. The words beside it say the same, so it is hidden from screen readers. There is no donut chart, because Convertili has no value that splits into parts.

**The tilt** (`tiltCards()` in `src/welcome/tilt.js`): a `.tilt` card on the welcome page leans up to 3.5° towards a mouse, light follows the pointer, and `.tilt__front` stands out in front. Touch, keyboard and reduced motion leave it still. The popup has none: it is a tool, not a showcase.

The design system keeps mist cards flat. Here they are raised, because the owner asked for more depth.

Chips on shop pages get theirs from light along the edges and a soft shadow. Neither takes any room.

### Status

The words carry the meaning. The mark in front of them helps.

| Mark | `data-tone` | Used for |
|---|---|---|
| Green bead | `success` | Active, ready, fresh rates |
| Empty socket | none | Paused, not active, checking |
| Amber triangle | `warning` | No lira prices found, stale rates, a toast that needs a look |
| Check | `success` on a toast | Something was done |
| `--cv-alert` text | `danger` | Something failed |

The toolbar badge says ON or OFF, in ink or grey.

### Accent

The design system has no accent colour. Convertili offers one as a setting, and starts with none (Graphite): Blue, Green, Purple, Pink and Orange. Red is left out, because it belongs to the logo and to errors.

The colours are the design system's own readable twins of its signals, except orange, whose twin is the error colour. An accent colours conversions, the filled button, the chosen shop filter, the on switch and checked boxes, in the popup, on the welcome page and on shop pages. Text, icons, status marks, focus rings and surfaces keep their colour. `applyAccent()` (`src/content/ui.js`) adds `.convertili-ui--accent-<name>` to an element that has `.convertili-ui`. The choice is stored as `convertili_accent`, and open tabs follow it without redrawing a chip.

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
| Surfaces | `canvas` (welcome page), `canvas-app` (popup), `paper`, `cloud`, `surface`, `charcoal` (the dark band, in both themes), `sky` (behind the hero) |
| Ink | `ink`, `ink-muted`, `ink-muted-on-glass`, `alert`. There is no third grey: make it smaller or leave it out |
| Accent | `accent-{light,dark}` and their `-hover`, `-chip`, `-chip-hover`, `-edge`, `-line`: the only tokens an accent sets. Each theme takes its half as `signal`, `signal-hover` and `chip*` |
| Chips | `chip`, `chip-hover`, `chip-edge`, `chip-line` (border on hover), `chip-sheen`, `chip-lift`. Their text is `signal` |
| Controls | `signal`, `signal-hover`, `on-signal` (filled button, switch), `tint` (quiet button), `selection` (chosen row), `control` (field borders) |
| Signals | `sig-good`, `sig-warn`, `ring-{good,warn}-{high,low}`: status marks and the ring only. `wash-*`: feature cards only |
| Lines | `hairline` (between rows), `edge` (white cards), `underline` (links), `focus`, `focus-halo` |
| Frosted glass | `glass-nav`, `glass-panel`, `glass-blur`, `glass-lift`, `glass-rim` |
| Sculpted glass | `slab*`, `mist-lift*`, `band-lift`, `raised*`, `tile-lift`, `convex*`, `shine`, `groove*`, `well`, `lens*`, `knob*`, `thumb*`, `bead*`, `key*`, `gloss` (filled chip), `sheen` (light in the filled button), `ring-*`, `spec-*` (the ring's shine) |
| Shadows | `lift-float`, `lift-window`, `lift-launcher` |
| Marks | `icon-check`, `icon-warning`: masks |
| Type | `font-sans` (extension pages), `font-system` (injected UI); `font-size-{label,detail,small,row,text,body,amount,metric,lead,card,title,headline}`; weights; line heights; `tracking-*` |
| Spacing | `space-px` (1), `025` (2), `050` (4), `075` (6), `100` (8), `125` (10), `150` (12), `175` (14), `200` (16), `250` (20), `300` (24), `400` (32), `500` (40), `600` (48), `800` (64), `hero`, `section` |
| Corners | `r-{small,row,key,media,toast,card,nav,full}` (6–32px, and a capsule) |
| Motion | `duration-{press,hover,leave,tone,arrive,fill,sheen,spin}`, `ease-{out,sheen,drawer,window}` |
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
| Reduce transparency | Solid paper instead of frosted glass, and no washes |
| More contrast | The same, plus ink for muted text, `control` for every line and a border on mist cards |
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
| Key | `.kbd` (small), `.keycap` on the welcome page (large, sinks while the key is held) |
| Medallion, ring | `.medallion`, `.glass-ring` |
| Segmented control | `.segmented`, `.segmented__option`: a radio label or a tab |
| Fact | `.badge` (a capsule, not clickable) |
| Status | `.status` and `.caption` with `data-tone` |
| Brand | `.brand`, `.brand__mark/__name/__tagline` |
| Button | `.btn` + `--primary`, `--small`, `--block`, `--icon` |
| Check row | `.check-row`, `.check-row__input` |
| Card | `.paper-card`, `.cloud-card` |

### Popup (`popup.css`)

Layout (`.app-*`, `.section` in three white cards), `.switch`, `.ring-button` (refresh), amount field and `.field--compact` (card fee), rate rows and tiles, currency chips (`.chip`, `.chip__remove`) with the searchable picker (`.picker`), accent swatches (`.swatch`), remembered-sites disclosure, toast. Selection always comes from native inputs. Chrome cuts popups off at 600px, so controls are smaller than on the welcome page.

### Welcome page (`welcome.css`)

Floating `.nav` (dark glass over dark surfaces, see `nav-tone.js`), `.hero` on its sky, the `.launcher` (a working converter in the style of a search panel: combobox input, tabs, options with an `↵` key), the `.bento` feature grid with one charcoal card for privacy, the charcoal `.band` with `.keyboard` and its `.keycap`s, `.filters` and `.shop-grid`, and a minimal `.footer`. There are no testimonials or newsletter form: Convertili has neither, and the page does not invent them.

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
5. The interface is **neutral**: only the error colour, signals, washes, the sky and the accents have a hue. Signals paint only status marks and the ring, and each accent sets exactly the accent tokens.
6. Text pairs meet **WCAG AA (4.5:1)** in both themes and with every accent, including translucent tints painted over the background. Control borders and focus rings reach 3:1.
7. Frosted glass is used by the top bar and the toast, and never by injected UI.
8. Extension pages follow the system theme and import `tokens.css` then `components.css`; injected UI imports tokens only.

The end-to-end tests also check rendered colours, both themes, the chip width in a stretching column, sideways overflow, and that the bundled font loads.

---

## Recipes

**Change a colour.** Edit the token in the light block and in both dark blocks, then run `npm test`. The contrast test reports any pair that drops below AA. The toolbar badge colours in `src/background/index.js` copy tokens by hand, because `chrome.action` cannot read CSS; update them too.

**Add an accent.** Add its name to `ACCENTS` in `src/shared/constants.js`, a block to `tokens.css`, a swatch to `popup.html` and an `accent.<name>` string to all four locales. The tests check the contrast and catch anything missing.

**Add a component.** Shared pieces go in `components.css`; page-specific ones in that page's stylesheet. Use tokens, native elements for interaction, and translate every visible string in all four locales (`data-i18n`, `data-i18n-aria-label`, `data-i18n-title` or `data-i18n-placeholder`).

**Inject a new element into pages.** Build it with `createElement`, add `UI_CLASS` to its root, start its rule with `all: initial !important`, mark declarations `!important`, and use `--cv-font-system`. The content runtime then ignores its mutations and excludes its text from price parsing.
