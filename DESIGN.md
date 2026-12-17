# Convertili design system

Convertili has three surfaces:

- the toolbar **popup**,
- the **welcome page**, a landing page opened once after install,
- the **injected UI** it adds to shop pages: conversion chips and the floating product/selection panel.

All three share one set of design tokens. The extension's own pages follow a **Raycast-inspired** direction: dark, minimal, precise and keyboard-first. Injected UI matches whatever page it lands on.

```text
src/styles/tokens.css      primitives, scales, semantic colours, themes
src/styles/fonts.css       bundled Inter (UI) and Geist Mono (numbers, shortcuts)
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
| The dark void is the stage | Canvas `#07080A` with a cold undertone, never a bright section background |
| Depth without mud | A 1px hairline (`rgba(255,255,255,.08)`) plus an inset top highlight (`inset 0 1px 0 rgba(255,255,255,.06)`): `--cv-shadow-raised` |
| Light, sparingly | Soft brand-red and info-blue glows behind featured UI (`--cv-color-glow-*`, 8–15% opacity) |
| Glass for floating chrome | `backdrop-filter: blur(12px)` on the sticky nav and toasts (`.glass`) |
| Tactile shortcuts | Keycaps with a `#121212 → #0D0D0D` gradient, top highlight and a `0 2px 0 #000` bevel (`.kbd`, `.keycap`) |
| One primary action | Light grey `#E6E6E6` button with charcoal `#2F3031` text; everything else is ghost or hairline |
| Type | Inter for UI, Geist Mono for amounts, codes and shortcuts; tight tracking on headings |
| Radius | 8px for buttons and inputs, 20px for cards, pills (9999px) for badges and tags |
| Motion | 150ms ease on hover and focus; nothing animates when reduced motion is on |

Accents are used only for status and the brand: red `#FF6363` (brand mark, glows, danger), blue `#56C2FF` (focus, info), green `#59D499` (success, conversions, the on switch), yellow `#FFC531` (warning).

**One deliberate deviation:** the reference palette's caption grey `#6A6B6C` is 3.75:1 on the canvas, below WCAG AA. Small text uses `#858687` (5.2:1 or better on every surface); `#6A6B6C` is kept for non-text details.

### Logo

The mark is an app tile in the same language: a glossy red gradient
(`#FF7B72` → `#FF5257` → `#B3172F`), an inset top rim highlight, and a
geometric Lira sign drawn as round-capped strokes (no font, so it renders the
same everywhere).

| File | Use |
|---|---|
| `src/icons/logo.svg` | Master artwork, 48px and up: store icon, welcome hero, README |
| `src/icons/logo-small.svg` | 16–32px: heavier strokes, no shadow; toolbar, popup and nav marks |
| `src/icons/icon{16,32,48,128}.png` | Rendered by `npm run icons`; used by the manifest and as favicons |

In the extension, the logo appears as `.brand__mark` (30px with a soft brand
glow) and `.hero__logo` on the welcome page. Edit the SVGs, then run
`npm run icons` and commit the PNGs.

---

## Tokens

All tokens use the `--cv-` prefix, in two layers.

### 1. Primitives

Raw values. **Only `tokens.css` may use them.**

| Group | Tokens |
|---|---|
| Light palette | `--cv-neutral-*`, `--cv-green-*`, `--cv-amber-700`, `--cv-red-*`, `--cv-blue-700` |
| Dark palette | `--cv-ray-canvas`, `-surface`, `-fill`, `-border`, `-white`, `-text`, `-secondary`, `-muted`, `-faint`, `-button(-hover)`, `-button-ink`, `-red`, `-blue`, `-green(-light)`, `-yellow`, `-keycap-top/bottom`, `-black` |
| Spacing | `--cv-space-px` (1), `025` (2), `050` (4), `075` (6), `100` (8), `125` (10), `150` (12), `175` (14), `200` (16), `250` (20), `300` (24), `400` (32), `500` (40), `600` (48), `800` (64), `1200` (96) |
| Type | `--cv-font-sans` (Inter), `--cv-font-mono` (Geist Mono), `--cv-font-system` (injected UI); sizes `2xs`–`5xl` (10–56px); weights; line heights `none/display/tight/base/relaxed`; letter spacing `display/heading/tight/normal` |
| Shape | `--cv-radius-{xs,sm,md,lg,xl,2xl,full}` (4–20px, pill), border and focus widths |
| Elevation | `--cv-shadow-{xs,sm,md,lg,overlay}`, `--cv-blur-glass` |
| Motion | `--cv-duration-{fast,base,spin}`, `--cv-ease-{standard,out}` |
| Stacking | `--cv-z-{raised,sticky,toast,overlay}` |

### 2. Semantic colours

Components use only these. Each has a light value and a dark value.

