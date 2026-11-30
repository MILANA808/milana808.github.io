const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

for (const file of ['matrix/app.js', 'matrix-app-v6.js']) {
  test(file + ' uses shared non-extractable signing identity and demo ID', () => {
    const source = fs.readFileSync(file, 'utf8');
    assert.match(source, /loadCryptoProvider/);
    assert.match(source, /provider\.getKeyPair/);
    assert.match(source, /provider\.importKeyPair/);
    assert.match(source, /idbDelete\(["']keys["'],\s*["']ecdsa["']\)/);
    assert.match(source, /demo_id:\s*DEMO_ID/);
    assert.doesNotMatch(source, /did:aksi:ed25519/);
    assert.doesNotMatch(source, /crypto\.subtle\.generateKey/);
    assert.doesNotMatch(source, /exportKey\(["']jwk["'],\s*keyPair\.privateKey/);
    assert.doesNotMatch(source, /Function\s*\(/);
  });
}
