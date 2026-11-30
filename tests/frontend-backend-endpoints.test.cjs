const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('active AKSI frontend pages use the current Render backend, not the retired Replit host', () => {
  for (const path of ['aksi-agent/index.html', 'personal-intelligence/index.html']) {
    const source = fs.readFileSync(path, 'utf8');
    assert.match(source, /https:\/\/aksi-backend-4v6n\.onrender\.com/, path);
    assert.doesNotMatch(source, /milana-backend\.replit\.app/, path);
  }
});
