#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TARGETS = ['src', 'test', 'scripts'];

async function countFiles(dir) {
  let files = 0;
  let lines = 0;

  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = await countFiles(fullPath);
      files += nested.files;
      lines += nested.lines;
      continue;
    }
    if (!/\.(?:js|mjs|css|html|json)$/.test(entry.name)) continue;
    const content = await fs.readFile(fullPath, 'utf8');
    files += 1;
    lines += content.split('\n').length;
  }

  return { files, lines };
}

let totalFiles = 0;
let totalLines = 0;

for (const target of TARGETS) {
  const fullPath = path.join(ROOT, target);
  try {
    const result = await countFiles(fullPath);
    totalFiles += result.files;
    totalLines += result.lines;
    console.log(`${target.padEnd(10)} ${String(result.files).padStart(3)} files ${String(result.lines).padStart(6)} lines`);
  } catch {
    console.log(`${target.padEnd(10)} missing`);
  }
}

console.log(`${'total'.padEnd(10)} ${String(totalFiles).padStart(3)} files ${String(totalLines).padStart(6)} lines`);
