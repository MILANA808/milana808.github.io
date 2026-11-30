const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('bot page loads the updated Cortex kernel and recognizes migration as a local command', () => {
  const html = fs.readFileSync('bot.html', 'utf8');
  assert.match(html, /aksi-cortex-kernel\.js\?v=4/);
  assert.match(html, /aksi-bot\.js\?v=9/);
  assert.match(html, /кортекс миграция/);
});
