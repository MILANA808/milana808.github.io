const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const { makeLegacyVaultEntry } = require('./helpers/legacy-cortex-vault-fixture.cjs');

function loadKernel(values = new Map()) {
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

test('Cortex encrypts derived metadata at rest and decrypts it only in an authorized session', async () => {
  const values = new Map();
  const { kernel } = loadKernel(values);
  const password = 'new-strong-password-2026';
  const source = 'private metadata encryption regression fixture';
  await kernel.ingestDocument(source, password);
  const stored = JSON.parse(values.get('aksi:cortex:vault:v1'));
  assert.equal(stored.length, 1);
  assert.ok(stored[0].metaIvB64 && stored[0].metaCtB64);
  assert.equal(Object.hasOwn(stored[0], 'stateFlat'), false);
  assert.equal(Object.hasOwn(stored[0], 'previewHash'), false);
  assert.equal(Object.hasOwn(stored[0], 'chars'), false);
  assert.equal(JSON.stringify(stored).includes(source), false);

  kernel.clearSession();
  const reopened = loadKernel(values).kernel;
  reopened.setSessionPassword(password);
  const found = await reopened.resonantQuery(source);
  assert.equal(found.text, source);
  assert.equal(found.chars, source.length);
  const ranked = await reopened.rank(source, 5);
  assert.equal(ranked[0].chars, source.length);
  assert.equal(Object.hasOwn(reopened.listMeta()[0], 'previewHash'), false);

  reopened.setSessionPassword('wrong-password');
  await assert.rejects(reopened.resonantQuery(source));
});

test('Cortex legacy migration is explicit, atomic, and encrypts old derived metadata', async () => {
  const values = new Map();
  const oldPassword = 'legacy-old-password';
  const newPassword = 'new-strong-password-2026';
  const source = 'legacy private memory for migration';
  const legacyEntry = await makeLegacyVaultEntry(source, oldPassword);
  const storageKey = 'aksi:cortex:vault:v1';
  values.set(storageKey, JSON.stringify([legacyEntry]));
  const { kernel } = loadKernel(values);
  const before = values.get(storageKey);

  kernel.setSessionPassword(oldPassword);
  await assert.rejects(kernel.resonantQuery(source), /legacy plaintext metadata detected.*explicit 'кортекс миграция'/);
  await assert.rejects(kernel.rank(source, 5), /legacy plaintext metadata detected.*explicit 'кортекс миграция'/);
  assert.equal(values.get(storageKey), before, 'blocked legacy search must leave the vault byte-for-byte unchanged');

  await assert.rejects(kernel.migrateLegacyVault(oldPassword, newPassword, false), /confirmation required/);
  await assert.rejects(kernel.migrateLegacyVault('wrong-old-password', newPassword, true));
  assert.equal(values.get(storageKey), before, 'failed migration must not change stored data');

  const result = await kernel.migrateLegacyVault(oldPassword, newPassword, true);
  assert.equal(result.migrated, 1);
  const stored = JSON.parse(values.get(storageKey));
  assert.equal(stored.length, 1);
  assert.ok(stored[0].metaIvB64 && stored[0].metaCtB64);
  assert.equal(Object.hasOwn(stored[0], 'stateFlat'), false);
  assert.equal(Object.hasOwn(stored[0], 'previewHash'), false);
  assert.equal(Object.hasOwn(stored[0], 'chars'), false);
  assert.equal(JSON.stringify(stored).includes(oldPassword), false);

  kernel.clearSession();
  kernel.setSessionPassword(newPassword);
  const found = await kernel.resonantQuery(source);
  assert.equal(found.text, source);
  assert.equal(found.chars, source.length);

  kernel.setSessionPassword(oldPassword);
  await assert.rejects(kernel.resonantQuery(source));
});

test('AKSI Bot never persists Cortex passwords and uses a password input overlay', () => {
  const source = fs.readFileSync('aksi-bot.js', 'utf8');
  assert.match(source, /var cortexSessionPassword = ""/);
  assert.match(source, /input\.type = "password"/);
  assert.match(source, /migrateLegacyVault/);
  assert.match(source, /askSecret/);
  assert.doesNotMatch(source, /sessionStorage\.setItem\(["']aksi_cortex_pw/);
});
