const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('Cortex session does not fall back to a hard-coded default password', () => {
  const source = fs.readFileSync('aksi-bot.js', 'utf8');
  assert.doesNotMatch(source, /DEFAULT_CORTEX_PW/);
  assert.match(source, /if \(!G\.AKSI_CORTEX_KERNEL \|\| !cortexPw\(\)\) return null/);
  assert.match(source, /sessionStorage\.removeItem\("aksi_cortex_pw"\)/);
});

test('Organism page never embeds or falls back to the legacy default password', () => {
  const html = fs.readFileSync('organism.html', 'utf8');
  assert.doesNotMatch(html, /id=["']pw["'][^>]*value=/i);
  assert.doesNotMatch(html, /\.value\s*\|\|\s*["']aksi["']/);
  assert.doesNotMatch(html, /password\s*\|\|\s*["']aksi["']/);
  assert.match(html, /Введите прежний пароль вручную/);
  assert.match(html, /password\.length<12/);
});

test('Organism vault APIs require an explicit password and clear stale sessions on empty search', () => {
  const source = fs.readFileSync('aksi-organism.js', 'utf8');
  assert.match(source, /String\(password\)\.length < 12/);
  assert.match(source, /if \(!password\)\s*\{\s*K\.clearSession\(\)/);
  assert.match(source, /an explicit legacy password is required to search the vault/);
  assert.doesNotMatch(source, /if \(password\) K\.setSessionPassword/);
});

test('Organism clears the session password when legacy vault decryption fails', async () => {
  const source = fs.readFileSync('aksi-organism.js', 'utf8');
  const kernel = {
    size: 1,
    password: null,
    cleared: false,
    setSessionPassword(password) { this.password = password; this.cleared = false; },
    clearSession() { this.password = null; this.cleared = true; },
    async resonantQuery() { throw new Error('decryption failed'); },
    rank() { return []; }
  };
  const window = { AKSI_CORTEX_KERNEL: kernel };
  vm.runInNewContext(source, { window, Date, Math });
  await assert.rejects(
    window.AKSI_STACK.vaultSearch('query', 'wrong-legacy-password'),
    /decryption failed/
  );
  assert.equal(kernel.password, null);
  assert.equal(kernel.cleared, true);
});

test('both published Cortex kernel entrypoints use the same encrypted-metadata implementation', () => {
  const lower = fs.readFileSync('aksi-cortex-kernel.js', 'utf8');
  const upper = fs.readFileSync('AKSICortexKernel.js', 'utf8');
  assert.equal(upper, lower);
  assert.match(lower, /metaIvB64/);
  assert.match(lower, /metaCtB64/);
  assert.doesNotMatch(lower, /stateFlat: stateToFlat\(state\), previewHash: previewHash, chars: piece\.length/);
});
