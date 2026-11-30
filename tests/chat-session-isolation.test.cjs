const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('LLM router session ID is high-entropy and memory-only', () => {
  const source = fs.readFileSync('aksi-llm.js', 'utf8');
  assert.match(source, /var _sessionId = ""/);
  assert.match(source, /global\.crypto\.randomUUID/);
  assert.match(source, /global\.crypto\.getRandomValues/);
  assert.doesNotMatch(source, /sessionStorage\.(?:getItem|setItem)\(SESSION_KEY/);
});

test('Personal Intelligence session ID is memory-only and cryptographically random', () => {
  const source = fs.readFileSync('personal-intelligence/index.html', 'utf8');
  const match = source.match(/function getSessionId\(\)\{([\s\S]*?)\}/);
  assert.ok(match, 'getSessionId function exists');
  assert.doesNotMatch(match[1], /localStorage|sessionStorage/);
  assert.match(source, /let backendSessionId=''/);
  assert.match(source, /window\.crypto&&window\.crypto\.randomUUID/);
  assert.match(source, /window\.crypto\.getRandomValues/);
});

test('early cleanup deletes the old persisted chat session ID', () => {
  const source = fs.readFileSync('aksi-llm-cleanup.js', 'utf8');
  assert.match(source, /aksi:llm:session:v1/);
});
