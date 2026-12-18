const assert=require('assert'),fs=require('fs');
const html=fs.readFileSync('world/index.html','utf8');
for(const s of ['AKSI Runtime','agentGoal','/api/agent/tasks','AKSI_RUNTIME','/aksi-runtime.js','/superpose/']) assert.ok(html.includes(s), 'missing '+s);
assert.ok(fs.existsSync('aksi-runtime.js'));
assert.ok(fs.existsSync('README_AKSI_WORLD.md'));
assert.ok(html.includes('Не AGI') || html.includes('Не новый foundation model'));
assert.ok(html.includes('Browser Actions'));
assert.ok(html.includes('/api/agent/browser/sessions'));
assert.ok(html.includes('/api/core/tasks/'));

assert.ok(html.includes('"/api/agent/browser/sessions/"+encodeURIComponent(sid)+"/approval"'), "browser approvals must be created with server-side session binding");
assert.ok(html.includes("selector:payload.selector"), "approval request must bind the exact selector");
assert.ok(html.includes("approvalBody.text=payload.text"), "typing approval must bind the exact text");
assert.ok(html.includes("approvalBody.submit=!!payload.submit"), "typing approval must bind the submit flag");
assert.ok(!html.includes('"/api/core/tasks/"+encodeURIComponent(id)+"/approval",{method:"POST"'), "Browser Actions must not request an unbound generic approval");
assert.ok(html.includes('href="/world/approver.html"'), "owner page must link to the reviewer-only page");
assert.ok(!html.includes('id="grantReviewedApproval"'), "owner page must not contain reviewer grant controls");
assert.ok(!html.includes('id="loadApproval"'), "owner page must not contain reviewer login or load controls");
const reviewer=fs.readFileSync('world/approver.html','utf8');
assert.ok(reviewer.includes('id="grant"'), "reviewer-only page must provide explicit grant control");
assert.ok(reviewer.includes('/api/core/tasks/'), "reviewer page must load persisted approval details");
assert.ok(!reviewer.includes('AKSI_AUTH'), "reviewer page must not share owner auth object");
assert.ok(html.includes('id="approvalTokenInput"'), "owner must receive the one-time token separately");
assert.ok(reviewer.includes('id="details"'), "approver must see server-persisted action details");
assert.ok(html.includes('id="cancelApproval"'), "owner must be able to revoke a pending request");

console.log('AKSI World surface test: OK');