import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { publishToWebStore, readConfig } from '../scripts/publish-webstore.mjs';
import { releaseNotes, versionFromTag } from '../scripts/release-notes.mjs';

const ENV = {
  CWS_CLIENT_ID: 'client', CWS_CLIENT_SECRET: 'secret', CWS_REFRESH_TOKEN: 'refresh',
  CWS_PUBLISHER_ID: 'pub-1', CWS_EXTENSION_ID: 'abcdefghijklmnopabcdefghijklmnop',
};

test('release tags must match package.json', () => {
  assert.equal(versionFromTag('v2.2.0', '2.2.0'), '2.2.0');
  assert.throws(() => versionFromTag('v2.2.1', '2.2.0'), /does not match package\.json version 2\.2\.0/);
  assert.throws(() => versionFromTag('2.2.0', '2.2.0'), /not a release tag/);
});

test('release notes come from the matching CHANGELOG section', () => {
  const changelog = '# Changelog\n\n## [Unreleased]\n\n- next\n\n## [2.1.0] — 2026-11-04\n\n### Added\n\n- Thing\n\n## [2.0.0]\n\n- Old\n';
  assert.equal(releaseNotes(changelog, '2.1.0'), '### Added\n\n- Thing\n');
  assert.throws(() => releaseNotes(changelog, '9.9.9'), /no "## \[9\.9\.9\]" section/);
  // The real changelog has a section for the current package version.
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const real = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
  assert.ok(releaseNotes(real, pkg.version).length > 0);
});

test('store config requires every secret and a known publish type', () => {
  assert.equal(readConfig(ENV).item, 'publishers/pub-1/items/abcdefghijklmnopabcdefghijklmnop');
  assert.equal(readConfig(ENV).publishType, 'DEFAULT_PUBLISH');
  assert.throws(() => readConfig({ ...ENV, CWS_REFRESH_TOKEN: '' }), /Missing CWS_REFRESH_TOKEN/);
  assert.throws(() => readConfig({ ...ENV, CWS_PUBLISH_TYPE: 'NOW' }), /CWS_PUBLISH_TYPE/);
});

function fakeStore(responses) {
  const requests = [];
  const fetchImpl = async (url, init = {}) => {
    requests.push({ url, method: init.method ?? 'GET', headers: init.headers ?? {}, body: init.body });
    const [status, body] = responses.shift();
    return new Response(JSON.stringify(body), { status });
  };
  return { requests, fetchImpl };
}

test('the store upload waits for processing, then publishes', async () => {
  const { requests, fetchImpl } = fakeStore([
    [200, { access_token: 'token-1', expires_in: 3600 }],
    [200, { uploadState: 'IN_PROGRESS' }],
    [200, { lastAsyncUploadState: 'SUCCEEDED' }],
    [200, { state: 'PENDING_REVIEW', warningInfo: { warnings: [{ reason: 'X', description: 'y' }] } }],
  ]);
  const logs = [];
  const zip = new Uint8Array([80, 75, 3, 4]);
  const result = await publishToWebStore({
    zip, config: readConfig({ ...ENV, CWS_PUBLISH_TYPE: 'STAGED_PUBLISH' }), fetchImpl,
    sleep: async () => {}, log: (line) => logs.push(line),
  });

  assert.equal(result.state, 'PENDING_REVIEW');
  const [token, upload, status, publish] = requests;
  assert.equal(token.url, 'https://oauth2.googleapis.com/token');
  assert.equal(token.body.get('grant_type'), 'refresh_token');
  assert.equal(upload.url, 'https://chromewebstore.googleapis.com/upload/v2/publishers/pub-1/items/abcdefghijklmnopabcdefghijklmnop:upload');
  assert.equal(upload.method, 'POST');
  assert.equal(upload.headers.Authorization, 'Bearer token-1');
  assert.equal(upload.body, zip);
  assert.match(status.url, /:fetchStatus$/);
  assert.match(publish.url, /^https:\/\/chromewebstore\.googleapis\.com\/v2\/publishers\/pub-1\/items\/[a-p]+:publish$/);
  assert.deepEqual(JSON.parse(publish.body), { publishType: 'STAGED_PUBLISH' });
  assert.ok(logs.includes('Warning: X: y'));
});

test('a failed upload stops before publishing', async () => {
  const { requests, fetchImpl } = fakeStore([
    [200, { access_token: 't' }],
    [200, { uploadState: 'FAILED' }],
  ]);
  await assert.rejects(
    publishToWebStore({ zip: new Uint8Array(), config: readConfig(ENV), fetchImpl, sleep: async () => {}, log: () => {} }),
    /Upload did not succeed \(state: FAILED\)/,
  );
  assert.equal(requests.length, 2);
});

test('HTTP errors name the failing step', async () => {
  const { fetchImpl } = fakeStore([[401, { error: 'invalid_grant' }]]);
  await assert.rejects(
    publishToWebStore({ zip: new Uint8Array(), config: readConfig(ENV), fetchImpl, log: () => {} }),
    /Access token failed with HTTP 401/,
  );
});

test('the README badge shows the package version', () => {
  const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const { version } = JSON.parse(read('package.json'));
  assert.ok(read('README.md').includes(`badge/version-${version}-`), `README badge is not ${version}`);
});
