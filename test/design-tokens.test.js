import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/**
 * Guards for the design system (see DESIGN.md): components use tokens only,
 * every token they use exists, and text colour pairs meet WCAG AA.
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
const darkKey = '.convertili-ui.convertili-ui--dark';
const THEMES = {
  light: base,
  dark: { ...base, ...blocks.get(darkKey) },
};
const DEFINED = new Set([...blocks.values()].flatMap((declarations) => Object.keys(declarations)));
const PRIMITIVE = /^--cv-(neutral|green|amber|red|blue|ray)-/;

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
 * @param {string} value `#rrggbb` or `rgba(r, g, b, a)`
 * @returns {[number, number, number, number]}
 */
function rgba(value) {
  if (value.startsWith('#')) return [...value.slice(1).match(/../g).map((part) => parseInt(part, 16)), 1];
  const [r, g, b, a = 1] = value.match(/[\d.]+/g).map(Number);
  return [r, g, b, a];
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

test('tokens define a light base theme and a dark theme that remaps only semantic colours', () => {
  assert.ok(base, 'tokens.css must declare tokens on .convertili-ui');
  const dark = blocks.get(darkKey);
  assert.ok(dark, `tokens.css must declare the dark theme on ${darkKey}`);
  for (const name of Object.keys(dark)) {
    assert.ok(name.startsWith('--cv-color-'), `${name}: themes may only remap semantic colours`);
    assert.ok(name in base, `${name} is themed but has no light default`);
  }
  const semantic = Object.keys(base).filter((name) => name.startsWith('--cv-color-'));
  const unthemed = semantic.filter((name) => !(name in dark));
  assert.deepEqual(unthemed, [], 'every semantic colour has a dark value');
});

test('every theme resolves each semantic colour', () => {
  for (const [themeName, theme] of Object.entries(THEMES)) {
    for (const name of Object.keys(base).filter((key) => key.startsWith('--cv-color-'))) {
      assert.ok(resolve(theme, name), `${themeName}: ${name} does not resolve`);
    }
  }
});

test('text colour pairs meet WCAG AA (4.5:1) in every theme', () => {
  const PAIRS = [
    ['--cv-color-text-strong', '--cv-color-bg'],
    ['--cv-color-text', '--cv-color-bg'],
    ['--cv-color-text', '--cv-color-surface'],
    ['--cv-color-text', '--cv-color-surface-raised'],
    ['--cv-color-text-muted', '--cv-color-bg'],
    ['--cv-color-text-muted', '--cv-color-surface'],
    ['--cv-color-text-muted', '--cv-color-surface-raised'],
    ['--cv-color-text-subtle', '--cv-color-bg'],
    ['--cv-color-text-subtle', '--cv-color-surface'],
    ['--cv-color-text-subtle', '--cv-color-surface-raised'],
    ['--cv-color-on-primary', '--cv-color-primary'],
    ['--cv-color-on-primary', '--cv-color-primary-hover'],
    ['--cv-color-on-brand', '--cv-color-brand'],
    ['--cv-color-on-accent', '--cv-color-accent'],
    ['--cv-color-on-accent', '--cv-color-accent-hover'],
    ['--cv-color-info', '--cv-color-bg'],
    ['--cv-color-accent-text', '--cv-color-surface'],
    ['--cv-color-inverse-text', '--cv-color-inverse-bg'],
    ['--cv-color-warning', '--cv-color-bg'],
    ['--cv-color-danger', '--cv-color-bg'],
    // Conversion chips; translucent tints are painted over the background.
    ['--cv-color-accent-text', '--cv-color-accent-subtle'],
    ['--cv-color-accent-text-hover', '--cv-color-accent-subtle-hover'],
  ];

  for (const [themeName, theme] of Object.entries(THEMES)) {
    const page = resolve(theme, '--cv-color-bg');
    assert.match(page, /^#[0-9a-f]{6}$/i, `${themeName}: --cv-color-bg must be opaque`);
    for (const [fg, bg] of PAIRS) {
      const background = composite(resolve(theme, bg), page);
      const ratio = contrast(composite(resolve(theme, fg), background.map(Math.round).reduce(
        (hex, channel) => hex + channel.toString(16).padStart(2, '0'), '#')), background);
      assert.ok(ratio >= 4.5, `${themeName}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1`);
    }
  }
});

test('components use only tokens that exist and never palette primitives', () => {
  for (const [file, css] of Object.entries(COMPONENTS)) {
    for (const [, name] of css.matchAll(/var\((--cv-[\w-]+)/g)) {
      assert.ok(DEFINED.has(name), `${file} uses undefined token ${name}`);
      assert.doesNotMatch(name, PRIMITIVE, `${file} uses primitive ${name}`);
    }
  }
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
    assert.match(read(`src/${page}.html`), /<html[^>]*class="convertili-ui convertili-ui--dark"/, page);
    const css = COMPONENTS[`src/${page}.css`];
    assert.match(css, /@import '..\/styles\/tokens\.css';\s*@import '..\/styles\/components\.css';/, page);
  }
  assert.match(COMPONENTS['src/styles/content.css'], /@import '.\/tokens\.css';/);
  assert.doesNotMatch(COMPONENTS['src/styles/content.css'], /components\.css/, 'injected UI stays independent');
});
