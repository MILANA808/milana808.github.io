(function (root) {
  "use strict";

  var VERSION = "0.1.0";
  var MAX_INPUT = 512;
  var MAX_EXPONENT = 10000;

  function abs(n) { return n < 0n ? -n : n; }
  function gcd(a, b) {
    a = abs(a); b = abs(b);
    while (b !== 0n) { var t = a % b; a = b; b = t; }
    return a;
  }
  function rational(n, d) {
    if (d === 0n) throw new Error("Деление на ноль.");
    if (d < 0n) { n = -n; d = -d; }
    var g = gcd(n, d) || 1n;
    return { n: n / g, d: d / g };
  }
  function fromLiteral(raw) {
    var m = raw.toLowerCase().match(/^((?:\d+(?:\.\d*)?|\.\d+))(?:e([+-]?\d+))?$/);
    if (!m) throw new Error("Некорректное число.");
    var mantissa = m[1], exponent = Number(m[2] || 0);
    if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > MAX_EXPONENT) throw new Error("Слишком большая степень десятичной записи.");
    var parts = mantissa.split(".");
    var digits = parts.join("");
    var scale = (parts[1] || "").length - exponent;
    var n = BigInt(digits);
    return scale >= 0 ? rational(n, 10n ** BigInt(scale)) : rational(n * (10n ** BigInt(-scale)), 1n);
  }
  function add(a, b) { return rational(a.n * b.d + b.n * a.d, a.d * b.d); }
  function sub(a, b) { return rational(a.n * b.d - b.n * a.d, a.d * b.d); }
  function mul(a, b) { return rational(a.n * b.n, a.d * b.d); }
  function div(a, b) {
    if (b.n === 0n) throw new Error("Деление на ноль.");
    return rational(a.n * b.d, a.d * b.n);
  }
  function pow(a, e) {
    if (e.d !== 1n) throw new Error("В версии 0.1 показатель степени должен быть целым числом.");
    var k = e.n;
    if (abs(k) > BigInt(MAX_EXPONENT)) throw new Error("Показатель степени превышает лимит " + MAX_EXPONENT + ".");
    if (k < 0n && a.n === 0n) throw new Error("Ноль нельзя возводить в отрицательную степень.");
    var p = k < 0n ? -k : k;
    var result = rational(a.n ** p, a.d ** p);
    return k < 0n ? rational(result.d, result.n) : result;
  }
  function exact(r) { return r.d === 1n ? r.n.toString() : r.n.toString() + "/" + r.d.toString(); }
  function decimal(r) {
    var v = Number(r.n) / Number(r.d);
    return Number.isFinite(v) ? Number(v.toPrecision(15)).toString() : null;
  }
  function tokenize(s) {
    var tokens = [], i = 0;
    while (i < s.length) {
      if (/\s/.test(s[i])) { i++; continue; }
      var rest = s.slice(i), num = rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i);
      if (num) { tokens.push({ type: "number", value: num[0] }); i += num[0].length; continue; }
      if ("+-*/^()".indexOf(s[i]) >= 0) { tokens.push({ type: s[i], value: s[i] }); i++; continue; }
      throw new Error("Недопустимый символ «" + s[i] + "» в позиции " + (i + 1) + ".");
    }
    tokens.push({ type: "eof", value: "" });
    return tokens;
  }
  function evaluate(expression) {
    var source = String(expression == null ? "" : expression).trim();
    if (!source || source.length > MAX_INPUT) return { ok: false, error: "Введите выражение длиной от 1 до " + MAX_INPUT + " символов.", version: VERSION };
    var tokens, pos = 0, steps = [];
    function peek() { return tokens[pos]; }
    function take(type) {
      if (peek().type !== type) throw new Error("Ожидался символ «" + type + "».");
      return tokens[pos++];
    }
    function record(op, a, b, result) {
      steps.push({ operation: op, left: exact(a), right: b ? exact(b) : null, result: exact(result) });
      return result;
    }
    function primary() {
      if (peek().type === "number") return fromLiteral(take("number").value);
      if (peek().type === "(") {
        take("("); var value = sum(); take(")"); return value;
      }
      throw new Error("Ожидалось число или открывающая скобка.");
    }
    function power() {
      var a = primary();
      if (peek().type === "^") {
        take("^"); var b = unary(), r = pow(a, b); return record("pow", a, b, r);
      }
      return a;
    }
    function unary() {
      if (peek().type === "+") { take("+"); return unary(); }
      if (peek().type === "-") {
        take("-"); var v = unary(), r = rational(-v.n, v.d);
        return record("neg", v, null, r);
      }
      return power();
    }
    function product() {
      var a = unary();
      while (peek().type === "*" || peek().type === "/") {
        var op = tokens[pos++].type, b = unary(), r = op === "*" ? mul(a, b) : div(a, b);
        a = record(op, a, b, r);
      }
      return a;
    }
    function sum() {
      var a = product();
      while (peek().type === "+" || peek().type === "-") {
        var op = tokens[pos++].type, b = product(), r = op === "+" ? add(a, b) : sub(a, b);
        a = record(op, a, b, r);
      }
      return a;
    }
    try {
      tokens = tokenize(source);
      var result = sum();
      if (peek().type !== "eof") throw new Error("Лишний символ «" + peek().value + "».");
      var exactValue = exact(result);
      return {
        ok: true, expression: source, exact: exactValue,
        numerator: result.n.toString(), denominator: result.d.toString(),
        decimalApproximation: decimal(result), steps: steps,
        arithmetic: "exact-rational-BigInt", version: VERSION
      };
    } catch (error) {
      return { ok: false, expression: source, error: error && error.message ? error.message : "Ошибка вычисления.", version: VERSION };
    }
  }

  root.AKSIMathCore = { version: VERSION, evaluate: evaluate };
  if (typeof module !== "undefined" && module.exports) module.exports = root.AKSIMathCore;
})(typeof globalThis !== "undefined" ? globalThis : this);