| Token | Use |
|---|---|
| `bg`, `surface`, `surface-raised` | Canvas; cards, tiles and fields; fills, hover and selected states |
| `border`, `border-strong` | Hairlines; emphasized outlines |
| `text-strong`, `text`, `text-muted`, `text-subtle` | Headings; body; secondary; captions |
| `primary`, `primary-hover`, `on-primary` | The primary button |
| `brand`, `on-brand` | Brand mark |
| `accent(-hover)`, `on-accent`, `accent-subtle/border/text(-hover)` | Conversions, the on switch, selected markers |
| `info`, `success`, `warning`, `danger` | Focus, links and status |
| `inverse-bg`, `inverse-text`, `glass`, `knob`, `keycap-top/bottom`, `highlight`, `bevel` | Floating surfaces and physical details |
| `focus`, `focus-glow`, `glow-brand`, `glow-info` | Focus ring and ambient glows |

Composite tokens: `--cv-focus-ring` (outline), `--cv-shadow-focus-glow`, `--cv-shadow-highlight`, `--cv-shadow-raised`, `--cv-shadow-keycap`, `--cv-transition-colors`.

---

## Themes and scope

Tokens are declared on **`.convertili-ui`**, never `:root`, so they never leak into a host page.

- **Light** (base): injected chips and panel on light shop pages.
- **Dark** (`.convertili-ui--dark`): the popup and welcome page always use it (`<html class="convertili-ui convertili-ui--dark">`). Injected UI gets the class when `isDarkSurface()` (`src/content/theme.js`) finds a dark background behind the price.
- `prefers-contrast: more` strengthens borders and secondary text in both themes. `forced-colors: active` switches injected UI to system colours.

Injected roots reset host styles with `all: initial`, which keeps custom properties, and mark every declaration `!important`. They use the system font, never the bundled fonts.

---

## Components

### Shared (`components.css`)

| Component | Classes |
|---|---|
| Base | box sizing, `[hidden]`, body type, links (`#9C9C9D` → white on hover), focus ring |
| Utilities | `.visually-hidden`, `.truncate`, `.mono`, `.glass`, `.panel` |
| Type | `.heading`, `.caption`, `.notice` |
| Keycap | `.kbd` (small), `.keycap` on the welcome page (large, presses while the key is held) |
| Badge | `.badge` (pill) |
| Tone | `[data-tone="success|warning|danger|info"]` sets `--_tone` for `.caption` and `.status-dot` |
| Brand | `.brand`, `.brand__mark/__name/__tagline` |
| Button | `.btn` + `--primary`, `--secondary`, `--ghost`, `--pill`, `--block`, `--icon`, `--sm` |
| Check row | `.check-row`, `.check-row__input` |

### Popup (`popup.css`)

Layout (`.app-*`, `.section`), switch, amount field and `.field--compact` (card fee), rate rows and tiles, currency chips (`.chip--selected`, `.chip__remove`) with the searchable picker (`.picker`), segmented control, remembered-sites disclosure, glass toast. Selection always comes from native inputs.

### Welcome page (`welcome.css`)

Sticky glass `.nav`, `.hero` with a diagonal glow and `.command-pill`, the `.launcher` (a working converter in command-bar style: combobox input, tabs, options with `↵` keycaps), the `.bento` feature grid, `.keyboard` with `.keycap`s, `.filters` and `.shop-grid`, and a minimal `.footer`. There are no testimonials or newsletter form: Convertili has neither, and the page does not invent them.

### Injected UI (`content.css`)

| Component | Classes |
|---|---|
| Conversion chip | `.convertili-conversion`, `--compact`, `--copied`, `--linked`; `convertili-slot` is its invisible sizing twin |
| Layer | `.convertili-layer` for buttons of prices inside links |
| Panel | `.convertili-jsonld-panel` (product price, right-click result, messages) |
| Live region | `.convertili-sr-only` |

Chips use `width: fit-content` so they never stretch in a host's flex column or grid cell.

---

## Rules (enforced by `test/design-tokens.test.js`)

1. Component CSS has **no raw colours**. Forced-colours system keywords are allowed.
2. Component CSS uses **only tokens that exist** and **no palette primitives**.
3. Spacing, type, radius, z-index, transitions and animations use tokens (`0` allowed). Component-specific `width`/`height` may be literal.
4. The dark theme remaps only semantic colours, and every semantic colour has both values.
5. Text pairs meet **WCAG AA (4.5:1)** in both themes, including translucent tints painted over the background.
6. Extension pages are dark and import `tokens.css` then `components.css`; injected UI imports tokens only.

The end-to-end tests also check rendered colours, the chip width in a stretching column, and that the bundled fonts load.

---

## Recipes

**Change a colour.** Edit the primitive or point the semantic token elsewhere, then run `npm test`. The contrast test reports any pair that drops below AA. The toolbar badge colours in `src/background/index.js` copy tokens by hand, because `chrome.action` cannot read CSS; update them too.

**Add a component.** Shared pieces go in `components.css`; page-specific ones in that page's stylesheet. Use semantic tokens and scales, native elements for interaction, and translate every visible string in all four locales (`data-i18n`, `data-i18n-aria-label`, `data-i18n-title` or `data-i18n-placeholder`).

**Add a token.** Add a primitive only when a semantic token needs it. Give semantic colours a light and a dark value; if a token is used for text, add its pair to the contrast test.

**Inject a new element into pages.** Build it with `createElement`, add `UI_CLASS` to its root, start its rule with `all: initial !important`, mark declarations `!important`, and use `--cv-font-system`. The content runtime then ignores its mutations and excludes its text from price parsing.
