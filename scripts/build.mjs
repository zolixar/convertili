#!/usr/bin/env node
import { build } from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE = JSON.parse(await fs.readFile(path.join(ROOT, 'package.json'), 'utf8'));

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

  const entries = {
    content: path.join(ROOT, 'src/content/index.js'),
    background: path.join(ROOT, 'src/background/index.js'),
    popup: path.join(ROOT, 'src/popup/popup.js'),
    generic: path.join(ROOT, 'src/content/generic.js'),
  };

  await build({
    absWorkingDir: ROOT,
    entryPoints: entries,
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: ['chrome105'],
    charset: 'utf8',
    minify: prod,
    sourcemap: false,
    legalComments: 'none',
    logLevel: 'warning',
    outdir: outDir,
    entryNames: '[name]',
  });

  await fs.copyFile(
    path.join(ROOT, 'src/popup/popup.html'),
    path.join(outDir, 'popup.html'),
  );
  await fs.copyFile(
    path.join(ROOT, 'src/popup/popup.css'),
    path.join(outDir, 'popup.css'),
  );
  await fs.copyFile(
    path.join(ROOT, 'src/styles/content.css'),
    path.join(outDir, 'styles.css'),
  );
  await fs.cp(path.join(ROOT, 'src/icons'), path.join(outDir, 'icons'), {
    recursive: true,
  });

  const manifest = JSON.parse(
    await fs.readFile(path.join(ROOT, 'src/manifest.json'), 'utf8'),
  );
  manifest.version = PACKAGE.version;

  if (manifest.description.length > 132) {
    throw new Error(
      `manifest description is ${manifest.description.length} characters; Chrome allows 132`,
    );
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
 * @param {{ manifest_version: number, content_scripts: { js: string[], css: string[] }[], background: { service_worker: string }, action: { default_popup: string } }} manifest
 */
async function verifyOutput(outDir, manifest) {
  const required = new Set([
    'manifest.json',
    'popup.html',
    'popup.css',
    'styles.css',
    'content.js',
    'background.js',
    'popup.js',
    'generic.js',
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

  const popupHtml = await fs.readFile(path.join(outDir, 'popup.html'), 'utf8');
  if (!popupHtml.includes('popup.js') || !popupHtml.includes('popup.css')) {
    throw new Error('popup.html does not reference popup.js and popup.css');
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
