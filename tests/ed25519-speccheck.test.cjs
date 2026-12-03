'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createPublicKey, verify } = require('node:crypto');
const fixture = JSON.parse(fs.readFileSync('tests/fixtures/ed25519-speccheck.json', 'utf8'));
const PREFIX = Buffer.from('302a300506032b6570032100', 'hex');
function verifyVector(v) {
  const pk = Buffer.from(v.public_key, 'hex');
  const sig = Buffer.from(v.signature, 'hex');
  if (pk.length !== 32 || sig.length !== 64) throw new Error('Malformed vector ' + v.id);
  const key = createPublicKey({key: Buffer.concat([PREFIX, pk]), format:'der', type:'spki'});
  return verify(null, Buffer.from(v.message, 'hex'), key, sig);
}
test('fixture provenance and shape', () => {
  assert.equal(fixture.schema, 'aksi-ed25519-speccheck-fixture-v1');
  assert.equal(fixture.source.license, 'Apache-2.0');
  assert.equal(fixture.vectors.length, 12);
  for (const [i,v] of fixture.vectors.entries()) {
    assert.equal(v.id, i);
    assert.match(v.message, /^(?:[0-9a-f]{2})+$/);
    assert.match(v.public_key, /^[0-9a-f]{64}$/);
    assert.match(v.signature, /^[0-9a-f]{128}$/);
    assert.equal(typeof v.expected_baseline_accept, 'boolean');
  }
});
test('Node/OpenSSL matches recorded upstream PyCA/OpenSSL-3.0 behavior', (t) => {
  t.diagnostic('Node '+process.version+'; OpenSSL '+(process.versions.openssl || 'unknown'));
  t.diagnostic('Characterization only; this is not a normative strict-security profile.');
  const observed = fixture.vectors.map(verifyVector);
  for (const [i,v] of fixture.vectors.entries()) {
    assert.equal(observed[i], v.expected_baseline_accept, 'Vector '+i+' behavior changed; review before updating baseline');
  }
  t.diagnostic('Acceptance bitmap 0..11: '+observed.map(x=>x?'V':'X').join(' '));
});
test('RFC 8032 Test 1 passes and one-bit signature mutation fails', () => {
  const pk='d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a';
  const sig='e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b';
  const key=createPublicKey({key:Buffer.concat([PREFIX,Buffer.from(pk,'hex')]),format:'der',type:'spki'});
  assert.equal(verify(null,Buffer.alloc(0),key,Buffer.from(sig,'hex')),true);
  const altered=Buffer.from(sig,'hex'); altered[0]^=1;
  assert.equal(verify(null,Buffer.alloc(0),key,altered),false);
});
