const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function createRouter(seedSecrets = true) {
  const local = new Map();
  const session = new Map();
  if (seedSecrets) {
    local.set('aksi:llm:secrets:v1', JSON.stringify({ openai: { key: 'old-browser-secret' } }));
    session.set('aksi:llm:secrets:v1', JSON.stringify({ xai: { key: 'old-session-secret' } }));
  }
  const calls = [];
  const sandbox = {
    Date, Math, JSON, Object, String, Array, Error, AbortSignal,\n    crypto: { randomUUID: () => "123e4567-e89b-12d3-a456-426614174000" },
    localStorage: {
      getItem: key => local.has(key) ? local.get(key) : null,
      setItem: (key, value) => local.set(key, String(value)),
      removeItem: key => local.delete(key),
    },
    sessionStorage: {
      getItem: key => session.has(key) ? session.get(key) : null,
      setItem: (key, value) => session.set(key, String(value)),
      removeItem: key => session.delete(key),
    },
    fetch: async (url, options = {}) => {
      calls.push({ url: String(url), options });
      const payload = String(url).endsWith('/health')
        ? { status: 'healthy' }
        : { answer: 'Ответ с сервера', did: 'did:aksi:ed25519:test' };
      return { ok: true, status: 200, text: async () => JSON.stringify(payload) };
    },
  };
  sandbox.window = sandbox;
  sandbox.AKSI_BACKEND_URL = 'https://aksi-backend-4v6n.onrender.com';
  vm.runInNewContext(fs.readFileSync('aksi-llm.js', 'utf8'), sandbox, { filename: 'aksi-llm.js' });
  return { router: sandbox.AKSI_LLM, local, session, calls };
}

test('legacy cloud keys are deleted from persistent and tab storage on load', () => {
  const { local, session, router } = createRouter();
  assert.equal(local.has('aksi:llm:secrets:v1'), false);
  assert.equal(session.has('aksi:llm:secrets:v1'), false);
  assert.equal(router.getSecret('openai'), null);
  assert.deepEqual(Array.from(router.listSecrets()), []);
});

test('browser API key writes are rejected and no cloud provider direct adapter is exposed', () => {
  const { router, local, session } = createRouter(false);
  assert.throws(() => router.setSecret('openai', 'sk-test-secret'), /backend secret manager/);
  const ids = Array.from(router.catalog()).map(p => p.id);
  assert.deepEqual(ids, ['ollama', 'custom', 'aksi_backend']);
  assert.equal(local.has('aksi:llm:secrets:v1'), false);
  assert.equal(session.has('aksi:llm:secrets:v1'), false);
});

test('cloud completion goes only to AKSI backend without an Authorization header', async () => {
  const { router, calls, local, session } = createRouter();
  const result = await router.complete('Проверь подключение', {
    provider: 'aksi_backend',
    noHistory: true,
  });
  assert.equal(result.text, 'Ответ с сервера');
  assert.equal(result.providerId, 'aksi_backend');
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, 'https://aksi-backend-4v6n.onrender.com/health');
  assert.equal(calls[1].url, 'https://aksi-backend-4v6n.onrender.com/api/chat');
  assert.equal(calls[1].options.headers.Authorization, undefined);
  const body = JSON.parse(calls[1].options.body);
  assert.equal(body.message, 'Проверь подключение');
  assert.equal(body.mode, 'aksi');
  assert.equal(JSON.stringify(body).includes('old-browser-secret'), false);
  assert.equal(local.has('aksi:llm:secrets:v1'), false);
  assert.equal(session.has('aksi:llm:secrets:v1'), false);
});
