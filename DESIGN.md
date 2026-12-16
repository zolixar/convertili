# Convertili design system

Convertili has two surfaces: the toolbar **popup**, and the **injected UI**
it adds to shop pages (conversion chips and the JSON-LD product panel). Both
use one set of design tokens, so a colour or spacing change made once applies
to both.

```text
src/styles/tokens.css    tokens: primitives, scales, semantic colours, themes
src/popup/popup.css      popup components        (@import '../styles/tokens.css')
src/styles/content.css   injected components     (@import './tokens.css')
```

`npm run build` bundles each stylesheet with esbuild, so the shipped
`popup.css` and `styles.css` contain the tokens inline and no `@import`.

---

## Tokens

All tokens use the `--cv-` prefix. They are grouped in two layers.

### 1. Primitives

Raw values. **Only `tokens.css` may use palette primitives.**

| Group | Tokens | Notes |
|---|---|---|
| Palette | `--cv-neutral-{0…950}`, `--cv-green-{50…950}`, `--cv-amber-{400,700}`, `--cv-red-{400,700}` | Add a step only when a semantic token needs it |
| Spacing | `--cv-space-px` (1px), `025` (2), `050` (4), `075` (6), `100` (8), `125` (10), `150` (12), `175` (14), `200` (16), `300` (24) | `100` = 8px |
| Type | `--cv-font-sans`, `--cv-font-mono`, `--cv-font-size-{2xs,xs,sm,md,lg,xl,2xl}` (10–20px), `--cv-font-weight-{regular,medium,semibold,bold}`, `--cv-line-height-{none,tight,base}`, `--cv-letter-spacing-{tight,normal}` | |
| Shape | `--cv-radius-{xs,sm,md,lg,xl,full}`, `--cv-border-width`, `--cv-focus-width`, `--cv-focus-offset` | |
| Elevation | `--cv-shadow-{xs,sm,md,lg}` | |
| Motion | `--cv-duration-{fast,base,spin}`, `--cv-ease-{standard,out}` | Reduced motion is honoured in both surfaces |
| Stacking | `--cv-z-toast`, `--cv-z-overlay` | |

### 2. Semantic colours

What a colour is *for*. Components use these, never primitives, and themes
remap only these.

| Token | Use |
|---|---|
| `--cv-color-bg`, `--cv-color-surface` | Page background; filled controls, tiles, hover fills |
| `--cv-color-border`, `--cv-color-border-strong` | Dividers and outlines; switch track, key caps |
| `--cv-color-text`, `-text-muted`, `-text-subtle` | Primary, secondary and tertiary text |
| `--cv-color-accent`, `-accent-hover`, `-on-accent` | Brand green fills and the text on them |
| `--cv-color-accent-subtle(-hover)`, `-accent-border(-hover)`, `-accent-text(-hover)` | Tinted accent surfaces such as conversion chips and selected chips |
| `--cv-color-success`, `-warning`, `-danger` | Status colours (dots, captions) |
| `--cv-color-inverse-bg`, `-inverse-text` | Toasts |
| `--cv-color-knob`, `--cv-color-focus` | Switch thumb; focus ring |

Composite tokens: `--cv-focus-ring` (use as `outline`) and
`--cv-transition-colors` (background, border and text colour transitions).

---

## Themes and scope

Tokens are declared on **`.convertili-ui`**, not `:root`, so the variables
never leak into a host page.

- The popup's `<html>` has `class="convertili-ui convertili-ui--adaptive"`.
  `--adaptive` follows `prefers-color-scheme`, so the popup is light or dark.
- Every root element Convertili injects into a page has `convertili-ui`
  (`UI_CLASS` in `src/content/ui.js`). Injected UI stays **light**, because
  most shops are light and we cannot read the host page's theme.
- `prefers-contrast: more` strengthens borders and secondary text in both
  themes. `forced-colors: active` switches injected UI to system colours.

`all: initial` on injected roots resets host styles but keeps custom
properties, so tokens still reach injected elements. Injected declarations
are `!important` so host stylesheets cannot override them.

---

## Components

### Popup

Class names follow BEM: `.block`, `.block__element`, `.block--modifier`.
Transient state uses `is-*` classes (`is-loading`, `is-visible`).

