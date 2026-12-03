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


export function parseJSONStrict(source) {
  if (typeof source !== 'string') throw new TypeError('JSON input must be a string');
  let index = 0;
  const fail = message => { throw new SyntaxError(message + ' at offset ' + index); };
  const whitespace = () => {
    while (source[index] === ' ' || source[index] === '\\t' ||
      source[index] === '\\n' || source[index] === '\\r') index += 1;
  };
  const string = () => {
    if (source[index] !== '"') fail('Expected JSON string');
    const start = index++;
    while (index < source.length) {
      const code = source.charCodeAt(index);
      if (code === 0x22) {
        index += 1;
        try { return JSON.parse(source.slice(start, index)); }
        catch { fail('Invalid JSON string'); }
      }
      if (code < 0x20) fail('Unescaped control character in JSON string');
      if (code === 0x5C) {
        index += 1;
        if (index >= source.length) fail('Incomplete escape sequence');
        const escape = source[index];
        if (escape === 'u') {
          if (!/^[0-9a-fA-F]{4}$/.test(source.slice(index + 1, index + 5))) fail('Invalid Unicode escape');
          index += 5;
          continue;
        }
        if (!'"\\\\/bfnrt'.includes(escape)) fail('Invalid escape sequence');
      }
      index += 1;
    }
    fail('Unterminated JSON string');
  };
  const value = () => {
    whitespace();
    const char = source[index];
    if (char === '"') return string();
    if (char === '{') {
      index += 1;
      whitespace();
      const object = Object.create(null);
      const names = new Set();
      if (source[index] === '}') { index += 1; return object; }
      while (true) {
        whitespace();
        const key = string();
        if (names.has(key)) fail('Duplicate JSON object member ' + JSON.stringify(key));
        names.add(key);
        whitespace();
        if (source[index] !== ':') fail('Expected colon');
        index += 1;
        object[key] = value();
        whitespace();
        if (source[index] === '}') { index += 1; return object; }
        if (source[index] !== ',') fail('Expected comma or closing brace');
        index += 1;
      }
    }
    if (char === '[') {
      index += 1;
      whitespace();
      const array = [];
      if (source[index] === ']') { index += 1; return array; }
      while (true) {
        array.push(value());
        whitespace();
        if (source[index] === ']') { index += 1; return array; }
        if (source[index] !== ',') fail('Expected comma or closing bracket');
        index += 1;
      }
    }
    for (const [literal, result] of [['true', true], ['false', false], ['null', null]]) {
      if (source.startsWith(literal, index)) { index += literal.length; return result; }
    }
    const match = source.slice(index).match(/^-?(?:0|[1-9][0-9]*)(?:\\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/);
    if (match) {
      index += match[0].length;
      const number = Number(match[0]);
      if (!Number.isFinite(number)) fail('JSON number is outside finite IEEE-754 range');
      return number;
    }
    fail('Expected JSON value');
  };
  const result = value();
  whitespace();
  if (index !== source.length) fail('Unexpected trailing content');
  return result;
}

export function canonicalizeJCS(value) {
  return serialize(value, new Set());
}

export function canonicalizeJCSBytes(value) {
  return new TextEncoder().encode(canonicalizeJCS(value));
}
