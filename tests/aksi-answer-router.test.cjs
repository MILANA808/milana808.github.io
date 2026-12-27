const assert = require("node:assert/strict");
const router = require("../aksi-answer-router.js");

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
    result = await router.answer("вопрос для единого ядра", { system: "контекст", history: [{ role: "user", content: "раньше" }] });
    assert.equal(result.route, "unified-core");
    assert.equal(result.coreResult.source, "aksi-native-dna-topology");
    assert.match(result.text, /локального генератора/);
    assert.equal(delegatedOptions.query, "вопрос для единого ядра");
    assert.equal(delegatedOptions.options.system, "контекст");
    assert.equal(delegatedOptions.options.history.length, 1);
    assert.equal(delegatedOptions.options.useWeb, false);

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
