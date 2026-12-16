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

test('Browser Actions separates requester and assigned approver sessions', () => {
  const source = fs.readFileSync('world/index.html', 'utf8');
  assert.match(source, /window\.AKSI_AUTH=\{owner:null,approver:null\}/);
  assert.match(source, /request\.headers\.Authorization="Bearer "\+ownerSession\.token/);
  assert.match(source, /window\.AKSI_TASK_ID=taskId/);
  assert.match(source, /function currentTaskId\(\)/);
  assert.match(source, /id="assignedApproverId"/);
  assert.match(source, /id="reviewTaskId"/);
  assert.match(source, /id="reviewApprovalId"/);
  assert.match(source, /id="approvalTokenInput"/);

  const requestStart = source.indexOf('async function requestApproval(action,payload)');
  const requestEnd = source.indexOf('$("browserClick").onclick', requestStart);
  assert.ok(requestStart >= 0 && requestEnd > requestStart, 'request approval handler must exist');
  const requestHandler = source.slice(requestStart, requestEnd);
  assert.match(requestHandler, /\/api\/agent\/browser\/sessions\/.*\/approval/);
  assert.match(requestHandler, /assignedApproverId/);
  assert.doesNotMatch(requestHandler, /approver\.token|\/grant|approval_token/, 'request creation must not grant or expose a token');

  const loadStart = source.indexOf('$("loadApproval").onclick');
  const grantStart = source.indexOf('$("grantReviewedApproval").onclick', loadStart);
  const ownerExecuteStart = source.indexOf('$("executeApprovedAction").onclick', grantStart);
  assert.ok(loadStart >= 0 && grantStart > loadStart && ownerExecuteStart > grantStart, 'separate reviewer and owner handlers must exist');

  const loadHandler = source.slice(loadStart, grantStart);
  assert.match(loadHandler, /\/api\/core\/tasks\/.*\/approval\//);
  assert.match(loadHandler, /approver\.token/);
  assert.match(loadHandler, /assigned_approver_id!==approver\.user\.id/);

  const grantHandler = source.slice(grantStart, ownerExecuteStart);
  assert.match(grantHandler, /\/grant/);
  assert.match(grantHandler, /approver\.token/);
  assert.doesNotMatch(grantHandler, /\/browser\/sessions\/.*\/(click|type)/, 'approver must not execute the browser action');

  const executeHandler = source.slice(ownerExecuteStart, source.indexOf('$("cancelApproval").onclick', ownerExecuteStart));
  assert.match(executeHandler, /approvalTokenInput/);
  assert.match(executeHandler, /\/api\/agent\/browser\/sessions\//);
  assert.match(executeHandler, /p\.action==="browser\.click"\?"\/click":"\/type"/);
  assert.match(source, /server_binding:pendingApproval\.binding/);
});
