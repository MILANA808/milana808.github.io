/* AKSI System Bridge v2.0 — bounded orchestration, health, evidence and safe recovery.
 * This coordinates registered adapters; it does not mutate or rewrite application code.
 * Retries are disabled for non-idempotent operations. Recovery is adapter-owned and opt-in.
 */
(function (root) {
  'use strict';
  var VERSION = '2.0.0';
  var PROTOCOL = 'AKSI-SYSTEM-BRIDGE/2';
  var adapters = new Map();
  var listeners = new Map();
  var history = [];
  var sequence = 0;

  function now() { return new Date().toISOString(); }
  function emit(type, detail) {
    var event = { type: type, at: now(), detail: detail || {} };
    (listeners.get(type) || []).slice().forEach(function (fn) {
      try { fn(event); } catch (_) {}
    });
    (listeners.get('*') || []).slice().forEach(function (fn) {
      try { fn(event); } catch (_) {}
    });
    return event;
  }
  function on(type, fn) {
    if (typeof fn !== 'function') throw new TypeError('listener must be a function');
    var list = listeners.get(type) || [];
    list.push(fn); listeners.set(type, list);
    return function () {
      var current = listeners.get(type) || [];
      listeners.set(type, current.filter(function (x) { return x !== fn; }));
    };
  }
  function stable(value) {
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']';
    return '{' + Object.keys(value).sort().map(function (k) {
      return JSON.stringify(k) + ':' + stable(value[k]);
    }).join(',') + '}';
  }
  async function digest(value) {
    var source = typeof value === 'string' ? value : stable(value);
    if (root.crypto && root.crypto.subtle && root.TextEncoder) {
      var bytes = new TextEncoder().encode(source);
      var hash = await root.crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(hash)).map(function (x) {
        return x.toString(16).padStart(2, '0');
      }).join('');
    }
    // Hash unavailable is explicitly represented; never substitute a fake hash.
    return null;
  }
  function register(name, adapter, options) {
    if (!/^[a-z][a-z0-9._-]{0,63}$/i.test(String(name))) throw new TypeError('invalid adapter name');
    if (!adapter || typeof adapter.execute !== 'function') throw new TypeError('adapter.execute is required');
    options = options || {};
    adapters.set(name, {
      name: name, adapter: adapter,
      timeoutMs: clamp(options.timeoutMs, 1, 120000, 15000),
      retries: clamp(options.retries, 0, 3, 0),
      failures: 0, openUntil: 0, state: 'registered'
    });
    emit('adapter.registered', { name: name });
    return function () { adapters.delete(name); emit('adapter.removed', { name: name }); };
  }
  function clamp(value, min, max, fallback) {
    var n = Number(value);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.floor(n))) : fallback;
  }
  function timeout(promise, ms, name) {
    return new Promise(function (resolve, reject) {
      var settled = false;
      var timer = setTimeout(function () {
        if (!settled) { settled = true; reject(new Error('adapter timeout: ' + name)); }
      }, ms);
      Promise.resolve(promise).then(function (value) {
        if (!settled) { settled = true; clearTimeout(timer); resolve(value); }
      }, function (error) {
        if (!settled) { settled = true; clearTimeout(timer); reject(error); }
      });
    });
  }
  function safeError(error) {
    return String(error && (error.message || error) || 'unknown error').slice(0, 500);
  }
  async function call(name, input, options) {
    options = options || {};
    var entry = adapters.get(name);
    var id = 'aksi_' + (++sequence);
    var started = Date.now();
    if (!entry) return { ok: false, id: id, status: 'ADAPTER_NOT_FOUND', error: 'Unknown adapter: ' + name };
    if (entry.openUntil > Date.now()) {
      emit('adapter.circuit_open', { name: name, id: id });
      return { ok: false, id: id, status: 'CIRCUIT_OPEN', error: 'Adapter temporarily blocked after repeated failures' };
    }
    var maxRetries = options.idempotent === true ? clamp(options.retries, 0, entry.retries, entry.retries) : 0;
    var attempts = 0, output, failure = null;
    while (attempts <= maxRetries) {
      attempts++;
      try {
        entry.state = 'running';
        output = await timeout(entry.adapter.execute(input, {
          id: id, attempt: attempts, protocol: PROTOCOL,
          emit: function (type, detail) { emit(type, Object.assign({ adapter: name, id: id }, detail || {})); }
        }), entry.timeoutMs, name);
        failure = null; break;
      } catch (error) {
        failure = error;
        if (attempts <= maxRetries) emit('adapter.retry', { name: name, id: id, attempt: attempts, error: safeError(error) });
      }
    }
    entry.state = failure ? 'degraded' : 'healthy';
    if (failure) {
      entry.failures++;
      if (entry.failures >= 3) {
        entry.openUntil = Date.now() + 30000;
        entry.state = 'circuit_open';
        emit('adapter.circuit_open', { name: name, id: id, cooldown_ms: 30000 });
      }
    } else {
      entry.failures = 0; entry.openUntil = 0;
    }
    var record = {
      protocol: PROTOCOL, id: id, adapter: name, at: now(),
      outcome: failure ? 'ERROR' : 'SUCCESS',
      attempts: attempts, duration_ms: Date.now() - started,
      input_hash: await digest(input),
      output_hash: failure ? null : await digest(output),
      hash_algorithm: root.crypto && root.crypto.subtle ? 'SHA-256' : null,
      error: failure ? safeError(failure) : null
    };
    history.push(record); if (history.length > 500) history.shift();
    emit('call.completed', record);
    return failure
      ? { ok: false, id: id, status: 'ADAPTER_ERROR', error: record.error, evidence: record }
      : { ok: true, id: id, status: 'OK', output: output, evidence: record };
  }
  async function health() {
    var rows = [];
    for (var pair of adapters.entries()) {
      var name = pair[0], entry = pair[1], status = entry.state, detail = null;
      if (entry.openUntil > Date.now()) status = 'circuit_open';
      else if (typeof entry.adapter.health === 'function') {
        try {
          var result = await timeout(entry.adapter.health(), Math.min(entry.timeoutMs, 5000), name + '.health');
          status = result === false || (result && result.ok === false) ? 'unhealthy' : 'healthy';
          detail = result;
        } catch (error) { status = 'unhealthy'; detail = safeError(error); }
      }
      rows.push({ name: name, status: status, detail: detail });
    }
    return {
      protocol: PROTOCOL, version: VERSION, at: now(),
      overall: rows.every(function (x) { return x.status === 'healthy' || x.status === 'registered'; }) ? 'healthy' : 'degraded',
      adapters: rows, count: rows.length
    };
  }
  async function recover(name) {
    var entry = adapters.get(name);
    if (!entry) return { ok: false, status: 'ADAPTER_NOT_FOUND' };
    if (typeof entry.adapter.recover !== 'function') {
      return { ok: false, status: 'RECOVERY_NOT_SUPPORTED', detail: 'Adapter has no explicit recovery handler' };
    }
    emit('adapter.recovery_started', { name: name });
    try {
      var result = await timeout(entry.adapter.recover(), entry.timeoutMs, name + '.recover');
      entry.failures = 0; entry.openUntil = 0; entry.state = 'registered';
      emit('adapter.recovery_completed', { name: name });
      return { ok: true, status: 'RECOVERY_COMPLETED', result: result };
    } catch (error) {
      entry.state = 'degraded';
      emit('adapter.recovery_failed', { name: name, error: safeError(error) });
      return { ok: false, status: 'RECOVERY_FAILED', error: safeError(error) };
    }
  }
  function getHistory(limit) { return history.slice(-clamp(limit, 1, 500, 50)); }
  function manifest() {
    return {
      protocol: PROTOCOL, version: VERSION,
      features: ['adapter-registry', 'health-checks', 'event-bus', 'bounded-timeouts',
        'idempotency-aware-retries', 'circuit-breaker', 'opt-in-adapter-recovery', 'sha256-evidence'],
      safety: ['no-code-mutation', 'no-secret-logging', 'no-retry-for-non-idempotent-calls',
        'recovery-is-explicit', 'missing-crypto-is-reported-not-faked']
    };
  }
  root.AKSI_SYSTEM_BRIDGE = {
    version: VERSION, protocol: PROTOCOL, register: register, call: call,
    health: health, recover: recover, on: on, history: getHistory,
    manifest: manifest
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.AKSI_SYSTEM_BRIDGE;
})(typeof globalThis !== 'undefined' ? globalThis : this);
