// Provider helper utilities (testable outside browser)
async function fetchWithTimeout(url, timeout = 8000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const resp = await fetch(url, { signal: controller.signal });
    return resp;
  } finally {
    clearTimeout(id);
  }
}

async function fetchFromProviders(providers = [], targetCurrencies = [], timeout = 8000) {
  for (const provider of providers) {
    try {
      // Skip placeholder keys when obvious
      if (provider && provider.url && provider.url.includes('YOUR_API_KEY')) {
        continue;
      }

      const response = await fetchWithTimeout(provider.url, timeout);
      if (!response || !response.ok) continue;

      let data;
      try {
        data = await response.json();
      } catch (err) {
        continue;
      }

      let allRates = {};
      if (data && data.rates) allRates = data.rates;
      else if (data && data.quotes) {
        Object.keys(data.quotes).forEach(k => {
          const currency = k.replace(/TRY/i, '');
          allRates[currency] = data.quotes[k];
        });
      }

      const relevant = {};
      let foundAny = false;
      targetCurrencies.forEach(c => {
        if (allRates[c]) { relevant[c] = allRates[c]; foundAny = true; }
      });
      if (foundAny) return relevant;

    } catch (err) {
      // continue to next provider
      continue;
    }
  }
  return null;
}

module.exports = { fetchWithTimeout, fetchFromProviders };
