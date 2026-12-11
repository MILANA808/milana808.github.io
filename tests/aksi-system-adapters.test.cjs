"use strict";
const assert = require("node:assert/strict");
require("../bridge/aksi-system-bridge.js");
require("../aksi-math-intelligence.js");
require("../aksi-polynomial-proof.js");
globalThis.AKSI_BOT = {
  think: async query => ({ text: "bot:" + query, source: "test-bot" })
};
require("../aksi-system-adapters.js");

(async () => {
  const api = globalThis.AKSI_SYSTEM_API;
  assert.ok(api, "system API is exposed");
  assert.deepEqual(api.initialized.registered.sort(), ["bot.think", "math.solve", "proof.polynomial"]);

  const math = await api.solveMath("одна треть плюс одна шестая");
  assert.equal(math.ok, true);
  assert.equal(math.output.value, "1/2");
  assert.equal(api.verifyMath(math.output.certificate).ok, true);
  assert.equal(math.evidence.outcome, "SUCCESS");
  assert.equal(typeof math.evidence.output_hash, "string");

  const proof = await api.provePolynomial("(x+y)^2 = x^2 + 2*x*y + y^2");
  assert.equal(proof.ok, true);
  assert.equal(proof.output.status, "ALGEBRAIC_IDENTITY_PROVED");
  assert.equal(api.verifyPolynomial(proof.output.certificate).ok, true);

  const bot = await api.runBot("Проверка общей шины");
  assert.equal(bot.ok, true);
  assert.equal(bot.output.source, "test-bot");

  const health = await api.health();
  assert.equal(health.overall, "healthy");
  assert.equal(health.count, 3);

  console.log("AKSI System Adapters: bot + exact math + polynomial proof through one bridge — passed");
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
