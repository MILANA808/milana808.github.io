const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('bot page loads updated Cortex modules and recognizes migration as a local command', () => {
  const html = fs.readFileSync('bot.html', 'utf8');
  assert.match(html, /aksi-cortex-kernel\.js\?v=4/);
  assert.match(html, /aksi-bot\.js\?v=9/);
  assert.match(html, /кортекс миграция/);
  const organism = fs.readFileSync('organism.html', 'utf8');
  assert.match(organism, /aksi-cortex-kernel\\.js\\?v=4/);
});
