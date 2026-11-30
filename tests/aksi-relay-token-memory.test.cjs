const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('relay server token is never read from or written to browser storage', () => {
  const source = fs.readFileSync('aksi-relay.js', 'utf8');
  assert.match(source, /serverToken = ""/);
  assert.match(source, /function token\(\) \{ return serverToken; \}/);
  assert.doesNotMatch(source, /AKSI_SERVER_TOKEN|sessionStorage|aksi:server:token/);
  assert.doesNotMatch(source, /localStorage\.getItem\(["']aksi:server:token/);
  assert.match(source, /Токен хранится только в памяти/);
});

test('early cleanup removes legacy LLM, GitHub and relay credentials', () => {
  const source = fs.readFileSync('aksi-llm-cleanup.js', 'utf8');
  for (const key of ['aksi:llm:secrets:v1', 'aksi_llm_secrets_v1', 'aksi_gh_pat_v1', 'aksi:server:token']) {
    assert.ok(source.includes(key), key);
  }
  assert.match(source, /localStorage\.removeItem/);
  assert.match(source, /sessionStorage\.removeItem/);
  assert.doesNotMatch(source, /getItem|JSON\.parse/);
});

test('Autopilot loads early cleanup before accepting a GitHub PAT', () => {
  const html = fs.readFileSync('autopilot.html', 'utf8');
  assert.match(html, /aksi-llm-cleanup\.js\?v=1/);
  assert.match(html, /только в памяти текущей вкладки/);
});
