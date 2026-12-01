/* AKSI Independent Runtime v0.1
 * A bounded, deterministic decision loop. No model/API/network dependency.
 * It uses only explicitly loaded local AKSI math and polynomial modules.
 * Unsupported tasks are refused rather than answered with invented facts.
 */
(function (G) {
  'use strict';
  var VERSION = '0.1.0';
  var MAX_INPUT = 512, MAX_MEMORY = 100, sequence = 0;
  var memory = new Map();

  function text(value) { return String(value == null ? '' : value).trim(); }
  function taskId() { sequence += 1; return 'aksi-task-' + sequence; }
  function normalizeProof(q) {
    return text(q)
      .replace(/^\s*(докажи|доказать|проверь\s+тождество)\s*,?\s*(что)?\s*/i, '')
      .replace(/\s+равно\s+/gi, ' = ')
      .replace(/\s+тождественно\s+равно\s+/gi, ' = ');
  }
  function plan(input) {
    var q = text(input);
    if (!q || q.length > MAX_INPUT) return { kind: 'invalid', goal: q, steps: ['validate_input'] };
    if (/^(кто ты|what are you|представься)\??$/i.test(q))
      return { kind: 'identity', goal: q, steps: ['inspect_capabilities', 'report_boundaries'] };
    if (/^(запомни|remember)\s*[:：]/i.test(q))
      return { kind: 'remember', goal: q, steps: ['validate_memory_entry', 'store_session_memory'] };
    if (/^(вспомни|recall|покажи память)\s*[:：]?/i.test(q))
      return { kind: 'recall', goal: q, steps: ['query_session_memory'] };
    // An equality containing arithmetic operators is a proof request, not a calculator prompt.
    if (G.AKSI_POLYNOMIAL_PROOF && G.AKSI_POLYNOMIAL_PROOF.isIdentityIntent(q))
      return { kind: 'polynomial', goal: q, steps: ['normalize_identity', 'canonicalize_polynomials_over_Q', 'replay_certificate'] };
    if (G.AKSI_MATH_INTELLIGENCE && G.AKSI_MATH_INTELLIGENCE.isMathIntent(q))
      return { kind: 'math', goal: q, steps: ['parse_exact_rational_expression', 'compute', 'replay_certificate'] };
    if (/^(исследуй|найди|проверь источник|research)\s*[:：]?/i.test(q))
      return { kind: 'research_unavailable', goal: q, steps: ['check_available_capabilities', 'abstain_without_source_access'] };
    return { kind: 'unsupported', goal: q, steps: ['classify_request', 'abstain_without_supported_tool'] };
  }
  function remember(q) {
    var value = q.replace(/^(запомни|remember)\s*[:：]\s*/i, '').trim();
    if (!value) return { ok: false, status: 'EMPTY_MEMORY_ENTRY' };
    var key = 'item-' + (sequence + 1);
    memory.set(key, { value: value, at: new Date().toISOString() });
    while (memory.size > MAX_MEMORY) memory.delete(memory.keys().next().value);
    return { ok: true, key: key, value: value, scope: 'current-runtime-session', durable: false };
  }
  function recall(q) {
    var query = q.replace(/^(вспомни|recall|покажи память)\s*[:：]?\s*/i, '').toLowerCase();
    var rows = Array.from(memory.entries()).filter(function (pair) {
      return !query || pair[1].value.toLowerCase().indexOf(query) >= 0;
    }).map(function (pair) { return { key: pair[0], value: pair[1].value, at: pair[1].at }; });
    return { ok: true, items: rows, count: rows.length, scope: 'current-runtime-session', durable: false };
  }
  async function run(input) {
    var id = taskId(), q = text(input), started = Date.now(), p = plan(q);
    var result = { protocol: 'AKSI-INDEPENDENT-RUNTIME/0.1', id: id, version: VERSION,
      input: q, plan: p, status: 'PLANNED', decision: 'UNDECIDED', steps: [], output: null,
      model_used: false, duration_ms: 0 };
    function step(name, status, detail) { result.steps.push({ name: name, status: status, detail: detail || null }); }
    try {
      if (p.kind === 'invalid') {
        result.status = 'REJECTED'; result.decision = 'INVALID_INPUT';
        step('validate_input', 'REJECTED', 'Input must contain 1–512 characters.');
      } else if (p.kind === 'identity') {
        result.output = 'Я — AKSI Independent Runtime ' + VERSION + '. Я выполняю ограниченные детерминированные задачи локальными алгоритмами. Внешняя языковая модель для этого runtime не требуется. Мои текущие возможности: точная рациональная арифметика, проверка ограниченного класса полиномиальных тождеств и временная память текущего сеанса. Для неподдерживаемых задач я обязана отказаться или запросить доступный инструмент.';
        result.status = 'COMPLETED'; result.decision = 'CAPABILITIES_REPORTED';
        step('inspect_capabilities', 'OK'); step('report_boundaries', 'OK');
      } else if (p.kind === 'remember') {
        var saved = remember(q); result.output = saved;
        result.status = saved.ok ? 'COMPLETED' : 'REJECTED'; result.decision = saved.ok ? 'SESSION_MEMORY_STORED' : saved.status;
        step('validate_memory_entry', saved.ok ? 'OK' : 'REJECTED');
        if (saved.ok) step('store_session_memory', 'OK', 'Volatile memory; not persisted after runtime reload.');
      } else if (p.kind === 'recall') {
        result.output = recall(q); result.status = 'COMPLETED'; result.decision = 'SESSION_MEMORY_READ';
        step('query_session_memory', 'OK');
      } else if (p.kind === 'math') {
        if (!G.AKSI_MATH_INTELLIGENCE) throw new Error('AKSI_MATH_INTELLIGENCE unavailable');
        step('parse_exact_rational_expression', 'STARTED');
        var solved = G.AKSI_MATH_INTELLIGENCE.solve(q);
        step('compute', 'OK', solved.value);
        var checked = G.AKSI_MATH_INTELLIGENCE.verify(solved.certificate);
        step('replay_certificate', checked.ok ? 'OK' : 'FAILED', checked.classification || checked.reason);
        result.output = { value: solved.value, explanation: solved.explanation, certificate: solved.certificate, verification: checked };
        result.status = checked.ok ? 'COMPLETED' : 'VERIFICATION_FAILED';
        result.decision = checked.ok ? 'EXACT_COMPUTATION_REPLAY_VERIFIED' : 'UNVERIFIED';
      } else if (p.kind === 'polynomial') {
        if (!G.AKSI_POLYNOMIAL_PROOF) throw new Error('AKSI_POLYNOMIAL_PROOF unavailable');
        step('normalize_identity', 'STARTED');
        var identity = G.AKSI_POLYNOMIAL_PROOF.prove(normalizeProof(q));
        step('canonicalize_polynomials_over_Q', 'OK', identity.status);
        var proofCheck;
        if (identity.identity) {
          proofCheck = G.AKSI_POLYNOMIAL_PROOF.verify(identity.certificate);
        } else {
          var repeated = G.AKSI_POLYNOMIAL_PROOF.prove(normalizeProof(q));
          var sameClassification = repeated.identity === false &&
            JSON.stringify(repeated.certificate) === JSON.stringify(identity.certificate);
          proofCheck = { ok: sameClassification, status: sameClassification ? 'NOT_IDENTICAL_REPLAY_MATCHED' : 'REPLAY_MISMATCH' };
        }
        step('replay_certificate', proofCheck.ok ? 'OK' : 'FAILED', proofCheck.status || proofCheck.reason);
        result.output = { status: identity.status, identity: identity.identity, explanation: identity.explanation,
          certificate: identity.certificate, verification: proofCheck };
        result.status = proofCheck.ok ? 'COMPLETED' : 'VERIFICATION_FAILED';
        result.decision = proofCheck.ok && identity.identity ? 'ALGEBRAIC_IDENTITY_REPLAY_VERIFIED' :
          proofCheck.ok ? 'NOT_IDENTICAL' : 'UNVERIFIED';
      } else {
        result.status = 'ABSTAINED';
        result.decision = p.kind === 'research_unavailable' ? 'SOURCE_ACCESS_REQUIRED' : 'NO_SUPPORTED_ALGORITHM';
        result.output = p.kind === 'research_unavailable'
          ? 'Для исследования нужны доступ к источникам и их получение. В текущем автономном runtime такого инструмента нет; факты не выдумываю.'
          : 'У меня пока нет проверенного алгоритма или инструмента для этой задачи. Нужен дополнительный модуль или источник данных.';
        step(p.steps[0], 'OK'); step(p.steps[p.steps.length - 1], 'ABSTAINED', result.decision);
      }
    } catch (error) {
      result.status = 'FAILED'; result.decision = 'RUNTIME_ERROR';
      result.error = String(error && error.message || error).slice(0, 300);
      step('execute', 'FAILED', result.error);
    }
    result.duration_ms = Date.now() - started;
    return result;
  }
  function manifest() {
    return { name: 'AKSI Independent Runtime', version: VERSION,
      protocol: 'AKSI-INDEPENDENT-RUNTIME/0.1', deterministic_core: true,
      external_model_required: false, network_required: false,
      capabilities: ['bounded-task-planning', 'exact-rational-arithmetic', 'polynomial-identity-checking',
        'replay-verification', 'session-memory', 'explicit-abstention'],
      limitations: ['no-general-language-understanding', 'no-source-retrieval-without-tool',
        'session-memory-is-volatile', 'polynomial-grammar-is-bounded'] };
  }
  G.AKSI_INDEPENDENT_RUNTIME = { version: VERSION, plan: plan, run: run, manifest: manifest,
    memory: function () { return recall(''); } };
  if (typeof module !== 'undefined' && module.exports) module.exports = G.AKSI_INDEPENDENT_RUNTIME;
})(typeof globalThis !== 'undefined' ? globalThis : this);
