(function (root) {
  "use strict";
  if (!root || !root.AKSISystemKernel) return;
  const kernel = root.AKSISystemKernel.createKernel({
    maxConcurrentTasks: 4, maxQueuedTasks: 32, defaultTimeoutMs: 15000, maxTaskHistory: 200
  });
  kernel.register({
    id: "evidence.core", version: "1.1.0",
    capabilities: ["evidence.candidate-screening", "evidence.manual-assessment"],
    init: async function () {
      if (!root.AKSIClaimEvidence || typeof root.AKSIClaimEvidence.prepareCandidates !== "function") {
        return { available: false, reason: "Модуль оценки источников не загружен." };
      }
      return { available: true };
    },
    health: async function () {
      return { ok: Boolean(root.AKSIClaimEvidence && typeof root.AKSIClaimEvidence.assess === "function") };
    }
  });
  kernel.register({
    id: "answer.router", version: String(root.AKSIAnswerRouter && root.AKSIAnswerRouter.version || "unknown"),
    dependencies: ["evidence.core"],
    capabilities: ["answer.routing", "honest-abstention"],
    init: async function () {
      if (!root.AKSIAnswerRouter || typeof root.AKSIAnswerRouter.answer !== "function") {
        return { available: false, reason: "Маршрутизатор ответов не загружен." };
      }
      return { available: true };
    },
    health: async function () {
      return { ok: Boolean(root.AKSIAnswerRouter && typeof root.AKSIAnswerRouter.answer === "function") };
    }
  });
  kernel.register({
    id: "agent.orchestrator", version: String(root.AKSIAgentOrchestrator && root.AKSIAgentOrchestrator.version || "unknown"),
    dependencies: ["answer.router"],
    capabilities: ["agent.plan.execute", "agent.action.approval", "agent.step.verification"],
    init: async function () {
      if (!root.AKSIAgentOrchestrator || typeof root.AKSIAgentOrchestrator.create !== "function") {
        return { available: false, reason: "Модуль планирования агента не загружен." };
      }
      if (!root.AKSIAgentReflection || typeof root.AKSIAgentReflection.create !== "function") {
        return { available: false, reason: "Модуль безопасной рефлексии агента не загружен." };
      }
      const reflection = root.AKSIAgentReflection.create();
      const agent = root.AKSIAgentOrchestrator.create({
        kernel: kernel, maxSteps: 12, reflection: reflection,
        policyFirewall: root.AKSIPolicyFirewall, policyName: "sovereign"
      });
      agent.registerAction("answer.respond", {
        run: async function (input) {
          return root.AKSIAnswerRouter.answer(String(input && input.prompt || ""), input && input.options || {});
        },
        verify: function (result) {
          return { ok: Boolean(result && result.handled === true && typeof result.text === "string" && result.text.trim()), detail: "Проверена структура ответа маршрутизатора, не истинность его содержания." };
        }
      });
      agent.registerAction("math.calculate", {
        run: async function (input) {
          if (!root.AKSICalculator || typeof root.AKSICalculator.evaluate !== "function") throw new Error("Калькулятор AKSI недоступен.");
          const calculation = root.AKSICalculator.evaluate(String(input && input.expression || ""));
          return {
            handled: true,
            version: "2.0.0",
            route: "calculator",
            statusText: calculation.ok ? "Вычисление выполнено детерминированным парсером." : "Выражение не удалось вычислить.",
            text: calculation.ok
              ? calculation.expression + " = " + calculation.formatted
              : "Не удалось вычислить выражение: " + calculation.error,
            calculation,
            proof: calculation.ok ? [{ type: "calculation", expression: calculation.expression, value: calculation.value, method: "AKSICalculator" }] : []
          };
        },
        verify: function (result) {
          const calculation = result && result.calculation;
          const hasText = Boolean(result && result.handled === true && typeof result.text === "string" && result.text.trim());
          const validValue = Boolean(calculation && calculation.ok === true && Number.isFinite(calculation.value));
          const structuredInputError = Boolean(calculation && calculation.ok === false && typeof calculation.error === "string" && calculation.error.trim());
          return { ok: hasText && (validValue || structuredInputError), detail: "Проверена структура успешного результата или понятной ошибки ввода; это не доказывает корректность самого выражения пользователя." };
        }
      });
      agent.registerAction("knowledge.write", {
        capability: "memory",
        requiresApproval: true,
        run: async function (input) {
          if (!root.AKSIKnowledgeBase || typeof root.AKSIKnowledgeBase.answer !== "function") throw new Error("Локальная база знаний недоступна.");
          return root.AKSIKnowledgeBase.answer(String(input && input.prompt || ""));
        },
        verify: function (result) {
          const acceptedStatuses = ["fact_added", "already_known", "fact_session_only", "invalid_fact"];
          return { ok: Boolean(result && result.handled === true && acceptedStatuses.includes(result.status) && typeof result.text === "string" && result.text.trim()), detail: "Проверен статус записи или структурированного отказа валидации. Постоянное сохранение зависит от подтверждения браузерного хранилища." };
        }
      });
      agent.registerAction("knowledge.read", {
        capability: "memory",
        fallbackAction: "answer.respond",
        fallbackSafe: true,
        run: async function (input) {
          const result = root.AKSIKnowledgeBase && root.AKSIKnowledgeBase.answer(String(input && input.prompt || ""));
          return result || root.AKSIAnswerRouter.answer(String(input && input.prompt || ""), input && input.options || {});
        },
        verify: function (result) {
          return { ok: Boolean(result && result.handled === true && typeof result.text === "string" && result.text.trim()), detail: "Проверена структура ответа локальной базы/резервного маршрутизатора, не истинность пользовательских записей." };
        }
      });
      agent.registerAction("semantic.query", {
        run: async function (input) {
          const prompt = String(input && input.prompt || "");
          if (!root.AKSISemanticReasoning || typeof root.AKSISemanticReasoning.answer !== "function") {
            throw new Error("Семантическое ядро AKSI недоступно; ответ не будет подменён общим генератором.");
          }
          const result = root.AKSISemanticReasoning.answer(prompt);
          if (!result || result.handled !== true) {
            throw new Error("Семантическое ядро не распознало форму запроса.");
          }
          if (!root.AKSISemanticEvidenceLedger || typeof root.AKSISemanticEvidenceLedger.create !== "function") {
            throw new Error("Реестр происхождения семантических оснований AKSI недоступен.");
          }
          const evidenceResult = root.AKSISemanticEvidenceLedger.create(prompt, result, root.AKSISemanticReasoning);
          if (!evidenceResult.ok) throw new Error(evidenceResult.detail || "Не удалось построить реестр происхождения.");
          return {
            handled: true,
            version: String(root.AKSISemanticReasoning.version || "unknown"),
            route: "semantic-reasoning",
            statusText: "Локальное семантическое ядро. Реестр показывает внутреннее происхождение оснований, а не независимую истинность.",
            text: result.text,
            proof: result.proof || [],
            semantic: result,
            evidence: evidenceResult.ledger
          };
        },
        verify: function (result, input) {
          if (!root.AKSISemanticProofValidator || typeof root.AKSISemanticProofValidator.validate !== "function") {
            return { ok: false, detail: "Независимый проверяющий модуль не загружен." };
          }
          const semantic = result && result.semantic;
          const validator = root.AKSISemanticProofValidator;
          const wrapperMatches = Boolean(
            result && semantic && result.handled === semantic.handled &&
            result.handled === true &&
            result.route === "semantic-reasoning" &&
            result.version === String(root.AKSISemanticReasoning.version || "unknown") &&
            result.text === semantic.text &&
            validator.stable(result.proof) === validator.stable(semantic.proof || [])
          );
          if (!wrapperMatches) {
            return {
              ok: false,
              detail: "Внешняя оболочка ответа не совпадает с повторно проверяемым семантическим результатом.",
              proof_status: "wrapper_mismatch",
              proof_count: 0
            };
          }
          const checked = validator.validate(
            input && input.prompt,
            semantic,
            root.AKSISemanticReasoning
          );
          if (!checked.ok) {
            return { ok: false, detail: checked.detail, proof_status: checked.status, proof_count: checked.proof_count || 0 };
          }
          if (!root.AKSISemanticEvidenceLedger || typeof root.AKSISemanticEvidenceLedger.verify !== "function") {
            return { ok: false, detail: "Реестр происхождения семантических оснований недоступен.", proof_status: "ledger_unavailable", proof_count: checked.proof_count || 0 };
          }
          const evidenceCheck = root.AKSISemanticEvidenceLedger.verify(
            input && input.prompt,
            semantic,
            result.evidence,
            root.AKSISemanticReasoning
          );
          return {
            ok: evidenceCheck.ok === true,
            detail: checked.detail + " " + evidenceCheck.detail,
            proof_status: evidenceCheck.status,
            proof_count: checked.proof_count || 0,
            evidence_count: evidenceCheck.evidence_count || 0
          };
        }
      });
      agent.registerAction("semantic.audit", {
        run: async function () {
          if (!root.AKSISemanticReasoning || typeof root.AKSISemanticReasoning.auditGraph !== "function") {
            throw new Error("Аудит семантического графа недоступен.");
          }
          const audit = root.AKSISemanticReasoning.auditGraph();
          return {
            handled: true,
            version: String(root.AKSISemanticReasoning.version || "unknown"),
            route: "semantic-audit",
            text: "Структурный аудит онтологии AKSI: " + audit.concept_count +
              " понятий, " + audit.parent_definition_count + " категорий, " +
              audit.issue_count + " обнаруженных структурных проблем. " +
              "Аудит проверяет целостность графа, но не доказывает истинность определений.",
            audit
          };
        },
        verify: function (result) {
          const audit = result && result.audit;
          const valid = Boolean(
            result && result.handled === true &&
            result.route === "semantic-audit" &&
            audit && audit.schema === "aksi-ontology-audit/1.0" &&
            Number.isInteger(audit.concept_count) && audit.concept_count >= 0 &&
            Number.isInteger(audit.parent_definition_count) && audit.parent_definition_count >= 0 &&
            Array.isArray(audit.issues) && audit.issue_count === audit.issues.length &&
            typeof result.text === "string" && result.text.trim()
          );
          return {
            ok: valid,
            detail: "Проверена структура и согласованность отчёта аудита; отсутствие структурных ошибок не подтверждает истинность знаний."
          };
        }
      });
      if (!root.AKSISelfModel || typeof root.AKSISelfModel.create !== "function") throw new Error("AKSI self model is unavailable.");
      const selfModel = root.AKSISelfModel.create({
        getKernelStatus: function () { return kernel.status(); },
        getAgentStatus: function () { return agent.status(); }
      });
      agent.registerAction("self.inspect", {
        run: async function () {
          const report = selfModel.inspect();
          return { handled: true, version: selfModel.version, route: "self-model", text: selfModel.describe(report), selfModel: report };
        },
        verify: function (result) {
          return { ok: Boolean(result && result.handled === true && result.selfModel && result.selfModel.schema === "aksi-self-model/1.0" && typeof result.text === "string" && result.text.trim()), detail: "Проверено, что самоописание собрано из текущих статусов runtime и зарегистрированных действий; это не подтверждение сознания или истинности произвольных ответов." };
        }
      });
      root.AKSISelfModelRuntime = selfModel;
      root.AKSIAgent = agent;
      return { available: true };
    },
    health: async function () {
      return { ok: Boolean(root.AKSIAgent && typeof root.AKSIAgent.execute === "function" && typeof root.AKSIAgent.status === "function") };
    }
  });
  root.AKSIKernel = kernel;
  const recentEvents = [];

  function render(status, extra) {
    const panel = root.document && root.document.getElementById("aksiKernelStatus");
    if (!panel) return;
    const state = status.kernel.state;
    const moduleLines = status.modules.map(item =>
      item.id + " · " + item.state + (item.error ? " · " + item.error.message : "")
    );
    const limits = status.limits;
    panel.textContent =
      "СОСТОЯНИЕ ЯДРА: " + state.toUpperCase() + "\n" +
      "Версия API: " + status.kernel.version + "\n" +
      "Модули: " + status.modules.length + " · доступные возможности: " + status.capabilities.length + "\n" +
      "Задачи: выполняются " + status.tasks.running + " · в очереди " + status.tasks.queued + " · история " + status.tasks.total + "\n" +
      "Лимиты: одновременно " + limits.max_concurrent_tasks + " · очередь " + limits.max_queued_tasks +
      " · тайм-аут " + limits.default_timeout_ms + " мс · история до " + limits.max_task_history + "\n\n" +
      (moduleLines.length ? moduleLines.join("\n") : "Модули не зарегистрированы.") +
      (extra ? "\n\n" + extra : "") +
      (recentEvents.length ? "\n\nПОСЛЕДНИЕ СОБЫТИЯ (без содержимого пользовательских запросов):\n" + recentEvents.slice(-8).join("\n") : "") +
      "\n\nГРАНИЦЫ: это runtime-ядро внутри браузера, не отдельная загрузочная ОС. Оно не управляет ОС устройства, драйверами или памятью вне вкладки.";
  }

  kernel.subscribe(function (event) {
    recentEvents.push(event.at.slice(11, 19) + " · " + event.type);
    if (recentEvents.length > 20) recentEvents.shift();
    render(kernel.status());
  });
  function start() {
    kernel.boot().then(status => render(status)).catch(error => render(kernel.status(), "Ошибка запуска: " + error.message));
    const refresh = root.document.getElementById("aksiKernelHealth");
    if (refresh) refresh.addEventListener("click", function () {
      kernel.checkHealth().then(() => render(kernel.status(), "Проверка модулей завершена."));
    });
  }
  if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})(typeof window !== "undefined" ? window : globalThis);
