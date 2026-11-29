const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('admin UI never prefills or persists the default admin token', () => {
  const html = fs.readFileSync('admin/index.html', 'utf8');
  assert.doesNotMatch(html, /aksi-admin-dev/);
  assert.match(html, /tokEl\.value=''/);
  assert.match(html, /localStorage\.removeItem\('AKSI_ADMIN_TOKEN'\)/);
  assert.doesNotMatch(html, /localStorage\.setItem\('AKSI_ADMIN_TOKEN'/);
});
