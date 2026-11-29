const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('message vault migrates its AES key to non-extractable IndexedDB storage', () => {
  const html = fs.readFileSync('messages/index.html', 'utf8');
  assert.match(html, /indexedDB\.open\(KEY_DB,1\)/);
  assert.match(html, /generateKey\(\{name:'AES-GCM',length:256\},false/);
  assert.match(html, /importKey\('raw',unb64\(raw\),\{name:'AES-GCM'\},false/);
  assert.match(html, /localStorage\.removeItem\('AKSI_E2E_KEY'\)/);
  assert.doesNotMatch(html, /exportKey\('raw'/);
  assert.match(html, /не межпользовательский или многодевайсный E2E/);
});
