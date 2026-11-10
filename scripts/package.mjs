#!/usr/bin/env node
import { ZipArchive } from 'archiver';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildExtension } from './build.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RELEASE_DIR = path.join(ROOT, 'release');

const { outDir, version } = await buildExtension({
  prod: true,
  outDir: 'release/unpacked',
});

await fsp.mkdir(RELEASE_DIR, { recursive: true });
const zipPath = path.join(RELEASE_DIR, `convertili-${version}.zip`);
await fsp.rm(zipPath, { force: true });

await new Promise((resolve, reject) => {
  const output = fs.createWriteStream(zipPath);
  const archive = new ZipArchive({ zlib: { level: 9 } });

  output.on('close', resolve);
  output.on('error', reject);
  archive.on('error', reject);
  archive.on('warning', (error) => {
    if (error.code !== 'ENOENT') reject(error);
  });

  archive.pipe(output);
  archive.directory(outDir, false);
  void archive.finalize();
});

const size = (await fsp.stat(zipPath)).size;
console.log(
  `Packaged Convertili ${version} → ${path.relative(ROOT, zipPath)} (${(size / 1024).toFixed(1)} KiB)`,
);
