"use strict";
const assert = require("node:assert/strict");
const bridge = require("../bridge/aksi-system-bridge.js");

(async () => {
  assert.equal(bridge.protocol, "AKSI-SYSTEM-BRIDGE/2");
  assert.equal(bridge.manifest().safety.includes("no-code-mutation"), true);

  let runs = 0;
  bridge.register("math", {
    health: async () => ({ ok: true }),
    execute: async (input) => ({ value: input.a + input.b })
  });
  const result = await bridge.call("math", { a: 2, b: 3 });
  assert.equal(result.ok, true);
  assert.deepEqual(result.output, { value: 5 });
  assert.equal(result.evidence.outcome, "SUCCESS");
  assert.equal(typeof result.evidence.output_hash, "string");

  bridge.register("flaky", {
    execute: async () => {
      runs++;
      if (runs === 1) throw new Error("temporary");
      return "recovered";
    }
  }, { retries: 1 });
  const retried = await bridge.call("flaky", {}, { idempotent: true });
  assert.equal(retried.ok, true);
  assert.equal(runs, 2);
  assert.equal(retried.evidence.attempts, 2);

  runs = 0;
  bridge.register("unsafe-retry", {
    execute: async () => { runs++; throw new Error("must not retry"); }
  }, { retries: 3 });
  const notRetried = await bridge.call("unsafe-retry", {}, { idempotent: false });
  assert.equal(notRetried.ok, false);
  assert.equal(runs, 1);

  let recoveryCount = 0;
  bridge.register("recoverable", {
    execute: async () => { throw new Error("offline"); },
    recover: async () => { recoveryCount++; return "reset"; },
    health: async () => true
  });
  await bridge.call("recoverable", {});
  const recovered = await bridge.recover("recoverable");
  assert.equal(recovered.ok, true);
  assert.equal(recoveryCount, 1);

  const health = await bridge.health();
  assert.equal(health.count, 4);
  assert.equal(health.adapters.find(x => x.name === "math").status, "healthy");
  assert.equal(bridge.history(20).length >= 4, true);

  const events = [];
  const off = bridge.on("call.completed", event => events.push(event));
  await bridge.call("math", { a: 1, b: 1 });
  off();
  assert.equal(events.length, 1);

  console.log("AKSI System Bridge v2: registry, execution, evidence, retries, recovery, health and events — passed");
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
