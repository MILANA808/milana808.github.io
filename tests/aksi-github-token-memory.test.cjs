const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('GitHub PAT is stored only in module memory, never browser storage', () => {
  const source = fs.readFileSync('aksi-self-github.js', 'utf8');
  assert.match(source, /var _token = ""/);
  assert.match(source, /return _token/);
  assert.doesNotMatch(source, /sessionStorage|localStorage/);
});

test('Autopilot explains the in-memory token lifetime', () => {
  const html = fs.readFileSync('autopilot.html', 'utf8');
  assert.match(html, /только в памяти текущей вкладки/);
  assert.doesNotMatch(html, /sessionStorage/);
});
