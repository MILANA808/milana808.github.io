const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('bot page loads the updated Cortex kernel and recognizes migration as a local command', () => {
  const html = fs.readFileSync('bot.html', 'utf8');
  assert.match(html, /aksi-cortex-kernel\.js\?v=4/);
  assert.match(html, /aksi-bot\.js\?v=10/);
  assert.match(html, /кортекс миграция/);
  assert.match(html, /aksi-math-intelligence\.js\?v=1/);
  assert.match(html, /aksi-polynomial-proof\.js\?v=1/);
  assert.match(html, /mathCommand=!!\(window\.AKSI_MATH_INTELLIGENCE/);
  assert.match(html, /identityCommand=!!\(window\.AKSI_POLYNOMIAL_PROOF/);\n  assert.match(html, /Точная дробь/);\n  assert.match(html, /Доказать тождество/);
});
