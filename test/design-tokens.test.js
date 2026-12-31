import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ACCENTS, DEFAULT_ACCENT } from '../src/shared/constants.js';

/**
 * Guards for the design system (see DESIGN.md): components use tokens only,
 * every token they use exists, the interface has no colour of its own, frosted
 * glass stays on what floats, and text colour pairs meet WCAG AA.
 */

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

const TOKENS = stripComments(read('src/styles/tokens.css'));
const COMPONENT_FILES = [
  'src/styles/components.css',
  'src/popup/popup.css',
  'src/welcome/welcome.css',
  'src/styles/content.css',
];
const COMPONENTS = Object.fromEntries(COMPONENT_FILES.map((file) => [file, stripComments(read(file))]));

/**
 * Collect custom-property declarations per block, keyed by the chain of
 * enclosing preludes (for example "@media (prefers-color-scheme: dark) >
 * .convertili-ui.convertili-ui--dark").
 *
 * @param {string} css
 * @returns {Map<string, Record<string, string>>}
 */
function tokenBlocks(css) {
  const blocks = new Map();
  const stack = [];
  let buffer = '';
  for (const char of css) {
    if (char === '{') {
      stack.push(buffer.trim());
      buffer = '';
    } else if (char === '}') {
      const declarations = {};
      for (const match of buffer.matchAll(/(--cv-[\w-]+)\s*:\s*([^;]+);?/g)) {
        declarations[match[1]] = match[2].trim().replace(/\s+/g, ' ');
      }
      if (Object.keys(declarations).length > 0) blocks.set(stack.join(' > '), declarations);
      stack.pop();
      buffer = '';
    } else {
      buffer += char;
    }
  }
  return blocks;
}

const blocks = tokenBlocks(TOKENS);
const base = blocks.get('.convertili-ui');
const dark = blocks.get('.convertili-ui.convertili-ui--dark');
const auto = blocks.get('@media (prefers-color-scheme: dark) > .convertili-ui.convertili-ui--auto');
const accent = (name) => blocks.get(`.convertili-ui.convertili-ui--accent-${name}`) ?? {};
// Light and dark, each with every accent the popup offers.
const THEMES = Object.fromEntries(ACCENTS.flatMap((name) => [
  [`light ${name}`, { ...base, ...accent(name) }],
  [`dark ${name}`, { ...base, ...dark, ...accent(name) }],
]));
const DEFINED = new Set([...blocks.values()].flatMap((declarations) => Object.keys(declarations)));

/** @param {Record<string, string>} theme @param {string} name */
function resolve(theme, name) {
  let value = theme[name];
  for (let depth = 0; value?.startsWith('var('); depth += 1) {
    assert.ok(depth < 10, `${name} has a circular reference`);
    value = theme[value.match(/^var\((--cv-[\w-]+)\)$/)?.[1]];
  }
  return value;
}

/**
 * @param {string} value `#rrggbb` or `#rrggbbaa`
 * @returns {[number, number, number, number]}
 */
