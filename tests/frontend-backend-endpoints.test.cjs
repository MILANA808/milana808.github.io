const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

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

  assert.match(ownerPage, /window\.AKSI_AUTH=\{owner:null\}/);
  assert.match(ownerPage, /Для входа владельца нужен HTTPS/);
  assert.match(ownerPage, /parsed\.protocol!=="https:"/);
  assert.match(ownerPage, /HTTP разрешён только для localhost/);
  assert.match(ownerPage, /id="approvalTokenInput"/);
  assert.match(ownerPage, /href="\/world\/approver\.html"/);
  assert.doesNotMatch(ownerPage, /approverUsername|approverPassword|approver\.token|AKSI_AUTH\.approver/);
  assert.doesNotMatch(ownerPage, /\$\("approverLogin"\)\.onclick/, "owner page must not bind a removed reviewer control");
  assert.match(ownerPage, /\$\("ownerLogout"\)\.onclick/, "owner logout handler must remain active");
  const logoutStart = ownerPage.indexOf('async function logout(role)');
  const logoutEnd = ownerPage.indexOf('$("ownerLogin").onclick', logoutStart);
  assert.ok(logoutStart >= 0 && logoutEnd > logoutStart, "owner logout implementation must exist");
  const logoutHandler = ownerPage.slice(logoutStart, logoutEnd);
  assert.ok(logoutHandler.indexOf('window.AKSI_AUTH[role]=null') < logoutHandler.indexOf('await fetch('), "local credentials must be cleared before optional remote logout");
  assert.doesNotMatch(ownerPage, /id="grantReviewedApproval"|id="loadApproval"/);
  assert.ok(ownerPage.includes('window.AKSI_AUTH[role]={token:data.token,user:data.user,apiOrigin:base}'), 'owner session must pin the login origin');
  assert.ok(ownerPage.includes('var base=ownerSession.apiOrigin'), 'owner API calls must use the session-bound origin');
  assert.ok((ownerPage.match(/redirect:"error"/g) || []).length >= 4, 'owner login, logout and authenticated API requests must reject redirects');
  assert.ok(ownerPage.includes('Object.assign({},request,{signal:controller.signal,redirect:"error"})'), 'owner API helpers must override caller redirect options');
  assert.ok(ownerPage.includes('var base=ownerSession&&ownerSession.apiOrigin'), 'browser action calls must not re-read the editable backend field after login');
  assert.ok(!ownerPage.includes('var base=$("backend").value.trim().replace'), 'authenticated agent calls must not derive their destination from the editable field');

  assert.match(reviewerPage, /approverSession=null/);
  assert.ok(reviewerPage.includes('var url=approverSession?approverSession.apiOrigin:(originOverride||base())'), 'reviewer requests must use the session-bound origin after login');
  assert.ok(reviewerPage.includes('apiOrigin:loginOrigin'), 'reviewer session must pin the login origin');
  assert.ok(reviewerPage.includes('current.apiOrigin+"/api/logout"'), 'reviewer logout must use the session-bound origin');
  assert.ok((reviewerPage.match(/redirect:"error"/g) || []).length >= 3, 'reviewer login, logout and authenticated requests must reject redirects');
  assert.ok(reviewerPage.includes('Object.assign({},opts,{redirect:"error"})'), 'reviewer API helper must override caller redirect options');
  assert.match(reviewerPage, /\/api\/login/);
  assert.match(reviewerPage, /\/api\/core\/tasks\//);
  assert.match(reviewerPage, /\/grant/);
  assert.match(reviewerPage, /assigned_approver_id!==approverSession\.userId/);
  assert.match(reviewerPage, /parsed\.protocol!=="https:"/);
  assert.match(reviewerPage, /HTTP разрешён только для localhost/);
  assert.doesNotMatch(reviewerPage, /AKSI_AUTH|ownerSession|ownerToken|\/browser\/sessions\/.*\/(click|type)/);
  assert.match(reviewerPage, /meta name="referrer" content="no-referrer"/);
  assert.match(ownerPage, /target="_blank" rel="noopener noreferrer"/);
});

test('owner page requests approval without issuing a token and executes only with pasted token', () => {
  const source = fs.readFileSync('world/index.html', 'utf8');
  assert.match(source, /function currentTaskId\(\)/);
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
  assert.match(executeHandler, /p\.action==="browser\.click"\?"\/click":"\/type"/);
  assert.match(source, /server_binding:pendingApproval\.binding/);
});

test('owner and reviewer inline JavaScript parses without execution', () => {
  for (const [path, expectedScripts] of [['world/index.html', 4], ['world/approver.html', 1]]) {
    const source = fs.readFileSync(path, 'utf8');
    const scripts = [...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(match => match[1]).filter(script => script.trim());
    assert.equal(scripts.length, expectedScripts, `${path} inline script count`);
    scripts.forEach((script, index) => new vm.Script(script, { filename: `${path} inline script ${index + 1}` }));
  }
});
