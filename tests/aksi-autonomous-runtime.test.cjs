const assert = require("node:assert/strict");
const Runtime = require("../modules/aksi-autonomous-runtime.js");
const Kernel = require("../modules/aksi-system-kernel.js");
const Orchestrator = require("../modules/aksi-agent-orchestrator.js");
const Planner = require("../modules/aksi-agent-planner.js");
const SelfModel = require("../modules/aksi-self-model.js");
const store = new Map();
const storage = { getItem: key => store.get(key) || null, setItem: (key, value) => store.set(key, value) };
const math = {
  version: "test-math",
  isMathIntent: q => /[0-9].*[+*/-]/.test(q),
  solve: expression => ({ ok: true, exact: true, value: "4", certificate: { input: expression } }),
  verify: certificate => ({ ok: certificate.input === "посчитай 2+2" })
};
const proof = {
  version: "test-proof",
  isIdentityIntent: q => /докажи/i.test(q),
  prove: identity => ({ ok: true, identity, certificate: { identity } }),
  verify: certificate => ({ ok: certificate.identity === "докажи тождество x=x" })
};
const bot = { version: "test-bot", think: async prompt => ({ text: "Ответ: " + prompt, source: "test" }) };
(async () => {
  const runtime = Runtime.create({ kernelModule: Kernel, orchestratorModule: Orchestrator, plannerModule: Planner, selfModelModule: SelfModel, math, proof, bot, storage });
  const boot = await runtime.init();
  assert.equal(boot.kernel.state, "ready");
  const calculation = await runtime.run("посчитай 2+2");
  assert.equal(calculation.report.status, "completed");
  assert.equal(calculation.report.results[0].verification.status, "passed");
  assert.equal(calculation.report.results[0].value.value, "4");
  const answer = await runtime.run("объясни что такое математика");
  assert.equal(answer.report.status, "completed");
  assert.match(answer.report.results[0].value.text, /математика/);
  const identity = await runtime.run("докажи тождество x=x");
  assert.equal(identity.report.status, "completed");
  assert.equal(identity.report.results[0].verification.status, "passed");
  const save = await runtime.run("запомни факт: AKSI — проект");
  assert.equal(save.report.status, "blocked");
  const approved = await runtime.run("запомни факт: AKSI — проект", { approve: async () => true });
  assert.equal(approved.report.status, "completed");
  const read = await runtime.run("что ты знаешь о AKSI");
  assert.equal(read.report.results[0].value.items.length, 1);
  assert.equal(runtime.inspect().runtime.modules_total, 4);
  console.log("AKSI autonomous runtime tests: OK");
})().catch(error => { console.error(error); process.exitCode = 1; });