| Component | Classes | Notes |
|---|---|---|
| Layout | `.app-header`, `.app-actions`, `.app-main`, `.app-footer`, `.section`, `.section--row`, `.section__head/__title/__label` | |
| Brand | `.brand`, `.brand__mark/__name/__tagline` | |
| Switch | `.switch`, `.switch__input/__track/__thumb` | Native checkbox with `role="switch"` |
| Button | `.btn` + `.btn--primary`, `.btn--ghost`, `.btn--icon`, `.btn--block` | |
| Field | `.field`, `.field__prefix/__input/__hint` | |
| Rates | `.rate-list` (`<dl>`), `.rate-row`, `.rate-tiles`, `.quick-results` | Tiles fill one row per group, for any number of currencies |
| Chip | `.chip-group`, `.chip`, `.chip__symbol` | Native checkbox; selected styling comes from `:has(input:checked)` |
| Segmented | `.segmented`, `.segmented__option` | Native radios; selected styling comes from `:has(input:checked)` |
| Feedback | `.toast`, `.status-dot`, `.caption`, `.notice`, `.kbd` | |
| Utilities | `.visually-hidden`, `.truncate` | |

Selected state comes from the native inputs, so JavaScript only sets
`input.checked` and does not toggle classes.

### Tone

Status colour comes from a `data-tone` attribute (`success`, `warning` or
`danger`), not from separate classes. `[data-tone]` sets a private `--_tone`
variable that a component reads:

```html
<span class="status-dot" data-tone="success">Active on Trendyol</span>
<span class="caption" data-tone="warning">Updated 2 days ago · stale</span>
```

In JavaScript, call `setTone(element, tone)` in `popup.js`. To add a tone, add
a semantic colour and one `[data-tone='…']` rule.

### Injected UI

| Component | Classes |
|---|---|
| Conversion chip | `.convertili-conversion`, `--compact`, `--copied`, `--linked`; `convertili-slot` is its invisible sizing twin |
| Linked-button layer | `.convertili-layer` |
| JSON-LD panel | `.convertili-jsonld-panel` and its `-header/-title/-close/-name/-original/-values/-copy` parts |
| Live region | `.convertili-sr-only` |

Injected class names keep the long `convertili-` prefix to avoid collisions
with host pages.

---

## Rules (enforced by `test/design-tokens.test.js`)

1. Component CSS contains **no raw colours** (`#hex`, `rgb()`, `hsl()`).
   Forced-colours system keywords are allowed.
2. Component CSS uses **only tokens that exist** and **no palette
   primitives**.
3. `padding`, `margin`, `gap`, `font-*`, `line-height`, `letter-spacing`,
   `border-radius`, `z-index`, `transition` and `animation` take their values
   from tokens. `0` is allowed. Sizes of individual components (`width`,
   `height`) may be literal.
4. The dark theme only remaps semantic colours, and every one has a light
   default.
5. Text pairs meet **WCAG AA (4.5:1)** in both themes: text, muted and
   subtle text on the background and on surfaces; text on accent fills; toast
   text; warning and danger; and chip text on its tint (light).

---

## Recipes

**Change the brand colour.** Edit the `--cv-green-*` primitives, or point
`--cv-color-accent*` at another palette. Run `npm test`; the contrast test
reports any pair that drops below AA. The toolbar badge colours in
`src/background/index.js` mirror tokens, because `chrome.action` cannot read
CSS; update them too.

**Add a popup component.**

1. Add a BEM block to `popup.css` that uses semantic tokens and scales only.
2. Use native elements for interaction, and `:has(input:checked)` for state.
3. Add the visible strings to every locale and mark them in HTML with
   `data-i18n`, `data-i18n-aria-label` or `data-i18n-title`.
4. Run `npm test`.

**Add a token.** Add a primitive only when a semantic token needs it. Add
the semantic token to the light block and, for colours, to the dark adaptive
block. If it is used as text, add its pair to the contrast test.

**Inject a new element into pages.** Create it with `createElement` from
`src/shared/dom.js`, add `UI_CLASS` to its root, start its rule with
`all: initial !important`, and mark every declaration `!important`. The
content runtime then ignores its mutations, and `priceText` excludes its
text from price parsing.
