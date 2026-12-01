/* AKSI Autonomous Runtime v0.1.0
 * Composes the existing kernel, planner, orchestrator, self-model and local capabilities.
 * It is an autonomous task controller, not a claim of consciousness or general intelligence.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.AKSIAutonomousRuntime = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const VERSION = "0.1.0";
  const MEMORY_KEY = "aksi.autonomous.memory.v1";
  const MAX_MEMORY_ITEMS = 100;
  const MAX_MEMORY_TEXT = 2000;

  function create(options) {
    const o = options || {};
    const g = o.globals || (typeof globalThis !== "undefined" ? globalThis : {});
    const Kernel = o.kernelModule || g.AKSISystemKernel;
    const Orchestrator = o.orchestratorModule || g.AKSIAgentOrchestrator;
    const Planner = o.plannerModule || g.AKSIAgentPlanner;
    const SelfModel = o.selfModelModule || g.AKSISelfModel;
    const math = o.math || g.AKSI_MATH_INTELLIGENCE;
    const proof = o.proof || g.AKSI_POLYNOMIAL_PROOF;
    const bot = o.bot || g.AKSI_BOT;
    const storage = o.storage || g.localStorage || null;
    if (!Kernel || !Orchestrator || !Planner || !SelfModel) {
      throw new Error("AKSI runtime dependencies are not loaded");
    }

    function readMemory() {
      if (!storage || typeof storage.getItem !== "function") return [];
      try {
        const value = JSON.parse(storage.getItem(MEMORY_KEY) || "[]");
        return Array.isArray(value) ? value.slice(-MAX_MEMORY_ITEMS) : [];
      } catch (_) { return []; }
    }
    function writeMemory(items) {
      if (!storage || typeof storage.setItem !== "function") throw new Error("Локальное хранилище памяти недоступно.");
      storage.setItem(MEMORY_KEY, JSON.stringify(items.slice(-MAX_MEMORY_ITEMS)));
    }
    function memoryQuery(query) {
      const q = String(query || "").trim()
        .replace(/^\\s*(?:что ты знаешь о|покажи факты о|факты о|что известно о)\\s*/i, "")
        .toLocaleLowerCase("ru");
      const items = readMemory();
      if (!q) return items;
      return items.filter(item => String(item.text || "").toLocaleLowerCase("ru").includes(q));
    }

    const kernel = Kernel.createKernel({
      maxConcurrentTasks: o.maxConcurrentTasks || 2,
      maxQueuedTasks: o.maxQueuedTasks || 16,
      defaultTimeoutMs: o.defaultTimeoutMs || 30000
    });
    const moduleSpecs = [
      { id: "runtime.math", version: math && math.version || "unavailable", capabilities: ["math.exact-rational"], available: !!(math && typeof math.solve === "function") },
      { id: "runtime.proof", version: proof && proof.version || "unavailable", capabilities: ["proof.polynomial"], available: !!(proof && typeof proof.prove === "function") },
      { id: "runtime.bot", version: bot && bot.version || "unavailable", capabilities: ["language.response"], available: !!(bot && typeof bot.think === "function") },
      { id: "runtime.memory", version: "1.0", capabilities: ["memory.local.read", "memory.local.write"], available: !!storage }
    ];
    moduleSpecs.forEach(spec => kernel.register({
      id: spec.id, version: String(spec.version),
      capabilities: spec.capabilities,
      init: async () => spec.available ? { available: true } : { available: false, reason: "Capability provider unavailable" },
      health: async () => ({ ok: spec.available })
    }));

    const agent = Orchestrator.create({ kernel, maxSteps: 8 });
    let selfModel;
    agent.registerAction("self.inspect", {
      run: () => selfModel.inspect(),
      verify: value => ({ ok: !!value && value.schema === "aksi-self-model/1.0", detail: "Self-report schema validated; not a truth proof." })
    });
    if (math && typeof math.solve === "function") agent.registerAction("math.calculate", {
      run: input => math.solve(String(input && input.expression || "")),
      verify: value => {
        const checked = value && value.certificate && typeof math.verify === "function" ? math.verify(value.certificate) : null;
        return { ok: !!(value && value.ok === true && value.exact === true && checked && checked.ok === true), detail: "Exact rational certificate replay." };
      }
    });
    if (proof && typeof proof.prove === "function") agent.registerAction("proof.polynomial", {
      run: input => proof.prove(String(input && input.identity || "")),
      verify: value => {
        if (!value || value.ok !== true) return { ok: false, detail: "Proof module did not return a successful result." };
        if (value.certificate && typeof proof.verify === "function") {
          const checked = proof.verify(value.certificate);
          return { ok: !!(checked && checked.ok === true), detail: "Polynomial proof certificate replay." };
        }
        return { ok: false, detail: "No replayable proof certificate was returned." };
      }
    });
    if (bot && typeof bot.think === "function") {
      const respond = async input => bot.think(String(input && input.prompt || ""));
      agent.registerAction("answer.respond", { run: respond, verify: value => ({
        ok: !!value && typeof value.text === "string" && value.text.length > 0,
        detail: "Response structure checked; factual truth is not established by this check."
      }) });
      agent.registerAction("semantic.query", { run: respond, verify: value => ({
        ok: !!value && typeof value.text === "string" && value.text.length > 0,
        detail: "Response structure checked; semantic correctness requires evidence."
      }) });
    }
    if (storage) {
      agent.registerAction("knowledge.read", {
        run: input => ({ items: memoryQuery(input && input.prompt) }),
        verify: value => ({ ok: !!value && Array.isArray(value.items), detail: "Local memory read shape checked." })
      });
      agent.registerAction("knowledge.write", {
        requiresApproval: true, sideEffect: true,
        run: input => {
          const raw = String(input && input.prompt || "").replace(/^\s*(?:запомни факт|добавь факт|добавь связь)\s*[:：]\s*/i, "").trim();
          if (!raw || raw.length > MAX_MEMORY_TEXT) throw new Error("Факт пустой или превышает лимит 2000 символов.");
          const items = readMemory();
          const item = { id: "mem-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8), text: raw, created_at: new Date().toISOString(), source: "explicit-user-command" };
          items.push(item); writeMemory(items);
          return { saved: true, item, count: Math.min(items.length, MAX_MEMORY_ITEMS) };
        },
        verify: value => ({ ok: !!value && value.saved === true && !!value.item && memoryQuery(value.item.text).some(item => item.id === value.item.id), detail: "Saved record read back from local storage." })
      });
    }

    selfModel = SelfModel.create({
      getKernelStatus: () => kernel.status(),
      getAgentStatus: () => agent.status()
    });
    let bootPromise = null;
    async function init() {
      if (!bootPromise) bootPromise = kernel.boot();
      return bootPromise;
    }
    function makePlan(goal) {
      const prompt = String(goal || "").trim();
      if (proof && typeof proof.isIdentityIntent === "function" && proof.isIdentityIntent(prompt)) {
        return { planner: "autonomous-runtime/" + VERSION, intent: "polynomial-proof", steps: [{ id: "prove-polynomial", action: "proof.polynomial", input: { identity: prompt } }] };
      }
      return Planner.plan(prompt, {
        mathExpression: q => math && typeof math.isMathIntent === "function" && math.isMathIntent(q) ? q : null
      });
    }
    async function run(goal, runOptions) {
      await init();
      const plan = makePlan(goal);
      const opts = runOptions || {};
      const report = await agent.execute(plan.steps, {
        approve: async request => {
          if (typeof opts.approve === "function") return (await opts.approve(request)) === true;
          return false;
        }
      });
      return { schema: "aksi-autonomous-run/1.0", runtime_version: VERSION, goal: String(goal), plan, report, self: selfModel.inspect() };
    }
    function status() {
      return {
        schema: "aksi-autonomous-status/1.0", version: VERSION,
        kernel: kernel.status(), agent: agent.status(),
        self: selfModel.inspect(), planner_version: Planner.version
      };
    }
    return Object.freeze({ version: VERSION, init, run, plan: makePlan, status, inspect: () => selfModel.inspect(), describe: () => selfModel.describe() });
  }
  return Object.freeze({ version: VERSION, create });
});