function rgba(value) {
  assert.match(value, /^#(?:[0-9a-f]{2}){3,4}$/, `${value} is not a hex colour`);
  const [r, g, b, a = 255] = value.slice(1).match(/../g).map((part) => parseInt(part, 16));
  return [r, g, b, a / 255];
}

/** Paint a possibly translucent colour over an opaque one. */
function composite(top, below) {
  const [r, g, b, a] = rgba(top);
  const base = rgba(below);
  return [r, g, b].map((channel, index) => channel * a + base[index] * (1 - a));
}

/** @param {number[]} rgb */
function luminance(rgb) {
  const [r, g, b] = rgb.map((c) => c / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** @param {number[]} a @param {number[]} b */
function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** @param {Record<string, string>} theme @param {string} fg @param {string[]} layers back to front */
function ratio(theme, fg, layers) {
  const hex = (rgb) => rgb.map(Math.round).reduce((out, part) => out + part.toString(16).padStart(2, '0'), '#');
  const below = layers.reduce((under, name) => {
    const colour = resolve(theme, name);
    return hex(under ? composite(colour, under) : rgba(colour).slice(0, 3));
  }, '');
  return contrast(composite(resolve(theme, fg), below), rgba(below).slice(0, 3));
}

test('the dark theme gives new values to existing tokens, and "auto" repeats it exactly', () => {
  assert.ok(base, 'tokens.css must declare tokens on .convertili-ui');
  assert.ok(dark, 'tokens.css must declare the dark theme');
  for (const name of Object.keys(dark)) assert.ok(name in base, `${name} is dark only`);
  assert.deepEqual(auto, dark, 'the system-setting block must match .convertili-ui--dark');
  // Everything that holds a colour changes with the theme, except an accent,
  const coloured = Object.keys(base).filter((name) => /#[0-9a-f]{3,8}\b/i.test(base[name]));
  // or a value that is the same light or colour in both.
  const SHARED = /^--cv-(?:accent-|charcoal|bead$|wash-mint|sig-good|ring-(?:good|warn)-|spec-)/;
  assert.deepEqual(coloured.filter((name) => !(name in dark) && !SHARED.test(name)), []);
});

test('the interface is white, mist and charcoal: colour is only a signal, a wash, the sky or an error', () => {
  const COLOURED = /^--cv-(?:alert|marked|sky|sig-|wash-|ring-(?:good|warn)-)/;
  for (const [themeName, theme] of Object.entries({ light: base, dark: { ...base, ...dark } })) {
    for (const [name, value] of Object.entries(theme)) {
      if (COLOURED.test(name)) continue;
      for (const [, digits] of value.matchAll(/#([0-9a-f]{6})(?:[0-9a-f]{2})?\b/gi)) {
        const parts = digits.match(/../g).map((part) => parseInt(part, 16));
        assert.ok(Math.max(...parts) - Math.min(...parts) <= 36, `${themeName}: ${name} is not a neutral`);
      }
    }
  }
  // Signals mark a status or fill a ring. They never paint a control or a surface.
  for (const [file, css] of Object.entries(COMPONENTS)) {
    for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!/var\(--cv-(?:sig|ring-(?:good|warn))-/.test(body)) continue;
      assert.match(selector, /\.(?:status|caption|glass-ring)/, `${file}: ${selector.trim()} uses a signal colour`);
    }
  }
});

test('every accent the popup offers has its colours, a swatch and nothing more', () => {
  const names = Object.keys(base).filter((name) => name.startsWith('--cv-accent-'));
  for (const name of ACCENTS.filter((item) => item !== DEFAULT_ACCENT)) {
    assert.deepEqual(Object.keys(accent(name)), names, `${name} sets exactly the accent tokens`);
  }
  const swatches = [...read('src/popup/popup.html').matchAll(/<input[^>]*name="accent" value="(\w+)"/g)];
  assert.deepEqual(swatches.map(([, value]) => value), [...ACCENTS]);
});

test('text meets WCAG AA (4.5:1) and control borders 3:1 in every theme', () => {
  const surfaces = ['--cv-canvas', '--cv-canvas-app', '--cv-paper', '--cv-surface', '--cv-cloud'];
  const TEXT = [
    ...surfaces.flatMap((surface) => ['--cv-ink', '--cv-ink-muted', '--cv-alert'].map((ink) => [ink, [surface]])),
    ['--cv-on-signal', ['--cv-signal']],
    ['--cv-on-signal', ['--cv-signal-hover']],
    ['--cv-signal', ['--cv-chip']],
    ['--cv-signal', ['--cv-chip-hover']],
    // Quiet buttons, keys and the chosen row or tab.
    ['--cv-ink', ['--cv-paper', '--cv-selection']],
    ['--cv-ink-muted', ['--cv-paper', '--cv-selection']],
    ['--cv-ink', ['--cv-canvas', '--cv-selection']],
    ['--cv-ink-muted', ['--cv-canvas', '--cv-tint']],
    ['--cv-ink-muted', ['--cv-paper', '--cv-tint']],
    ['--cv-ink-muted', ['--cv-surface', '--cv-tint']],
    ['--cv-ink', ['--cv-paper', '--cv-selection', '--cv-tint']],
    ['--cv-ink', ['--cv-cloud', '--cv-tint']],
    ['--cv-ink', ['--cv-thumb']],
  ];
  const BORDERS = [
    ['--cv-control', ['--cv-paper']],
    ['--cv-control', ['--cv-surface']],
    ['--cv-signal', ['--cv-paper']],
    ['--cv-focus', ['--cv-paper']],
    ['--cv-focus', ['--cv-canvas']],
    ['--cv-focus', ['--cv-surface']],
    ['--cv-focus', ['--cv-cloud']],
    ['--cv-sig-warn', ['--cv-paper']],
  ];
  for (const [themeName, theme] of Object.entries(THEMES)) {
    for (const [minimum, pairs] of [[4.5, TEXT], [3, BORDERS]]) {
      for (const [fg, layers] of pairs) {
        const value = ratio(theme, fg, layers);
        assert.ok(value >= minimum, `${themeName}: ${fg} on ${layers.join(' + ')} is ${value.toFixed(2)}:1`);
      }
    }
  }
});

test('text stays readable on raised surfaces, from their lit edge to their lip', () => {
  const stops = (value) => [...value.matchAll(/#(?:[0-9a-f]{2}){3,4}\b/g)].map(([colour]) => colour);
  for (const [themeName, theme] of Object.entries(THEMES)) {
    for (const surface of ['--cv-raised', '--cv-raised-hover', '--cv-slab', '--cv-key', '--cv-key-dish', '--cv-lens']) {
      // A lens only ever holds a sign or an icon in ink.
      const inks = surface === '--cv-lens' ? ['--cv-ink'] : ['--cv-ink', '--cv-ink-muted'];
      for (const colour of stops(theme[surface])) {
        for (const ink of inks) {
          const value = contrast(rgba(resolve(theme, ink)).slice(0, 3), rgba(colour).slice(0, 3));
          assert.ok(value >= 4.5, `${themeName}: ${ink} on ${colour} of ${surface} is ${value.toFixed(2)}:1`);
        }
      }
    }
    // A filled button's words sit in its middle third, away from both edges.
    for (const signal of ['--cv-signal', '--cv-signal-hover']) {
      for (const colour of stops(theme['--cv-convex']).slice(1, -1)) {
        const below = composite(colour, resolve(theme, signal));
        const value = contrast(rgba(resolve(theme, '--cv-on-signal')).slice(0, 3), below);
        assert.ok(value >= 4.5, `${themeName}: button text over ${colour} on ${signal} is ${value.toFixed(2)}:1`);
      }
    }
  }
});

test('components use only tokens that exist', () => {
  for (const [file, css] of Object.entries(COMPONENTS)) {
    for (const [, name] of css.matchAll(/var\((--cv-[\w-]+)/g)) {
      assert.ok(DEFINED.has(name), `${file} uses undefined token ${name}`);
    }
  }
});

test('people who ask for solid surfaces, more contrast or less motion get them', () => {
  const solid = [...blocks].find(([key]) => key.includes('prefers-reduced-transparency'));
  assert.match(solid[0], /prefers-contrast: more/);
  for (const name of ['--cv-glass-nav', '--cv-glass-panel', '--cv-ring-housing']) assert.equal(solid[1][name], 'var(--cv-paper)');
  for (const name of ['--cv-glass-blur', '--cv-glass-lift']) assert.equal(solid[1][name], 'none');
  for (const file of ['src/styles/components.css', 'src/styles/content.css']) {
    assert.match(COMPONENTS[file], /@media \(prefers-reduced-motion: reduce\)/, file);
    assert.match(COMPONENTS[file], /@media \(forced-colors: active\)/, file);
  }
});

test('frosted glass stays on what floats, and never on injected UI', () => {
  const uses = Object.entries(COMPONENTS).flatMap(([file, css]) =>
    [...css.matchAll(/backdrop-filter:\s*var/g)].map(() => file));
  assert.deepEqual(uses, ['src/styles/components.css', 'src/styles/components.css'], 'the bar and the panel');
  const classes = (page) => [...read(page).matchAll(/class="([^"]*\bglass-[^"]*)"/g)].map(([, value]) => value.split(' ')[0]);
  assert.deepEqual(classes('src/popup/popup.html'), ['toast']);
  assert.deepEqual(classes('src/welcome/welcome.html'), ['nav']);
});

test('components contain no raw colours', () => {
  for (const [file, css] of Object.entries(COMPONENTS)) {
    const raw = css.match(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/gi);
    assert.equal(raw, null, `${file} has raw colours: ${raw}`);
  }
});

test('components take spacing, type, shape and motion from the scales', () => {
  const SCALED = /^(?:padding|margin|gap|row-gap|column-gap|font-size|font-weight|font-family|line-height|letter-spacing|border-radius|z-index|transition|animation)(?:-(?:top|right|bottom|left|inline|block|inline-start|inline-end))?$/;
  for (const [file, css] of Object.entries(COMPONENTS)) {
    for (const [, property, value] of css.matchAll(/(?:^|[{;\s])([a-z-]+)\s*:\s*([^;{}]+)/g)) {
      if (!SCALED.test(property) || property.startsWith('--')) continue;
      // Allowed: 0 and numbers inside var()/calc() multipliers such as -1.
      const literals = (
        value
          .replace(/var\(--cv-[\w-]+\)/g, '')
          .match(/(?<![\w-])\d*\.?\d+(?:px|r?em|%|m?s)?(?![\w-])/g) ?? []
      ).filter((number) => !/^0+(?:\.0+)?$/.test(number));
      assert.deepEqual(
        literals,
        [],
        `${file}: "${property}: ${value.trim()}" should use a --cv-* token`,
      );
    }
  }
});

test('extension pages and injected UI opt into the token scope', () => {
  for (const page of ['popup/popup', 'welcome/welcome']) {
    assert.match(read(`src/${page}.html`), /<html[^>]*class="convertili-ui convertili-ui--auto"/, page);
    assert.match(read(`src/${page}.html`), /<meta name="color-scheme" content="light dark">/, page);
    const css = COMPONENTS[`src/${page}.css`];
    assert.match(css, /@import '..\/styles\/tokens\.css';\s*@import '..\/styles\/components\.css';/, page);
  }
  assert.match(COMPONENTS['src/styles/content.css'], /@import '.\/tokens\.css';/);
  assert.doesNotMatch(COMPONENTS['src/styles/content.css'], /components\.css/, 'injected UI stays independent');
});
