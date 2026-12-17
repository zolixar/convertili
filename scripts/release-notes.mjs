#!/usr/bin/env node
/**
 * Print the CHANGELOG.md section for a release tag, after checking that the
 * tag matches package.json. Used by .github/workflows/release.yml:
 *
 *   node scripts/release-notes.mjs v2.2.0 > release-notes.md
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/**
 * @param {string} tag e.g. "v2.2.0"
 * @param {string} packageVersion e.g. "2.2.0"
 * @returns {string} the version without the "v"
 */
export function versionFromTag(tag, packageVersion) {
  const match = /^v(\d+\.\d+\.\d+(?:-[\w.]+)?)$/.exec(tag ?? '');
  if (!match) throw new Error(`"${tag}" is not a release tag like v1.2.3`);
  if (match[1] !== packageVersion) {
    throw new Error(`Tag ${tag} does not match package.json version ${packageVersion}`);
  }
  return match[1];
}

/**
 * The body of the `## [version]` section, without its heading.
 *
 * @param {string} changelog
 * @param {string} version
 */
export function releaseNotes(changelog, version) {
  const lines = changelog.split('\n');
  const start = lines.findIndex((line) => line.startsWith(`## [${version}]`));
  if (start === -1) throw new Error(`CHANGELOG.md has no "## [${version}]" section`);
  const end = lines.findIndex((line, index) => index > start && line.startsWith('## '));
  const body = lines.slice(start + 1, end === -1 ? undefined : end).join('\n').trim();
  if (!body) throw new Error(`CHANGELOG.md section ${version} is empty`);
  return `${body}\n`;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  try {
    const pkg = JSON.parse(await fs.readFile(path.join(ROOT, 'package.json'), 'utf8'));
    const version = versionFromTag(process.argv[2], pkg.version);
    const changelog = await fs.readFile(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
    process.stdout.write(releaseNotes(changelog, version));
  } catch (error) {
    console.error(`release-notes: ${error.message}`);
    process.exit(1);
  }
}
