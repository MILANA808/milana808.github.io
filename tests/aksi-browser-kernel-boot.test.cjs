const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { createKernel } = require("../modules/aksi-system-kernel.js");

async function main() {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const kernelScript = html.indexOf('/modules/aksi-system-kernel.js');
  const bootScript = html.indexOf('/system/aksi-boot.js');
  assert.ok(kernelScript >= 0, "homepage must load the browser kernel");
  assert.ok(bootScript > kernelScript, "homepage must load the kernel before its bootstrap");
  assert.match(html, /id=["']aksiKernelStatus["']/, "homepage must expose the kernel status panel");

  const panel = { textContent: "" };
  const handlers = {};
  const button = { addEventListener(type, handler) { handlers[type] = handler; } };
  const document = {
    readyState: "complete",
    getElementById(id) {
      if (id === "aksiKernelStatus") return panel;
      if (id === "aksiKernelHealth") return button;
      return null;
    },
    addEventListener() {}
  };
  const registeredActions = [];
  const agent = {
    registerAction(id) { registeredActions.push(id); },
    execute: async () => ({ status: "completed" }),
    status: () => ({ ready: true })
  };

  const context = {
    document,
    AKSISystemKernel: { createKernel },
    AKSIClaimEvidence: { prepareCandidates() {}, assess() {} },
    AKSIAnswerRouter: { version: "test", answer: async () => ({ handled: true, text: "ok" }) },
    AKSIAgentOrchestrator: { version: "test", create: () => agent },
    AKSIAgentReflection: { create: () => ({}) },
    AKSICalculator: { evaluate: () => ({ ok: true, expression: "1+1", value: 2, formatted: "2" }) },
    AKSIKnowledgeBase: { answer: async () => ({ handled: true, status: "fact_added", text: "ok" }) },
    AKSISemanticReasoning: { version: "test", answer: () => ({ handled: true, text: "ok", proof: [] }), auditGraph: () => ({ schema: "aksi-ontology-audit/1.0", concept_count: 0, parent_definition_count: 0, issue_count: 0, issues: [] }) },
    AKSISemanticEvidenceLedger: { create: () => ({ ok: true, ledger: {} }), verify: () => ({ ok: true, detail: "ok", status: "verified", evidence_count: 0 }) },
    AKSISemanticProofValidator: { stable: value => JSON.stringify(value), validate: () => ({ ok: true, detail: "ok", status: "verified", proof_count: 0 }) },
    AKSISelfModel: { create: () => ({ inspect: () => ({ schema: "aksi-self-model/1.0" }), describe: () => "test" }) }
  };
  context.window = context;
  const source = fs.readFileSync(path.join(__dirname, "..", "system", "aksi-boot.js"), "utf8");
  vm.runInNewContext(source, context, { filename: "system/aksi-boot.js" });

  const status = await context.AKSIKernel.boot();
  assert.equal(status.kernel.state, "ready");
  assert.deepEqual(status.modules.map(item => item.id), [
    "evidence.core",
    "answer.router",
    "agent.orchestrator"
  ]);
  assert.ok(status.modules.every(item => item.state === "available"));
  assert.ok(status.capabilities.includes("agent.plan.execute"));
  assert.ok(registeredActions.includes("answer.respond"));
  assert.ok(registeredActions.includes("semantic.query"));
  assert.ok(registeredActions.includes("self.inspect"));
  assert.match(panel.textContent, /СОСТОЯНИЕ ЯДРА: READY/);
  assert.equal(typeof handlers.click, "function", "kernel health control must be wired");

  console.log("AKSI browser kernel boot contract: OK");
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
