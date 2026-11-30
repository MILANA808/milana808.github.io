const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('local auth demo does not inject stored names as HTML or persist sessions', () => {
  const html = fs.readFileSync('auth/index.html', 'utf8');
  assert.doesNotMatch(html, /innerHTML\s*=/);
  assert.match(html, /replaceChildren\(\)/);
  assert.match(html, /currentSession = null/);
  assert.doesNotMatch(html, /localStorage\.setItem\(SESSION/);
  assert.doesNotMatch(html, /localStorage\.getItem\(SESSION/);
  assert.match(html, /PBKDF2/);
  assert.match(html, /ITERATIONS = 310000/);
  assert.match(html, /demo:aksi:web:/);
  assert.doesNotMatch(html, /did:aksi:web:/);
  assert.match(html, /не настоящая серверная аутентификация/);
});

test('legacy local auth session is removed on page load', () => {
  const cleanup = fs.readFileSync('aksi-llm-cleanup.js', 'utf8');
  assert.match(cleanup, /AKSI_SESSION_V1/);
  assert.match(cleanup, /localStorage\.removeItem/);
});
