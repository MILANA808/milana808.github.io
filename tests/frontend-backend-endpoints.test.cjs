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

test('Browser Actions keeps reviewer credentials on a separate reviewer-only page', () => {
  const ownerPage = fs.readFileSync('world/index.html', 'utf8');
  const reviewerPage = fs.readFileSync('world/approver.html', 'utf8');

  assert.match(ownerPage, /window\\.AKSI_AUTH=\\{owner:null\\}/);
  assert.match(ownerPage, /id="approvalTokenInput"/);
  assert.match(ownerPage, /href="\\/world\\/approver\\.html"/);
  assert.doesNotMatch(ownerPage, /approverUsername|approverPassword|approver\\.token|AKSI_AUTH\\.approver/);
  assert.doesNotMatch(ownerPage, /id="grantReviewedApproval"|id="loadApproval"/);
  assert.match(ownerPage, /request\\.headers\\.Authorization="Bearer "\\+ownerSession\\.token/);

  assert.match(reviewerPage, /approverSession= null|approverSession=null/);
  assert.match(reviewerPage, /\/api\/login/);
  assert.match(reviewerPage, /\/api\/core\/tasks\//);
  assert.match(reviewerPage, /\/grant/);
  assert.match(reviewerPage, /assigned_approver_id!==approverSession\\.userId/);
  assert.doesNotMatch(reviewerPage, /AKSI_AUTH|ownerSession|ownerToken|\/browser\/sessions\/.*\/(click|type)/);
  assert.match(reviewerPage, /meta name="referrer" content="no-referrer"/);
  assert.match(reviewerPage, /target="_blank" rel="noopener noreferrer"/);
});

test('owner page requests approval without issuing a token and executes only with pasted token', () => {
  const source = fs.readFileSync('world/index.html', 'utf8');
  assert.match(source, /function currentTaskId\\(\\)/);
  assert.match(source, /id="assignedApproverId"/);
  assert.match(source, /id="approvalTokenInput"/);

  const requestStart = source.indexOf('async function requestApproval(action,payload)');
  const requestEnd = source.indexOf('$("browserClick").onclick', requestStart);
  assert.ok(requestStart >= 0 && requestEnd > requestStart, 'request approval handler must exist');
  const requestHandler = source.slice(requestStart, requestEnd);
  assert.match(requestHandler, /\/api\/agent\/browser\/sessions\/.*\/approval/);
  assert.match(requestHandler, /assignedApproverId/);
  assert.doesNotMatch(requestHandler, /\/grant|approval_token/, 'request creation must not grant or expose a token');

  const executeStart = source.indexOf('$("executeApprovedAction").onclick');
  const cancelStart = source.indexOf('$("cancelApproval").onclick', executeStart);
  assert.ok(executeStart >= 0 && cancelStart > executeStart, 'owner execution handler must exist');
  const executeHandler = source.slice(executeStart, cancelStart);
  assert.match(executeHandler, /approvalTokenInput/);
  assert.match(executeHandler, /\/api\/agent\/browser\/sessions\//);
  assert.match(executeHandler, /p\\.action==="browser\\.click"\\?"\\/click":"\\/type"/);
  assert.match(source, /server_binding:pendingApproval\\.binding/);
});
