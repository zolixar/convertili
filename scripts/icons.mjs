#!/usr/bin/env node
/**
 * Render the toolbar and store icons from the SVG logo:
 *   16, 32 px  <- src/icons/logo-small.svg (heavier strokes for small sizes)
 *   48, 128 px <- src/icons/logo.svg
 * Uses Playwright's Chromium (a dev dependency), so SVG features such as
 * filters render exactly as in Chrome. Run after editing either SVG:
 *   npm run icons
 */
import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ICONS = path.join(ROOT, 'src/icons');
export const ICON_SIZES = Object.freeze([
  { size: 16, source: 'logo-small.svg' },
  { size: 32, source: 'logo-small.svg' },
  { size: 48, source: 'logo.svg' },
  { size: 128, source: 'logo.svg' },
]);

/**
 * @param {{ outDir?: string, scale?: number, suffix?: string }} [options]
 *   scale > 1 renders enlarged previews for review
 */
export async function renderIcons({ outDir = ICONS, scale = 1, suffix = '' } = {}) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ deviceScaleFactor: scale });
    const written = [];
    for (const { size, source } of ICON_SIZES) {
      const svg = await fs.readFile(path.join(ICONS, source), 'utf8');
      const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
      await page.setViewportSize({ width: size, height: size });
      await page.setContent(
        `<style>html,body{margin:0;background:transparent}img{display:block}</style>` +
        `<img src="${src}" width="${size}" height="${size}" alt="">`,
      );
      await page.locator('img').evaluate((img) => img.decode());
      const file = path.join(outDir, `icon${size}${suffix}.png`);
      await page.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
      written.push(file);
    }
    return written;
  } finally {
    await browser.close();
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const files = await renderIcons();
  console.log(`Rendered ${files.map((file) => path.relative(ROOT, file)).join(', ')}`);
}
