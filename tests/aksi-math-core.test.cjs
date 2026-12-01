"use strict";
const assert = require("node:assert/strict");
const math = require("../aksi-math-core.js");

function value(expression, expected) {
  const result = math.evaluate(expression);
  assert.equal(result.ok, true, expression + ": " + result.error);
  assert.equal(result.exact, expected, expression);
  return result;
}

assert.equal(math.version, "0.1.0");
value("1/3 + 1/6", "1/2");
value("0.1 + 0.2", "3/10");
value("1.25 * 8", "10");
value("(2 + 3)^5", "3125");
value("-3^2", "-9");
value("2^-3", "1/8");
value("1e-3 + 2e-3", "3/1000");
value("999999999999999999999999 + 1", "1000000000000000000000000");
value("7/21", "1/3");
value("2*(3+4)/7", "2");
assert.equal(math.evaluate("1/0").ok, false);
assert.equal(math.evaluate("0^-1").ok, false);
assert.equal(math.evaluate("2^1.5").ok, false);
assert.equal(math.evaluate("1+window.alert(1)").ok, false);
assert.equal(math.evaluate("1+").ok, false);
assert.equal(math.evaluate("").ok, false);
assert.equal(math.evaluate("1e10001").ok, false);
assert.equal(math.evaluate("9".repeat(513)).ok, false);

const result = math.evaluate("1/3 + 1/6");
assert.equal(result.numerator, "1");
assert.equal(result.denominator, "2");
assert.equal(result.arithmetic, "exact-rational-BigInt");
assert.ok(Array.isArray(result.steps));
console.log("AKSI exact rational math core tests: all passed");
