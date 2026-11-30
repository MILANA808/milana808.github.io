const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

function loadKernel() {
  const values = new Map();
  const sandbox = {
    crypto: webcrypto, TextEncoder, TextDecoder, Uint8Array, ArrayBuffer,
    Promise, Date, Math, JSON, Object, String, Error, Array, btoa, atob,
    localStorage: {
      getItem: (key) => values.has(key) ? values.get(key) : null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: (key) => values.delete(key)
    }
  };
  sandbox.window = sandbox;
  vm.runInNewContext(fs.readFileSync('aksi-cortex-kernel.js', 'utf8'), sandbox, { filename: 'aksi-cortex-kernel.js' });
  return { kernel: new sandbox.AKSICortexKernel(), values };
}

test('Cortex requires a strong password for new documents', async () => {
  const { kernel } = loadKernel();
  await assert.rejects(kernel.ingestDocument('private note', ''), /at least 12 characters/);
  await assert.rejects(kernel.ingestDocument('private note', 'short'), /at least 12 characters/);
  await assert.rejects(kernel.resonantQuery('private note'), /no session password/);
});

test('Cortex legacy migration is explicit, atomic, and decrypts with the new password', async () => {
  const { kernel, values } = loadKernel();
  const oldPassword = 'legacy-old-password';
  const newPassword = 'new-strong-password-2026';
  const source = 'legacy private memory for migration';
  await kernel.ingestDocument(source, oldPassword);
  const storageKey = 'aksi:cortex:vault:v1';
  const before = values.get(storageKey);

  await assert.rejects(kernel.migrateLegacyVault(oldPassword, newPassword, false), /confirmation required/);
  await assert.rejects(kernel.migrateLegacyVault('wrong-old-password', newPassword, true));
  assert.equal(values.get(storageKey), before, 'failed migration must not change stored data');

  const result = await kernel.migrateLegacyVault(oldPassword, newPassword, true);
  assert.equal(result.migrated, 1);
  assert.notEqual(values.get(storageKey), before);

  kernel.clearSession();
  kernel.setSessionPassword(newPassword);
  const found = await kernel.resonantQuery(source);
  assert.equal(found.text, source);

  kernel.setSessionPassword(oldPassword);
  assert.equal(await kernel.resonantQuery(source), null);
});

test('AKSI Bot never persists Cortex passwords and uses a password input overlay', () => {
  const source = fs.readFileSync('aksi-bot.js', 'utf8');
  assert.match(source, /var cortexSessionPassword = ""/);
  assert.match(source, /input\.type = "password"/);
  assert.match(source, /migrateLegacyVault/);
  assert.match(source, /askSecret/);
  assert.doesNotMatch(source, /sessionStorage\.setItem\(["']aksi_cortex_pw/);
});
