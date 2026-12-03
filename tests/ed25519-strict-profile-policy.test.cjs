'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('proposed AKSI Ed25519 strict policy is documented without claiming runtime enforcement', () => {
  const policy = fs.readFileSync('docs/AKSI-ED25519-STRICT-PROFILE-V1.md', 'utf8');
  assert.match(policy, /Status:\*\* proposed security policy; not yet implemented/);
  assert.match(policy, /X X X V X X X X X X X X/);
  assert.match(policy, /policy target, not a result from the current AKSI production verifier/);
  assert.match(policy, /Node WebCrypto results are not browser certification/);
  assert.match(policy, /Do not write custom curve arithmetic or point-decompression code for production/);
});
