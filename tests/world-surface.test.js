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
assert.ok(html.includes('id="grantReviewedApproval"'), "assigned approver must have a separate explicit grant control");
assert.ok(html.includes('id="loadApproval"'), "approver must load details from the server in their own session");
assert.ok(html.includes('id="approvalTokenInput"'), "owner must receive the one-time token separately");
assert.ok(html.includes('id="reviewApprovalDetails"'), "approver must see server-persisted action details");
assert.ok(html.includes('id="cancelApproval"'), "owner must be able to revoke a pending request");

console.log('AKSI World surface test: OK');