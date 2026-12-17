import test from 'node:test';
import assert from 'node:assert/strict';
import { GENERIC_SCRIPT_ID, createSiteAccess } from '../src/background/site-access.js';
import { originPattern } from '../src/shared/sites.js';

function fakeChrome({ origins = [], registered = [], tabs = [] } = {}) {
  const calls = [];
  const scripts = new Map(registered.map((script) => [script.id, script]));
  const api = {
    runtime: {
      getManifest: () => ({
        host_permissions: ['https://open.er-api.com/*'],
        content_scripts: [{ matches: ['https://*.trendyol.com/*'] }],
      }),
    },
    permissions: { getAll: async () => ({ origins }) },
    scripting: {
      getRegisteredContentScripts: async ({ ids }) => ids.filter((id) => scripts.has(id)).map((id) => scripts.get(id)),
      registerContentScripts: async (list) => { calls.push(['register', list]); for (const s of list) scripts.set(s.id, s); },
      updateContentScripts: async (list) => { calls.push(['update', list]); for (const s of list) scripts.set(s.id, s); },
      unregisterContentScripts: async ({ ids }) => { calls.push(['unregister', ids]); for (const id of ids) scripts.delete(id); },
      insertCSS: async ({ target }) => { calls.push(['css', target.tabId]); },
      executeScript: async ({ target }) => { calls.push(['js', target.tabId]); },
    },
    tabs: { query: async ({ url }) => tabs.filter((tab) => tab.pattern === url) },
  };
  return { api, calls, scripts };
}

test('originPattern covers one http(s) host and nothing else', () => {
  assert.equal(originPattern('https://shop.example.com/p/1?x=1'), 'https://shop.example.com/*');
  assert.equal(originPattern('http://localhost:8080/'), 'http://localhost/*');
  assert.equal(originPattern('chrome://extensions'), null);
  assert.equal(originPattern(undefined), null);
});

test('sync registers the generic script for granted sites only', async () => {
  const { api, calls, scripts } = fakeChrome({
    origins: ['https://open.er-api.com/*', 'https://*.trendyol.com/*', 'https://shop.example.com/*'],
  });
  const matches = await createSiteAccess(api).sync();
  assert.deepEqual(matches, ['https://shop.example.com/*']);
  assert.equal(calls[0][0], 'register');
  const script = scripts.get(GENERIC_SCRIPT_ID);
  assert.deepEqual(script.js, ['generic.js']);
  assert.deepEqual(script.css, ['styles.css']);
  assert.equal(script.persistAcrossSessions, true);
});

test('sync updates an existing registration and removes it when no site is left', async () => {
  const registered = [{ id: GENERIC_SCRIPT_ID, matches: ['https://old.example/*'] }];
  const withSite = fakeChrome({ origins: ['https://new.example/*'], registered });
  await createSiteAccess(withSite.api).sync();
  assert.deepEqual(withSite.calls.map(([kind]) => kind), ['update']);
  assert.deepEqual(withSite.scripts.get(GENERIC_SCRIPT_ID).matches, ['https://new.example/*']);

  const none = fakeChrome({ origins: [], registered });
  await createSiteAccess(none.api).sync();
  assert.deepEqual(none.calls, [['unregister', [GENERIC_SCRIPT_ID]]]);

  const idle = fakeChrome();
  await createSiteAccess(idle.api).sync();
  assert.deepEqual(idle.calls, [], 'nothing to do without sites or a registration');
});

test('convertOpenTabs injects into open tabs of newly granted sites', async () => {
  const { api, calls } = fakeChrome({
    tabs: [{ id: 7, pattern: 'https://shop.example.com/*' }, { id: 9, pattern: 'https://other.example/*' }],
  });
  await createSiteAccess(api).convertOpenTabs(['https://shop.example.com/*', 'https://open.er-api.com/*']);
  assert.deepEqual(calls, [['css', 7], ['js', 7]]);
});
