#!/usr/bin/env node
import { build } from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DICTIONARIES } from '../src/shared/i18n.js';
import { chromeMessages } from './locales.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE = JSON.parse(await fs.readFile(path.join(ROOT, 'package.json'), 'utf8'));

// [output name, source] pairs. Output names are what manifest.json and
// popup.html reference.
const SCRIPT_ENTRIES = [
  ['content', 'src/content/index.js'],
  ['generic', 'src/content/generic.js'],
  ['selection', 'src/content/selection.js'],
  ['background', 'src/background/index.js'],
  ['popup', 'src/popup/popup.js'],
  ['welcome', 'src/welcome/welcome.js'],
];
const STYLE_ENTRIES = [
  ['styles', 'src/styles/content.css'],
  ['popup', 'src/popup/popup.css'],
  ['welcome', 'src/welcome/welcome.css'],
];
const PAGES = ['src/popup/popup.html', 'src/welcome/welcome.html'];

/**
 * Build the extension.
 *
 * @param {{ prod?: boolean, outDir?: string }} [options]
 */
export async function buildExtension(options = {}) {
  const prod = options.prod === true;
  const outDir = path.resolve(ROOT, options.outDir ?? (prod ? 'release/unpacked' : 'dist'));

  await fs.rm(outDir, { recursive: true, force: true });
  await fs.mkdir(outDir, { recursive: true });

  const shared = {
    absWorkingDir: ROOT,
    bundle: true,
    charset: 'utf8',
    minify: prod,
    sourcemap: false,
    legalComments: 'none',
    logLevel: 'warning',
    outdir: outDir,
    target: ['chrome105'],
  };

  // Scripts: one self-contained IIFE per extension context.
  await build({
    ...shared,
    entryPoints: SCRIPT_ENTRIES.map(([out, file]) => ({ in: path.join(ROOT, file), out })),
    format: 'iife',
    platform: 'browser',
  });

  // Styles: bundled so each sheet inlines the design tokens it imports.
  // Bundled fonts are copied to fonts/ (see src/styles/fonts.css).
  await build({
    ...shared,
    entryPoints: STYLE_ENTRIES.map(([out, file]) => ({ in: path.join(ROOT, file), out })),
    loader: { '.woff2': 'file' },
    assetNames: 'fonts/[name]',
  });

  for (const page of PAGES) {
    await fs.copyFile(path.join(ROOT, page), path.join(outDir, path.basename(page)));
  }
  await fs.cp(path.join(ROOT, 'src/icons'), path.join(outDir, 'icons'), {
    recursive: true,
  });

  const manifest = JSON.parse(
    await fs.readFile(path.join(ROOT, 'src/manifest.json'), 'utf8'),
  );
  manifest.version = PACKAGE.version;

  for (const [locale, messages] of Object.entries(chromeMessages(DICTIONARIES))) {
    const dir = path.join(outDir, '_locales', locale);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, 'messages.json'), `${JSON.stringify(messages, null, 2)}\n`);
  }

  await fs.writeFile(
    path.join(outDir, 'manifest.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );

  await verifyOutput(outDir, manifest);

  return { outDir, version: PACKAGE.version, prod };
}

/**
 * @param {string} outDir
 * @param {{ manifest_version: number, default_locale: string, content_scripts: { js: string[], css: string[] }[], background: { service_worker: string }, action: { default_popup: string } }} manifest
 */
async function verifyOutput(outDir, manifest) {
  const required = new Set([
    'manifest.json',
    ...PAGES.map((page) => path.basename(page)),
    `_locales/${manifest.default_locale}/messages.json`,
    ...SCRIPT_ENTRIES.map(([name]) => `${name}.js`),
    ...STYLE_ENTRIES.map(([name]) => `${name}.css`),
    manifest.background.service_worker,
    manifest.action.default_popup,
    ...Object.values(manifest.icons ?? {}),
    ...Object.values(manifest.action?.default_icon ?? {}),
    ...manifest.content_scripts.flatMap((script) => [...script.js, ...script.css]),
  ]);

  for (const file of required) {
    try {
      const stat = await fs.stat(path.join(outDir, file));
      if (!stat.isFile()) throw new Error('not a file');
    } catch {
      throw new Error(`Build output is missing ${file}`);
    }
  }

  for (const page of PAGES) {
    const name = path.basename(page, '.html');
    const html = await fs.readFile(path.join(outDir, `${name}.html`), 'utf8');
    if (!html.includes(`${name}.js`) || !html.includes(`${name}.css`)) {
      throw new Error(`${name}.html does not reference ${name}.js and ${name}.css`);
    }
  }

  for (const [name] of STYLE_ENTRIES) {
    const css = await fs.readFile(path.join(outDir, `${name}.css`), 'utf8');
    if (css.includes('@import') || !css.includes('--cv-color-text')) {
      throw new Error(`${name}.css was not bundled with the design tokens`);
    }
  }

  const defaultMessages = JSON.parse(
    await fs.readFile(path.join(outDir, '_locales', manifest.default_locale, 'messages.json'), 'utf8'),
  );
  for (const [, name] of JSON.stringify(manifest).matchAll(/__MSG_(\w+)__/g)) {
    if (!defaultMessages[name]) throw new Error(`manifest.json uses __MSG_${name}__, which has no message`);
  }

  if (manifest.manifest_version !== 3) {
    throw new Error('Expected a Manifest V3 build');
  }
}

async function directorySize(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  let total = 0;
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    total += entry.isDirectory()
      ? await directorySize(fullPath)
      : (await fs.stat(fullPath)).size;
  }
  return total;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const prod = process.argv.includes('--prod');
  const result = await buildExtension({ prod });
  const size = await directorySize(result.outDir);
  console.log(
    `Built Convertili ${result.version} (${prod ? 'production' : 'development'}) → ${path.relative(ROOT, result.outDir)} (${(size / 1024).toFixed(1)} KiB)`,
  );
}
