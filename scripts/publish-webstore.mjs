#!/usr/bin/env node
/**
 * Upload a packaged release to the Chrome Web Store and submit it for review,
 * using the Chrome Web Store API v2. Used by .github/workflows/release.yml:
 *
 *   node scripts/publish-webstore.mjs release/convertili-2.2.0.zip
 *
 * Configuration (repository secrets in CI):
 *   CWS_CLIENT_ID, CWS_CLIENT_SECRET, CWS_REFRESH_TOKEN  OAuth client and a
 *     refresh token for the https://www.googleapis.com/auth/chromewebstore scope
 *   CWS_PUBLISHER_ID  Developer Dashboard > Publisher > Settings
 *   CWS_EXTENSION_ID  the item's 32-character ID
 *   CWS_PUBLISH_TYPE  optional: DEFAULT_PUBLISH (default, goes live after
 *     review) or STAGED_PUBLISH (wait for a manual publish after review)
 *
 * The API cannot create items: the first version must be uploaded in the
 * dashboard. Each upload needs a manifest version higher than the live one.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const API = 'https://chromewebstore.googleapis.com';
const REQUIRED = ['CWS_CLIENT_ID', 'CWS_CLIENT_SECRET', 'CWS_REFRESH_TOKEN', 'CWS_PUBLISHER_ID', 'CWS_EXTENSION_ID'];
const PUBLISH_TYPES = ['DEFAULT_PUBLISH', 'STAGED_PUBLISH'];
const POLL_ATTEMPTS = 20;
const POLL_INTERVAL_MS = 5000;

/**
 * @param {Record<string, string|undefined>} env
 */
export function readConfig(env) {
  const missing = REQUIRED.filter((name) => !env[name]);
  if (missing.length > 0) throw new Error(`Missing ${missing.join(', ')}`);
  const publishType = env.CWS_PUBLISH_TYPE || 'DEFAULT_PUBLISH';
  if (!PUBLISH_TYPES.includes(publishType)) {
    throw new Error(`CWS_PUBLISH_TYPE must be one of ${PUBLISH_TYPES.join(', ')}`);
  }
  return {
    clientId: env.CWS_CLIENT_ID,
    clientSecret: env.CWS_CLIENT_SECRET,
    refreshToken: env.CWS_REFRESH_TOKEN,
    item: `publishers/${env.CWS_PUBLISHER_ID}/items/${env.CWS_EXTENSION_ID}`,
    publishType,
  };
}

/**
 * @param {Response} response
 * @param {string} step
 */
async function json(response, step) {
  const text = await response.text();
  if (!response.ok) throw new Error(`${step} failed with HTTP ${response.status}: ${text}`);
  return text ? JSON.parse(text) : {};
}

/**
 * Upload `zip` and publish it.
 *
 * @param {{
 *   zip: Uint8Array,
 *   config: ReturnType<typeof readConfig>,
 *   fetchImpl?: typeof fetch,
 *   sleep?: (ms: number) => Promise<void>,
 *   log?: (message: string) => void,
 * }} options
 */
export async function publishToWebStore({
  zip,
  config,
  fetchImpl = fetch,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  log = console.log,
}) {
  const token = await json(await fetchImpl(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: config.refreshToken,
      grant_type: 'refresh_token',
    }),
  }), 'Access token');
  const auth = { Authorization: `Bearer ${token.access_token}` };

  const upload = await json(await fetchImpl(`${API}/upload/v2/${config.item}:upload`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/zip' },
    body: zip,
  }), 'Upload');
  log(`Upload: ${upload.uploadState}${upload.crxVersion ? ` (version ${upload.crxVersion})` : ''}`);

  let state = upload.uploadState;
  for (let attempt = 0; /IN_PROGRESS/.test(state ?? '') && attempt < POLL_ATTEMPTS; attempt += 1) {
    await sleep(POLL_INTERVAL_MS);
    const status = await json(await fetchImpl(`${API}/v2/${config.item}:fetchStatus`, { headers: auth }), 'Status');
    state = status.lastAsyncUploadState ?? state;
    log(`Upload: ${state}`);
  }
  if (state !== 'SUCCEEDED') throw new Error(`Upload did not succeed (state: ${state ?? 'unknown'})`);

  const published = await json(await fetchImpl(`${API}/v2/${config.item}:publish`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ publishType: config.publishType }),
  }), 'Publish');
  log(`Publish: ${published.state ?? 'submitted'} (${config.publishType})`);
  for (const warning of published.warningInfo?.warnings ?? []) {
    log(`Warning: ${warning.reason}: ${warning.description}`);
  }
  return published;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  try {
    const zipPath = process.argv[2];
    if (!zipPath) throw new Error('Usage: publish-webstore.mjs <release zip>');
    await publishToWebStore({ zip: await fs.readFile(zipPath), config: readConfig(process.env) });
  } catch (error) {
    console.error(`publish-webstore: ${error.message}`);
    process.exit(1);
  }
}
