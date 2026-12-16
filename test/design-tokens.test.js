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
const COMPONENTS = {
  'src/popup/popup.css': stripComments(read('src/popup/popup.css')),
  'src/styles/content.css': stripComments(read('src/styles/content.css')),
};

/**
 * Collect custom-property declarations per block, keyed by the chain of
 * enclosing preludes (for example "@media (prefers-color-scheme: dark) >
 * .convertili-ui--adaptive").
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
const darkKey = [...blocks.keys()].find(
  (key) => key.includes('prefers-color-scheme: dark') && !key.includes('prefers-contrast'),
);
const THEMES = {
  light: base,
  dark: { ...base, ...blocks.get(darkKey) },
};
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

/** @param {string} hex */
function luminance(hex) {
  const channels = hex.slice(1).match(/../g).map((part) => parseInt(part, 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** @param {string} a @param {string} b */
function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

test('tokens define a light base theme and a dark adaptive theme', () => {
  assert.ok(base, 'tokens.css must declare tokens on .convertili-ui');
  assert.ok(darkKey?.includes('.convertili-ui--adaptive'), 'dark theme must target .convertili-ui--adaptive');
  for (const name of Object.keys(blocks.get(darkKey))) {
    assert.ok(name.startsWith('--cv-color-'), `${name}: themes may only remap semantic colours`);
    assert.ok(name in base, `${name} is themed but has no light default`);
  }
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
    ['--cv-color-text', '--cv-color-bg'],
    ['--cv-color-text', '--cv-color-surface'],
    ['--cv-color-text-muted', '--cv-color-bg'],
    ['--cv-color-text-muted', '--cv-color-surface'],
    ['--cv-color-text-subtle', '--cv-color-bg'],
    ['--cv-color-text-subtle', '--cv-color-surface'],
    ['--cv-color-on-accent', '--cv-color-accent'],
    ['--cv-color-on-accent', '--cv-color-accent-hover'],
    ['--cv-color-inverse-text', '--cv-color-inverse-bg'],
    ['--cv-color-warning', '--cv-color-bg'],
    ['--cv-color-danger', '--cv-color-bg'],
  ];
  const LIGHT_ONLY = [
    // Injected chips are always light; dark accent-subtle is translucent.
    ['--cv-color-accent-text', '--cv-color-accent-subtle'],
    ['--cv-color-accent-text-hover', '--cv-color-accent-subtle-hover'],
  ];

  const check = (themeName, theme, [fg, bg]) => {
    const [a, b] = [resolve(theme, fg), resolve(theme, bg)];
    assert.match(a, /^#[0-9a-f]{6}$/i, `${themeName}: ${fg} must resolve to an opaque hex colour`);
    assert.match(b, /^#[0-9a-f]{6}$/i, `${themeName}: ${bg} must resolve to an opaque hex colour`);
    const ratio = contrast(a, b);
    assert.ok(ratio >= 4.5, `${themeName}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1`);
  };

  for (const [themeName, theme] of Object.entries(THEMES)) {
    for (const pair of PAIRS) check(themeName, theme, pair);
  }
  for (const pair of LIGHT_ONLY) check('light', THEMES.light, pair);
});

test('components use only tokens that exist and never palette primitives', () => {
  for (const [file, css] of Object.entries(COMPONENTS)) {
    for (const [, name] of css.matchAll(/var\((--cv-[\w-]+)/g)) {
      assert.ok(DEFINED.has(name), `${file} uses undefined token ${name}`);
      assert.doesNotMatch(name, /^--cv-(neutral|green|amber|red)-/, `${file} uses primitive ${name}`);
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

test('injected UI and the popup opt into the token scope', () => {
  const html = read('src/popup/popup.html');
  assert.match(html, /<html[^>]*class="convertili-ui convertili-ui--adaptive"/);
  assert.match(COMPONENTS['src/popup/popup.css'], /@import '..\/styles\/tokens\.css';/);
  assert.match(COMPONENTS['src/styles/content.css'], /@import '.\/tokens\.css';/);
});
