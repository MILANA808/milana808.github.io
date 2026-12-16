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
  assert.match(source, /window\.AKSI_AUTH=\{owner:null,approver:null\}/);
  assert.match(source, /request\.headers\.Authorization="Bearer "\+ownerSession\.token/);
  assert.match(source, /approver_id:approver\.user\.id/);
  assert.match(source, /},approver\.token\)/);
  assert.match(source, /window\.AKSI_TASK_ID=taskId/);
  assert.match(source, /function currentTaskId\(\)/);

  const requestStart = source.indexOf('async function requestApproval(action,payload)');
  const requestEnd = source.indexOf('$("browserClick").onclick', requestStart);
  assert.ok(requestStart >= 0 && requestEnd > requestStart, 'request approval handler must exist');
  const requestHandler = source.slice(requestStart, requestEnd);
  assert.match(requestHandler, /\/api\/agent\/browser\/sessions\/.*\/approval/);
  assert.doesNotMatch(requestHandler, /\/grant|approval_token/, 'creating a request must neither grant nor expose a token');

  const approveStart = source.indexOf('$("approveAndExecute").onclick');
  const approveEnd = source.indexOf('$("cancelApproval").onclick', approveStart);
  assert.ok(approveStart >= 0 && approveEnd > approveStart, 'explicit approver handler must exist');
  const approveHandler = source.slice(approveStart, approveEnd);
  assert.match(approveHandler, /\/grant/);
  assert.match(approveHandler, /approver\.token/);
  assert.match(approveHandler, /approver\.user\.id!==p\.approverId/);
  assert.match(source, /server_binding:pendingApproval\.binding/);
});
