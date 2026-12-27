const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const router = require("../aksi-answer-router.js");

const homePage = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const homePoly = homePage.indexOf('<script src="/aksi-polynomial-proof.js');
const homeRational = homePage.indexOf('<script src="/aksi-math-intelligence.js');
const homeRouter = homePage.indexOf('<script src="/aksi-answer-router.js');
assert.ok(homePoly >= 0 && homePoly < homeRouter, "Homepage must load polynomial proof before answer router");
assert.ok(homeRational >= 0 && homeRational < homeRouter, "Homepage must load exact rational core before answer router");
assert.ok(homeRouter >= 0, "Homepage must load the answer router");
assert.match(homePage, /<script src="\/aksi-answer-router\.js\?v=\d+"/, "Homepage router asset must have an explicit cache version");
const mathAiPage = fs.readFileSync(path.join(__dirname, "../math-ai.html"), "utf8");
const polyScript = mathAiPage.indexOf('<script src="/aksi-polynomial-proof.js');
const rationalScript = mathAiPage.indexOf('<script src="/aksi-math-intelligence.js');
const calculatorScript = mathAiPage.indexOf('<script src="/aksi-calculator.js');
const routerScript = mathAiPage.indexOf('<script src="/aksi-answer-router.js');
assert.ok(polyScript >= 0 && polyScript < routerScript, "Math AI page must load polynomial proof before answer router");
assert.ok(rationalScript >= 0 && rationalScript < routerScript, "Math AI page must load exact rational core before answer router");
assert.ok(calculatorScript >= 0 && calculatorScript < routerScript, "Math AI page must load calculator before answer router");
assert.match(mathAiPage, /AKSIAnswerRouter\.answer\(q\)/, "Math AI chat must use the shared answer router");
assert.match(mathAiPage, /<script src="\/aksi-answer-router\.js\?v=\d+"/, "Math AI page router asset must have an explicit cache version");
const inlineMathAiScripts = [...mathAiPage.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.ok(inlineMathAiScripts.length > 0, "Math AI page must retain its inline runtime");
new vm.Script(inlineMathAiScripts[0][1], { filename: "math-ai.html:inline" });
assert.match(mathAiPage, /showMathEvidence\(routed\)/, "Math AI page must display proof evidence");

async function run() {
  const root = globalThis;
  const previous = {};
  for (const name of ["AKSIClaimEvidence","AKSIWeather","AKSISemanticReasoning","AKSICalculator","AKSI_MATH_INTELLIGENCE","AKSI_POLYNOMIAL_PROOF","AKSISymbolicInference","AKSIKnowledgeBase","AKSI_INTERNET","AKSI_WEBLLM","AKSI_UNIFIED_CORE"]) previous[name] = root[name];
  try {
    root.AKSIClaimEvidence = require("../modules/claim-evidence.js");
    root.AKSIWeather = {
      detect: q => /погод/i.test(q) ? { handled: true } : null,
      answer: async q => ({ handled: true, text: "Погода для теста", data: { city: "Анапа" } })
    };
    root.AKSISemanticReasoning = { answer: q => /^что такое математика/i.test(q) ? { handled: true, status: "defined", text: "Математика изучает структуры.", proof: [{type:"definition"}] } : null };
    const knowledgeBase = require("../aksi-knowledge-base.js");
    knowledgeBase.clear();
    root.AKSIKnowledgeBase = knowledgeBase;
    let result = await router.answer("запомни факт: кошка — это животное");
    assert.equal(result.route, "local-knowledge-base");
    assert.match(result.text, /утверждение пользователя/i);
    result = await router.answer("запомни факт: животное --is-a--> живое существо");
    assert.equal(result.route, "local-knowledge-base");
    result = await router.answer("является ли кошка живым существом?");
    assert.equal(result.route, "local-knowledge-base");
    assert.match(result.text, /кошка → животное → живое существо/);
    result = await router.answer("запомни факт: кошка --not-is-a--> животное");
    assert.equal(result.route, "local-knowledge-base");
    result = await router.answer("является ли кошка животное?");
    assert.equal(result.route, "local-knowledge-base");
    assert.equal(result.knowledge.status, "contradiction");
    assert.match(result.text, /противоречие/i);
    knowledgeBase.clear();
    root.AKSICalculator = { evaluate: expression => expression === "2+2" ? { ok: true, value: 4, formatted: "4" } : expression === "sqrt(81)" ? { ok: true, value: 9, formatted: "9" } : { ok: false, error: "bad expression" } };
    require("../aksi-math-intelligence.js"); // UMD module attaches its API to globalThis.
    require("../aksi-polynomial-proof.js"); // UMD module attaches its API to globalThis.
    result = await router.answer("Команда - узнай погоду в Анапе");
    assert.equal(result.route, "weather");
    assert.match(result.text, /Погода для теста/);
    result = await router.answer("Что такое математика?");
    assert.equal(result.route, "semantic-reasoning");
    assert.match(result.text, /структуры/);
    result = await router.answer("помощь");
    assert.equal(result.route, "help");
    assert.match(result.text, /локальная база знаний/i);
    result = await router.answer("Докажи, что (x+y)^2 равно x^2 + 2*x*y + y^2");
    assert.equal(result.route, "polynomial-proof");
    assert.equal(result.identity, true);
    assert.equal(result.verification.ok, true);
    assert.equal(root.AKSI_POLYNOMIAL_PROOF.verify(result.certificate).ok, true);
    assert.equal(result.proof[0].verified, true);
    result = await router.answer("x^2+1=(x+1)*(x-1)");
    assert.equal(result.route, "polynomial-analysis");
    assert.equal(result.identity, false);
    assert.match(result.text, /разные многочлены|не тождество/i);
    result = await router.answer("x/y=y");
    assert.equal(result.route, "polynomial-unsupported");
    assert.equal(result.identity, null);
    assert.match(result.text, /не считается доказанным/i);
    result = await router.answer("Сколько будет одна треть плюс одна шестая?");
    assert.equal(result.route, "exact-rational-math");
    assert.equal(result.calculation.value, "1/2");
    assert.equal(result.calculation.exact, true);
    assert.equal(result.verification.ok, true);
    assert.equal(root.AKSI_MATH_INTELLIGENCE.verify(result.certificate).ok, true);
    assert.equal(result.proof[0].verified, true);
    result = await router.answer("сколько будет 2+2");
    assert.equal(result.route, "exact-rational-math");
    assert.equal(result.calculation.value, "4");
    assert.match(result.text, /4/);
    result = await router.answer("сколько будет 2+2?");
    assert.equal(result.route, "exact-rational-math");
    assert.equal(result.calculation.value, "4");
    assert.equal(result.verification.ok, true);
    assert.match(result.text, /4/);
    result = await router.answer("sqrt(81)");
    assert.equal(result.route, "calculator");
    assert.match(result.text, /9/);
    result = await router.answer("Команда - найди в интернете причины приливов");
    assert.equal(router.isExplicitSearch("Команда - найди в интернете причины приливов"), true);
    assert.equal(result.route, "web-evidence");
    assert.match(result.text, /не удалось|источников|материалов/i);
    root.AKSI_INTERNET = { gather: async () => ({ ok: true, evidence: [{ title: "Test source", text: "Evidence snippet", url: "https://example.org" }], errors: [] }) };
    result = await router.answer("найди причины приливов");
    assert.equal(result.route, "web-evidence");
    assert.match(result.text, /Evidence snippet/);
    assert.equal(result.evidenceReview.status, "insufficient");
    assert.equal(result.evidenceReview.candidates[0].review_status, "not_reviewed");
    assert.match(result.text, /https:\/\/example.org/);
    root.AKSI_WEBLLM = { ready: () => true, complete: async (q, options) => ({ text: "Сводка по источнику.", model: "test-model", receivedSystem: options.system }) };
    result = await router.answer("объясни причины приливов", { useWeb: true });
    assert.equal(result.route, "webllm+evidence");
    assert.equal(result.evidenceReview.status, "insufficient");
    assert.match(result.text, /Источники для проверки/);
    root.AKSISemanticReasoning = { answer: q => /^что такое флуксометр/i.test(q) ? { handled: true, status: "unknown_concept", text: "unknown concept" } : null };
    result = await router.answer("Что такое флуксометр?");
    assert.equal(result.route, "webllm");
    assert.match(result.text, /Сводка по источнику/);
    root.AKSI_WEBLLM = null;
    result = await router.answer("почему небо голубое?");
    assert.equal(result.route, "honest-abstention");
    assert.match(result.text, /не могу надёжно ответить/);

    let delegatedOptions = null;
    const memoryItems = [{
      kind: "note", key: "project-goal", value: "Создать математический интеллект AKSI.",
      text: "project-goal: Создать математический интеллект AKSI.",
      source: "indexeddb.notes", provenance: "user_saved",
      trust: "user_authored_not_independently_verified", relevance: 0.6
    }];
    root.AKSI_UNIFIED_CORE = {
      answer: async (query, options) => {
        delegatedOptions = { query, options };
        return {
          text: "Ответ из локального генератора.",
          source: "aksi-native-dna-topology",
          mode: "retrieval_recombination",
          reasoning: ["retrieval/recombination"]
        };
      }
    };
    result = await router.answer("вопрос для единого ядра", { system: "контекст", history: [{ role: "user", content: "раньше" }], memoryItems });
    assert.equal(result.route, "unified-core");
    assert.equal(result.coreResult.source, "aksi-native-dna-topology");
    assert.match(result.text, /локального генератора/);
    assert.equal(delegatedOptions.query, "вопрос для единого ядра");
    assert.equal(delegatedOptions.options.system, "контекст");
    assert.equal(delegatedOptions.options.history.length, 1);
    assert.equal(delegatedOptions.options.useWeb, false);
    assert.equal(delegatedOptions.options.memoryItems.length, 1, "typed memory items must reach the unified core");

    root.AKSI_UNIFIED_CORE = {
      answer: async (query, options) => {
        delegatedOptions = { query, options };
        return {
          text: "Нашла сохранённую заметку о математическом интеллекте AKSI.",
          route: "memory-recall",
          mode: "memory_recall",
          reasoning: [{ kind: "note", provenance: "user_saved" }]
        };
      }
    };
    result = await router.answer("Что ты помнишь о проекте AKSI?", { memoryItems });
    assert.equal(result.route, "memory-recall");
    assert.match(result.text, /сохранённую заметку/);
    assert.equal(result.proof.length, 0, "memory provenance must not be mislabeled as a formal proof");
    assert.ok(result.reasoning.length > 0);
    assert.equal(delegatedOptions.options.memoryItems[0].key, "project-goal");

    root.AKSI_UNIFIED_CORE = {
      answer: async () => ({ text: "В доступной памяти нет совпадений.", route: "memory-recall-empty", mode: "transparent_abstention" })
    };
    result = await router.answer("Напомни, что я говорила про проект?", { memoryItems: [] });
    assert.equal(result.route, "memory-recall-empty");
    assert.match(result.statusText, /честное воздержание/);

    root.AKSI_UNIFIED_CORE = {
      answer: async () => ({ text: "Недостаточно локальных данных.", mode: "transparent_abstention" })
    };
    result = await router.answer("совершенно неизвестный вопрос");
    assert.equal(result.route, "unified-core");
    assert.match(result.statusText, /честное воздержание/);

    root.AKSI_UNIFIED_CORE = { answer: async () => { throw new Error("private internal detail"); } };
    result = await router.answer("вопрос при сбое ядра");
    assert.equal(result.route, "unified-core-error");
    assert.ok(!result.text.includes("private internal detail"));
    console.log("AKSI answer router tests: OK (weather, semantic, knowledge graph, contradictions, math, web, unified core, abstention)");
  } finally {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete root[name]; else root[name] = value;
    }
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
