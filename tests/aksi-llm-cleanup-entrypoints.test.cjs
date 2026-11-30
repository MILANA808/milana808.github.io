const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('primary AKSI entry pages load legacy browser-secret cleanup', () => {
  const pages = [
    'index.html',
    'bot.html',
    'organism.html',
    'diag.html',
    'ai/index.html',
    'personal-intelligence/index.html',
    'aksi-agent/index.html',
  ];
  for (const path of pages) {
    const source = fs.readFileSync(path, 'utf8');
    assert.match(source, /aksi-llm-cleanup\.js\?v=1/, path);
  }
});

test('cleanup deletes retired keys without reading or migrating secret values', () => {
  const source = fs.readFileSync('aksi-llm-cleanup.js', 'utf8');
  assert.match(source, /localStorage\.removeItem/);
  assert.match(source, /sessionStorage\.removeItem/);
  assert.match(source, /aksi:llm:secrets:v1/);
  assert.doesNotMatch(source, /getItem|JSON\.parse|Authorization/);
});
