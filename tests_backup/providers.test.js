const { fetchFromProviders } = require('../src/providers');

// Note: These tests are basic smoke tests and don't perform real network calls.
test('fetchFromProviders returns null for empty list', async () => {
  const result = await fetchFromProviders([], ['EUR']);
  expect(result).toBeNull();
});

test('fetchFromProviders skips placeholder key provider', async () => {
  const providers = [{ name: 'P', url: 'https://api.example.com/?access_key=YOUR_API_KEY' }];
  const result = await fetchFromProviders(providers, ['EUR']);
  expect(result).toBeNull();
});
