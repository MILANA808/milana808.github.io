/* AKSI JCS boundary adapter — RFC 8785-compatible JSON value serialization.
 * Scope: JSON values only. Parsing duplicate member names is a separate boundary.
 * Do not pass untrusted text through JSON.parse before duplicate-key validation.
 */
'use strict';

function assertWellFormedString(value, label) {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 0xD800 && code <= 0xDBFF) {
      const next = value.charCodeAt(i + 1);
      if (!(next >= 0xDC00 && next <= 0xDFFF)) {
        throw new TypeError(label + ': lone high surrogate');
      }
      i += 1;
    } else if (code >= 0xDC00 && code <= 0xDFFF) {
      throw new TypeError(label + ': lone low surrogate');
    }
  }
}

function quote(value) {
  assertWellFormedString(value, 'JCS string');
  return JSON.stringify(value);
}

function serialize(value, seen) {
  if (value === null) return 'null';
  if (typeof value === 'string') return quote(value);
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError('JCS rejects non-finite numbers');
    return JSON.stringify(value); // ECMAScript NumberToString; includes -0 => 0.
  }
  if (typeof value !== 'object') {
    throw new TypeError('JCS accepts JSON values only');
  }
  if (seen.has(value)) throw new TypeError('JCS rejects cyclic structures');
  seen.add(value);
  let result;
  if (Array.isArray(value)) {
    const keys = Object.keys(value);
    if (keys.length !== value.length || keys.some((key, index) => key !== String(index))) {
      throw new TypeError('JCS rejects sparse arrays and extra array properties');
    }
    result = '[' + value.map(item => serialize(item, seen)).join(',') + ']';
  } else {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError('JCS accepts plain objects only');
    }
    const keys = Object.keys(value).sort(); // ECMAScript sort is UTF-16 code-unit order.
    result = '{' + keys.map(key => {
      assertWellFormedString(key, 'JCS property name');
      return quote(key) + ':' + serialize(value[key], seen);
    }).join(',') + '}';
  }
  seen.delete(value);
  return result;
}

export function canonicalizeJCS(value) {
  return serialize(value, new Set());
}

export function canonicalizeJCSBytes(value) {
  return new TextEncoder().encode(canonicalizeJCS(value));
}
