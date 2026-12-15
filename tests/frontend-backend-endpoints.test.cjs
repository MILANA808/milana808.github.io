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


test('world Browser Actions uses authenticated two-party approvals and shared task identity', () => {
  const source = fs.readFileSync('world/index.html', 'utf8');
  assert.match(source, /window\\.AKSI_AUTH=\\{owner:null,approver:null\\}/);
  assert.match(source, /request\\.headers\\.Authorization="Bearer "+ownerSession\\.token/);
  assert.match(source, /approver_id:approver\\.user\\.id/);
  assert.match(source, /},approver\\.token\\)/);
  assert.match(source, /window\\.AKSI_TASK_ID=taskId/);
  assert.match(source, /function currentTaskId\\(\\)/);
});
