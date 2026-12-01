const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");
const vm = require("node:vm");
const fs = require("node:fs");
const { createKernel } = require("../modules/aksi-system-kernel.js");
const { create: createAgent } = require("../modules/aksi-agent-orchestrator.js");
const { create: createReflection } = require("../modules/aksi-agent-reflection.js");

(async () => {
  const storage = new Map();
  let storageBlocked = false;
  const sandbox = {
    crypto: webcrypto, TextEncoder, TextDecoder, Uint8Array, Math, Date, JSON,
    Map, Array, Object, String, Number, Promise, Error,
    CustomEvent: class CustomEvent { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } },
    window: { dispatchEvent() {} },
    localStorage: {
      getItem(key) { return storage.has(key) ? storage.get(key) : null; },
      setItem(key, value) {
        if (storageBlocked) {
          const error = new Error("Storage quota exceeded");
          error.name = "QuotaExceededError";
          throw error;
        }
        storage.set(key, String(value));
      },
      removeItem(key) { storage.delete(key); }
    }
  };
  vm.runInNewContext(fs.readFileSync("aksi-core-v3.js", "utf8"), sandbox, { filename: "aksi-core-v3.js" });
  const core = sandbox.window.AKSICoreV3;
  const left = JSON.parse('{"claim":"same","__proto__":{"proof":"left"}}');
  const right = JSON.parse('{"claim":"same","__proto__":{"proof":"right"}}');
  assert.notEqual(core.canonical(left), core.canonical(right), "canonicalization must preserve own __proto__ data properties");
  assert.notEqual(await core.sha256(left), await core.sha256(right), "different own __proto__ values must produce different digests");
  const signingKeys = await core.generateSigningKey();
  assert.equal(signingKeys.privateKey.extractable, false, "private signing keys must not be exportable by default");
  const signedPayload = { claim: "AKSI test receipt", value: 42 };
  const signature = await core.signReceipt(signedPayload, signingKeys.privateKey);
  assert.equal(await core.verifyReceipt(signedPayload, signature, signingKeys.publicKey), true);
  await assert.rejects(webcrypto.subtle.exportKey("pkcs8", signingKeys.privateKey));
  assert.equal(core.collapse([0, 1], ""), 1, "zero-probability candidates must never be selected for an empty seed");
  assert.equal(core.collapse([0, 1], "seed"), 1, "zero-probability candidates must never be selected");
  assert.throws(() => core.collapse([0, 0], "seed"), /positive finite value/);

  storageBlocked = true;
  const resilient = await core.run("storage failure", [{
    text: "Результат сохранён в памяти процесса",
    evidence: 1,
    coherence: 1,
    agreement: 1,
    freshness: 1,
    provenance: 1
  }], { seed: "storage-test" });
  assert.equal(resilient.result.answer, "Результат сохранён в памяти процесса", "storage failure must not discard a computed answer");
  assert.equal(resilient.memory.enabled, true);
  assert.equal(resilient.memory.persisted, false, "failed persistence must be reported honestly");
  assert.equal(resilient.memory.error.name, "QuotaExceededError");
  storageBlocked = false;

  const kernel = createKernel({ maxConcurrentTasks: 1, maxQueuedTasks: 4, defaultTimeoutMs: 1000 });
  kernel.register({ id: "test.ready", version: "1", init: async () => ({ available: true }) });
  await kernel.boot();
  const agent = createAgent({ kernel, maxSteps: 3 });
  const seen = [];
  agent.registerAction("memory.write", {
    sideEffect: true,
    run: async input => { seen.push(input.nested.value); return { saved: input.nested.value }; },
    verify: result => result.saved === "original"
  });
  const planInput = { nested: { value: "original" } };
  const sparseInput = [];
  sparseInput.length = 1;
  await assert.rejects(agent.execute([{ action: "memory.write", input: { value: sparseInput } }]), /arrays must not contain holes/);
  await assert.rejects(agent.execute([{ action: "memory.write", input: { value: NaN } }]), /numbers must be finite/);
  const symbolInput = { value: "ok", [Symbol("hidden")]: "not serialized" };
  await assert.rejects(agent.execute([{ action: "memory.write", input: symbolInput }]), /symbol properties/);
  const blocked = await agent.execute([{ action: "memory.write", input: planInput }]);
  assert.equal(blocked.status, "blocked", "sideEffect actions require approval even if requiresApproval was not set");
  assert.equal(seen.length, 0);

  const approved = await agent.execute([{ action: "memory.write", input: planInput }], {
    approve: async request => {
      assert.equal(Object.isFrozen(request.input), true);
      assert.equal(Object.isFrozen(request.input.nested), true);
      request.input.nested.value = "tampered";
      planInput.nested.value = "mutated-after-plan";
      return true;
    }
  });
  assert.equal(approved.status, "completed");
  assert.deepEqual(seen, ["original"], "the action must receive the exact immutable input approved by the callback");
  assert.equal(approved.results[0].value.saved, "original");

  let networkAllowed = false;
  const policyAgent = createAgent({
    kernel,
    policyName: "sovereign",
    policyFirewall: {
      decide: (policy, capability) => ({
        allowed: policy === "sovereign" && capability === "network" && networkAllowed,
        reason: networkAllowed ? "explicitly_allowed" : "denied_by_default"
      })
    }
  });
  let networkCalls = 0;
  policyAgent.registerAction("network.fetch", {
    capability: "network",
    run: async () => { networkCalls += 1; return { fetched: true }; }
  });
  const deniedNetwork = await policyAgent.execute([{ action: "network.fetch" }]);
  assert.equal(deniedNetwork.status, "blocked", "capability policy must deny network by default");
  assert.equal(deniedNetwork.results[0].reason, "policy_denied");
  assert.equal(networkCalls, 0);
  networkAllowed = true;
  const allowedNetwork = await policyAgent.execute([{ action: "network.fetch" }]);
  assert.equal(allowedNetwork.status, "completed", "an explicitly allowed capability may execute");
  assert.equal(networkCalls, 1);

  const noFirewallAgent = createAgent({ kernel });
  noFirewallAgent.registerAction("network.without-firewall", {
    capability: "network",
    run: async () => { networkCalls += 1; return { fetched: true }; }
  });
  const noFirewall = await noFirewallAgent.execute([{ action: "network.without-firewall" }]);
  assert.equal(noFirewall.status, "blocked", "capability-bearing actions must fail closed if the firewall is absent");
  assert.equal(networkCalls, 1);

  const fallbackAgent = createAgent({
    kernel,
    reflection: createReflection(),
    policyFirewall: { decide: () => ({ allowed: false, reason: "denied_by_default" }) }
  });
  let fallbackNetworkCalls = 0;
  fallbackAgent.registerAction("network.fallback", {
    capability: "network",
    run: async () => { fallbackNetworkCalls += 1; return { ok: true }; },
    verify: result => result.ok === true
  });
  fallbackAgent.registerAction("local.primary", {
    fallbackSafe: true,
    fallbackAction: "network.fallback",
    run: async () => { throw new Error("primary failed"); },
    verify: () => true
  });
  const deniedFallback = await fallbackAgent.execute([{ action: "local.primary" }]);
  assert.equal(deniedFallback.status, "failed");
  assert.equal(deniedFallback.results[0].reflection.fallback_reason, "fallback_policy_denied");
  assert.equal(fallbackNetworkCalls, 0, "reflection fallback must not bypass capability policy");

  console.log("AKSI P0 hardening regression tests: OK");
})().catch(error => { console.error(error); process.exitCode = 1; });
