'use strict';
const crypto = require('node:crypto');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium, firefox, webkit } = require('playwright');

const fixture = JSON.parse(fs.readFileSync('tests/fixtures/ed25519-speccheck.json', 'utf8'));
const STRICT_EXPECTED = [false, false, false, true, false, false, false, false, false, false, false, false];

test('vendored libsodium browser bundle matches the pinned upstream Git blob', () => {
  const bundlePath = 'vendor/libsodium-0.8.4/sodium.js';
  const bytes = fs.readFileSync(bundlePath);
  const header = Buffer.from('blob ' + bytes.length + '\\0', 'utf8');
  const actual = crypto.createHash('sha1').update(header).update(bytes).digest('hex');
  assert.equal(actual, '3ec431497855847a470fa48725ed87dd5eef9232');
});


function startServer() {
  const root = process.cwd();
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const file = path.resolve(root, '.' + pathname);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(file, (error, data) => {
      if (error) { res.writeHead(404).end(); return; }
      const type = file.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8';
      res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
      res.end(data);
    });
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({server,port:server.address().port})));
}

test('vendored libsodium strict Ed25519 passes SpecCheck and RFC 8032 in browser', async (t) => {
  const browserName = process.env.AKSI_BROWSER || 'chromium';
  const browserType = {chromium,firefox,webkit}[browserName];
  if (!browserType) throw new Error('Unsupported browser: ' + browserName);
  const {server,port} = await startServer();
  const browser = await browserType.launch({headless:true});
  try {
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:' + port + '/tests/ed25519-strict-vendor.html');
    await page.waitForFunction(() => !!window.AKSIED25519Strict);
    const info = await page.evaluate(() => window.AKSIED25519Strict.info());
    const observed = await page.evaluate(async vectors => {
      await window.AKSIED25519Strict.ready();
      return Promise.all(vectors.map(v => window.AKSIED25519Strict.verifyHex(v.message,v.signature,v.public_key)));
    }, fixture.vectors);
    t.diagnostic(browserName + ' ' + await browser.version());
    t.diagnostic(info.library + ' ' + info.version + '; profile ' + info.profile);
    t.diagnostic('strict bitmap: ' + observed.map(x => x ? 'V' : 'X').join(' '));
    assert.deepEqual(observed,STRICT_EXPECTED);

    const rfc = await page.evaluate(async () => {
      const pk='d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a';
      const sig='e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b';
      const changed=sig.slice(0,2)==='e5'?'e4'+sig.slice(2):sig;
      return [
        await window.AKSIED25519Strict.verifyHex('',sig,pk),
        await window.AKSIED25519Strict.verifyHex('',changed,pk),
        await window.AKSIED25519Strict.verifyHex('0',sig,pk)
      ];
    });
    assert.deepEqual(rfc,[true,false,false]);

    await page.addScriptTag({url:'http://127.0.0.1:' + port + '/aksi-receipt.js'});
    const receiptResult = await page.evaluate(async () => {
      const pair = await window.AKSI_RECEIPT.generateKeyPair();
      const receipt = await window.AKSI_RECEIPT.seal(
        { query: 'strict verifier integration', decision: 'ALLOWED', final_answer: 'verified' },
        pair.privateKey,
        pair.pubHex
      );
      const fingerprint = await window.AKSI_RECEIPT.fingerprintHex(pair.pubHex);
      const valid = await window.AKSI_RECEIPT.verify(receipt, null, fingerprint);
      const alteredSignature = receipt.signature.slice(0, 2) === '00'
        ? '01' + receipt.signature.slice(2)
        : '00' + receipt.signature.slice(2);
      const invalid = await window.AKSI_RECEIPT.verify(
        { ...receipt, signature: alteredSignature },
        null,
        fingerprint
      );
      return {
        valid: valid.ok && valid.signature_valid && valid.signer_trusted,
        invalidRejected: !invalid.ok && !invalid.signature_valid,
        privateKeyNonExtractable: pair.privateKey.extractable === false
      };
    });
    assert.deepEqual(receiptResult, {valid:true,invalidRejected:true,privateKeyNonExtractable:true});

    await page.addScriptTag({url:'http://127.0.0.1:' + port + '/aksi-crypto-provider.js'});
    await page.addScriptTag({url:'http://127.0.0.1:' + port + '/aksi-vai-receipts.js'});
    const vaiResult = await page.evaluate(async () => {
      const record = await window.AKSIVAI.create({
        intent: 'strict verifier integration',
        result: 'browser test result',
        status: 'OBSERVATION'
      });
      const signer = window.AKSIVAI.signer();
      const valid = await window.AKSIVAI.verify(record, undefined, signer.fingerprint);
      const changed = {
        ...record,
        signature: { ...record.signature, value: record.signature.value.slice(0, -4) + 'AAAA' }
      };
      const invalid = await window.AKSIVAI.verify(changed, undefined, signer.fingerprint);
      return {
        valid: valid.valid && valid.signature_valid === true && valid.signer_trusted,
        invalidRejected: invalid.valid === false && invalid.signature_valid === false,
        privateKeyNonExtractable: (await window.AKSICryptoProvider.getKeyPair(
          'aksi-vai-receipts-ed25519-v1',
          { algorithm: {name:'Ed25519'}, privateUsages: ['sign'] }
        )).privateKey.extractable === false
      };
    });
    assert.deepEqual(vaiResult, {valid:true,invalidRejected:true,privateKeyNonExtractable:true});
  } finally {
    await browser.close();
    server.close();
  }
});
