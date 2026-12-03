'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { build } = require('esbuild');
const { chromium, firefox, webkit } = require('playwright');

const fixture = JSON.parse(fs.readFileSync('tests/fixtures/ed25519-speccheck.json', 'utf8'));
const STRICT_EXPECTED = [false, false, false, true, false, false, false, false, false, false, false, false];

test('real browser: libsodium WASM matches AKSI strict Ed25519 profile and RFC 8032 KAT', async (t) => {
  const bundlePath = '/tmp/aksi-ed25519-strict-browser.js';
  await build({
    stdin: {
      contents: `
        import sodium from 'libsodium-wrappers';
        globalThis.AKSIEd25519StrictReady = sodium.ready.then(() => {
          globalThis.AKSIEd25519Strict = {
            libraryVersion: 'libsodium-wrappers 0.8.4 (CI-pinned)' + (typeof sodium.sodium_version_string === 'function' ? '; libsodium ' + sodium.sodium_version_string() : '; libsodium version API unavailable'),
            verify(signature, message, publicKey) {
              try { return sodium.crypto_sign_verify_detached(signature, message, publicKey); }
              catch { return false; }
            }
          };
          return true;
        });
      `,
      resolveDir: process.cwd(),
      sourcefile: 'aksi-ed25519-strict-browser-entry.js',
      loader: 'js'
    },
    bundle: true,
    platform: 'browser',
    format: 'iife',
    target: 'es2022',
    outfile: bundlePath
  });

  const browserName = process.env.AKSI_BROWSER || 'chromium';
  const browserType = { chromium, firefox, webkit }[browserName];
  if (!browserType) throw new Error('Unsupported browser: ' + browserName);
  const browser = await browserType.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><meta charset="utf-8"><title>AKSI Ed25519 strict conformance</title>');
    await page.addScriptTag({ path: bundlePath });
    await page.waitForFunction(() => globalThis.AKSIEd25519StrictReady);
    const observed = await page.evaluate((vectors) => vectors.map(v =>
      globalThis.AKSIEd25519Strict.verify(
        Uint8Array.from(v.signature.match(/../g), x => parseInt(x, 16)),
        Uint8Array.from(v.message.match(/../g), x => parseInt(x, 16)),
        Uint8Array.from(v.public_key.match(/../g), x => parseInt(x, 16))
      )
    ), fixture.vectors);
    t.diagnostic(browserName + ' ' + (await browser.version()));
    t.diagnostic(await page.evaluate(() => globalThis.AKSIEd25519Strict.libraryVersion));
    t.diagnostic('strict bitmap: ' + observed.map(x => x ? 'V' : 'X').join(' '));
    assert.deepEqual(observed, STRICT_EXPECTED);

    const rfc = await page.evaluate(() => {
      const hex = s => Uint8Array.from(s.match(/../g), x => parseInt(x, 16));
      const pk = hex('d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a');
      const sig = hex('e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b');
      const changed = sig.slice(); changed[0] ^= 1;
      return [
        globalThis.AKSIEd25519Strict.verify(sig, new Uint8Array(), pk),
        globalThis.AKSIEd25519Strict.verify(changed, new Uint8Array(), pk)
      ];
    });
    assert.deepEqual(rfc, [true, false]);
  } finally {
    await browser.close();
  }
});
