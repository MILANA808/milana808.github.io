/* AKSI System Adapters v1 — connects existing math, proof and bot APIs to System Bridge.
 * Loading is additive: existing public module APIs remain unchanged.
 */
(function (G) {
  'use strict';
  var KEY = '__AKSI_SYSTEM_ADAPTERS_V1__';
  if (G[KEY]) return;
  function missing(name) { throw new Error('AKSI module unavailable: ' + name); }
  function registerAvailable() {
    var bridge = G.AKSI_SYSTEM_BRIDGE;
    if (!bridge) return { ok: false, error: 'AKSI_SYSTEM_BRIDGE is not loaded', registered: [] };
    var registered = [];
    if (G.AKSI_INDEPENDENT_RUNTIME && typeof G.AKSI_INDEPENDENT_RUNTIME.run === 'function') {\n      bridge.register('cognition.run', {\n        health: function () { return !!(G.AKSI_INDEPENDENT_RUNTIME && G.AKSI_INDEPENDENT_RUNTIME.manifest); },\n        execute: function (input) { return G.AKSI_INDEPENDENT_RUNTIME.run(String(input && input.task || '')); }\n      }, { timeoutMs: 30000, retries: 0 });\n      registered.push('cognition.run');\n    }\n    if (G.AKSI_BOT && typeof G.AKSI_BOT.think === 'function') {
      bridge.register('bot.think', {
        health: function () { return !!(G.AKSI_BOT && G.AKSI_BOT.think); },
        execute: function (input) { return G.AKSI_BOT.think(String(input && input.query || '')); }
      }, { timeoutMs: 30000, retries: 0 });
      registered.push('bot.think');
    }
    if (G.AKSI_MATH_INTELLIGENCE && typeof G.AKSI_MATH_INTELLIGENCE.solve === 'function') {
      bridge.register('math.solve', {
        health: function () { return !!(G.AKSI_MATH_INTELLIGENCE && G.AKSI_MATH_INTELLIGENCE.verify); },
        execute: function (input) { return G.AKSI_MATH_INTELLIGENCE.solve(String(input && input.expression || '')); }
      }, { timeoutMs: 10000, retries: 0 });
      registered.push('math.solve');
    }
    if (G.AKSI_POLYNOMIAL_PROOF && typeof G.AKSI_POLYNOMIAL_PROOF.prove === 'function') {
      bridge.register('proof.polynomial', {
        health: function () { return !!(G.AKSI_POLYNOMIAL_PROOF && G.AKSI_POLYNOMIAL_PROOF.verify); },
        execute: function (input) { return G.AKSI_POLYNOMIAL_PROOF.prove(String(input && input.identity || '')); }
      }, { timeoutMs: 10000, retries: 0 });
      registered.push('proof.polynomial');
    }
    return { ok: true, registered: registered };
  }
  var initialized = registerAvailable();
  var api = {
    version: '1.0.0',
    initialized: initialized,
    refresh: function () { initialized = registerAvailable(); api.initialized = initialized; return initialized; },
    health: function () { return G.AKSI_SYSTEM_BRIDGE ? G.AKSI_SYSTEM_BRIDGE.health() : Promise.resolve({ overall: 'unavailable', adapters: [] }); },
    runIndependent: function (task) {\n      if (!G.AKSI_SYSTEM_BRIDGE) return Promise.resolve({ ok: false, status: 'BRIDGE_UNAVAILABLE' });\n      return G.AKSI_SYSTEM_BRIDGE.call('cognition.run', { task: String(task || '') });\n    },\n    runBot: function (query) {
      if (!G.AKSI_SYSTEM_BRIDGE) return Promise.resolve({ ok: false, status: 'BRIDGE_UNAVAILABLE' });
      return G.AKSI_SYSTEM_BRIDGE.call('bot.think', { query: String(query || '') });
    },
    solveMath: function (expression) {
      if (!G.AKSI_SYSTEM_BRIDGE) return Promise.resolve({ ok: false, status: 'BRIDGE_UNAVAILABLE' });
      return G.AKSI_SYSTEM_BRIDGE.call('math.solve', { expression: String(expression || '') });
    },
    provePolynomial: function (identity) {
      if (!G.AKSI_SYSTEM_BRIDGE) return Promise.resolve({ ok: false, status: 'BRIDGE_UNAVAILABLE' });
      return G.AKSI_SYSTEM_BRIDGE.call('proof.polynomial', { identity: String(identity || '') });
    },
    verifyMath: function (certificate) {
      if (!G.AKSI_MATH_INTELLIGENCE) return missing('math');
      return G.AKSI_MATH_INTELLIGENCE.verify(certificate);
    },
    verifyPolynomial: function (certificate) {
      if (!G.AKSI_POLYNOMIAL_PROOF) return missing('polynomial proof');
      return G.AKSI_POLYNOMIAL_PROOF.verify(certificate);
    }
  };
  G[KEY] = true;
  G.AKSI_SYSTEM_API = api;
})(typeof window !== 'undefined' ? window : globalThis);
