const assert = require('node:assert/strict');
require('../aksi-math-intelligence.js');
require('../aksi-polynomial-proof.js');
const runtime = require('../aksi-independent-runtime.js');
require('../bridge/aksi-system-bridge.js');
require('../aksi-system-adapters.js');

(async () => {
  const manifest = runtime.manifest();
  assert.equal(manifest.external_model_required, false);
  assert.equal(manifest.network_required, false);

  const math = await runtime.run('одна треть плюс одна шестая');
  assert.equal(math.status, 'COMPLETED');
  assert.equal(math.decision, 'EXACT_COMPUTATION_REPLAY_VERIFIED');
  assert.equal(math.output.value, '1/2');
  assert.equal(math.output.verification.ok, true);
  assert.equal(math.model_used, false);

  const proof = await runtime.run('Докажи, что (x+y)^2 равно x^2 + 2*x*y + y^2');
  assert.equal(proof.status, 'COMPLETED', JSON.stringify(proof));
  assert.equal(proof.decision, 'ALGEBRAIC_IDENTITY_REPLAY_VERIFIED');
  assert.equal(proof.output.verification.ok, true);

  const equivalentPhrase = await runtime.run('Докажи, что x тождественно равно x');
  assert.equal(equivalentPhrase.status, 'COMPLETED', JSON.stringify(equivalentPhrase));
  assert.equal(equivalentPhrase.decision, 'ALGEBRAIC_IDENTITY_REPLAY_VERIFIED');

  const falseProof = await runtime.run('Докажи, что x^2 равно x^3');
  assert.equal(falseProof.decision, 'NOT_IDENTICAL');
  assert.equal(falseProof.output.identity, false);
  assert.equal(falseProof.output.verification.ok, true);

  const saved = await runtime.run('запомни: тестовая запись');
  assert.equal(saved.output.durable, false);
  const recalled = await runtime.run('вспомни: тестовая запись');
  assert.equal(recalled.output.count, 1);

  const unknown = await runtime.run('Объясни причины неизвестного исторического события');
  assert.equal(unknown.status, 'ABSTAINED');
  assert.equal(unknown.model_used, false);

  const research = await runtime.run('исследуй: актуальные научные публикации');
  assert.equal(research.decision, 'SOURCE_ACCESS_REQUIRED');

  const bridged = await globalThis.AKSI_SYSTEM_API.runIndependent('одна треть плюс одна шестая');
  assert.equal(bridged.ok, true);
  assert.equal(bridged.output.output.value, '1/2');

  const invalid = await runtime.run(' ');
  assert.equal(invalid.status, 'REJECTED');

  const tooLong = await runtime.run('x'.repeat(513));
  assert.equal(tooLong.status, 'REJECTED');

  console.log('AKSI Independent Runtime: 10 test groups passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
