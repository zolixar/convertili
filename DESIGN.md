# Design system

One look, **Cloudlight**, for the popup, the welcome page and the conversions on shop pages: white, mist blue and charcoal, with frosted glass for what floats and sculpted 3D glass for controls.

| File | Holds |
|---|---|
| `src/styles/tokens.css` | Every colour, size, shadow and duration, for light and dark |
| `src/styles/components.css` | Shared parts of the popup and welcome page |
| `src/popup/popup.css`, `src/welcome/welcome.css` | Each page's own layout |
| `src/styles/content.css` | Conversions and the panel on shop pages |
| `src/shared/glass-ring.js` | The 3D ring |

## Principles

- **The interface has no colour.** Colour means something: a status, the freshness ring, a wash on a feature card, an error, or the accent the user picked. The logo keeps its red.
- **One filled button per view.** Everything beside it is a light raised capsule.
- **Frosted glass only for what floats**: the welcome page's bar and the popup's toast.
- **Words carry the meaning.** Marks and colours only help.
- **Calm type.** San Francisco on Apple devices, Inter elsewhere, never heavier than 600.
- **Motion has a reason.** Presses push in, hover needs a mouse, and conversions fade in without moving.

## Depth

Light comes from the top left. Six building blocks:

| Block | Tokens | Used for |
|---|---|---|
| Slab | `slab*`, `mist-lift*`, `band-lift` | Cards |
| Raised | `raised*`, `tile-lift`, `convex*` (filled) | Buttons, filters, rate tiles, the chosen row |
| Groove | `groove*`, `well` | Switch, segmented control, fields, badges |
| Lens | `lens*`, `knob*`, `thumb*` | Currency signs, shop icons, the switch's knob |
| Bead | `bead*` | Accent colours, status marks |
| Key | `key*` | Shortcut keys |

**The ring** shows how long the rates stay fresh: full when just published, empty when stale, amber in the last quarter. It repeats what the words beside it say, so screen readers skip it.

**The tilt**: cards on the welcome page lean up to 3.5° towards a mouse. They stay still for touch, keyboard and reduced motion.

## Status

Set with `data-tone`, always next to words.

| Mark | Tone | Means |
|---|---|---|
| Green bead | `success` | Active, fresh |
| Empty socket | none | Off, checking |
| Amber triangle | `warning` | Needs a look |
| Check | `success` on a toast | Done |
| Coloured text | `danger` | Failed |

## Themes

Tokens live on `.convertili-ui`, never `:root`, so they cannot leak into a shop's page.

- **Light** is the base.
- **Dark** (`.convertili-ui--dark`) is for conversions on dark pages.
- **Auto** (`.convertili-ui--auto`) is for the popup and welcome page. It follows the system. It repeats the dark values, because CSS cannot share them across a media query.

People who ask for less transparency, more contrast, less motion or forced colours get solid surfaces, clear borders and no travel.

## Accent

Graphite by default, or blue, green, purple, pink or orange. Red is left out: it belongs to the logo. An accent colours conversions, filled buttons, the switch and checked boxes. It reaches them through `--cv-signal*` and `--cv-chip*`.

## On shop pages

- **A conversion's margin, padding, border, font size and line height are part of the shop's layout.** Check live pages before changing them. That is also why it is about 20px high and not a 44px touch target.
- Conversions are opaque, so they read on any background, and never stretch.
- Each injected element carries `UI_CLASS`, starts with `all: initial`, marks its styles `!important` and uses the system font.

## Rules the tests check

1. No raw colours, and only tokens that exist.
2. Spacing, type, corners and motion come from tokens.
3. Every colour has a light and a dark value.
4. Text reaches 4.5:1 and control borders 3:1, in both themes and with every accent.
5. Signal colours stay on status marks and the ring.
6. Frosted glass stays on the bar and the toast.

## How to

- **Change a colour**: edit the light block and both dark blocks in `tokens.css`, then run `npm test`. The toolbar badge colours in `src/background/index.js` are copies, so change them too. Shares of a colour are written out, because `color-mix()` needs Chrome 111.
- **Add an accent**: add it to `ACCENTS` in `src/shared/constants.js`, to `tokens.css`, to `popup.html` and to all four languages.
- **Change the logo**: edit `logo.svg` and `logo-small.svg` in `src/icons/`, then run `npm run icons`.
