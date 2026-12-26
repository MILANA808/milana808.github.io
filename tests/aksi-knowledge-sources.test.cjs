const assert = require('node:assert/strict');
const sources = require('../aksi-knowledge-sources.js');

(async () => {
  const previousFetch = globalThis.fetch;
  const previousRuntime = globalThis.AKSI_AGENT_RUNTIME;
  const remotePayload = {
    ok: true, query: 'digital transformation 2030',
    providers: {
      DuckDuckGo: { ok: true, count: 2 },
      Wikipedia: { ok: true, count: 1 },
      Grokipedia: { ok: true, count: 1 }
    },
    sources: [
      { provider: 'DuckDuckGo', title: 'Official strategy', url: 'https://example.org/strategy', text: '' },
      { provider: 'Wikipedia', title: 'Digital transformation', url: 'https://ru.wikipedia.org/wiki/Digital_transformation', text: 'Overview' },
      { provider: 'Grokipedia', title: 'Digital transformation', url: 'https://grokipedia.com/page/Digital_transformation', text: 'Alternative overview' }
    ],
    claim_boundary: 'Search leads are not proof.'
  };
  try {
    globalThis.AKSI_AGENT_RUNTIME = { api: 'https://backend.example' };
    globalThis.fetch = async (url, options) => {
      assert.equal(url, 'https://backend.example/api/internet/sources');
      assert.equal(options.method, 'POST');
      const body = JSON.parse(options.body);
      assert.equal(body.q, 'digital transformation 2030');
      return { ok: true, json: async () => remotePayload };
    };
    const remote = await sources.searchAll('исследуй: digital transformation 2030');
    assert.equal(remote.ok, true);
    assert.equal(remote.sources.length, 3);
    assert.equal(remote.providers.Grokipedia.ok, true);

    // A failed backend gateway must remain visible even if browser fallback partially succeeds.
    globalThis.AKSI_AGENT_RUNTIME = { api: 'https://backend.example' };
    globalThis.fetch = async (url) => {
      if (url === 'https://backend.example/api/internet/sources') throw new Error('BACKEND_DOWN');
      if (url.includes('w/api.php')) {
        return { ok: true, json: async () => ['topic', ['Topic'], ['description'], ['https://ru.wikipedia.org/wiki/Topic']] };
      }
      if (url.includes('api/rest_v1/page/summary/')) {
        return { ok: true, json: async () => ({ title: 'Topic', extract: 'Wikipedia summary',
          content_urls: { desktop: { page: 'https://ru.wikipedia.org/wiki/Topic' } } }) };
      }
      if (url.includes('grokipedia.com/api/full-text-search')) throw new Error('CORS_BLOCKED');
      throw new Error('unexpected URL ' + url);
    };
    const gatewayFallback = await sources.searchAll('gateway outage topic');
    assert.equal(gatewayFallback.ok, true);
    assert.equal(gatewayFallback.sources.length, 1);
    assert.equal(gatewayFallback.providers.DuckDuckGo.ok, false);
    assert.equal(gatewayFallback.providers.DuckDuckGo.error, 'GATEWAY_UNAVAILABLE');
    assert.equal(gatewayFallback.providers.DuckDuckGo.detail, 'BACKEND_DOWN');
    assert.equal(gatewayFallback.providers.Wikipedia.ok, true);
    assert.equal(gatewayFallback.providers.Grokipedia.ok, false);

    globalThis.AKSI_AGENT_RUNTIME = null;
    globalThis.fetch = async (url) => {
      if (url.includes('w/api.php')) {
        return { ok: true, json: async () => ['topic', ['Topic'], ['description'], ['https://ru.wikipedia.org/wiki/Topic']] };
      }
      if (url.includes('api/rest_v1/page/summary/')) {
        return { ok: true, json: async () => ({ title: 'Topic', extract: 'Wikipedia summary',
          content_urls: { desktop: { page: 'https://ru.wikipedia.org/wiki/Topic' } } }) };
      }
      if (url.includes('grokipedia.com/api/full-text-search')) throw new Error('CORS_BLOCKED');
      throw new Error('unexpected URL ' + url);
    };
    const fallback = await sources.searchAll('тема');
    assert.equal(fallback.ok, true);
    assert.equal(fallback.sources.length, 1);
    assert.equal(fallback.providers.Wikipedia.ok, true);
    assert.equal(fallback.providers.Grokipedia.ok, false);
    assert.equal(fallback.providers.DuckDuckGo.error, 'BACKEND_NOT_CONFIGURED');

    console.log('AKSI Knowledge Sources: backend success, gateway outage transparency, and browser fallback — passed');
  } finally {
    globalThis.fetch = previousFetch;
    if (previousRuntime === undefined) delete globalThis.AKSI_AGENT_RUNTIME;
    else globalThis.AKSI_AGENT_RUNTIME = previousRuntime;
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
