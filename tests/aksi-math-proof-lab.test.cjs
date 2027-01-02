const assert = require("node:assert/strict");
require("../aksi-math-intelligence.js");
require("../aksi-polynomial-proof.js");

const M = globalThis.AKSI_MATH_INTELLIGENCE;
const P = globalThis.AKSI_POLYNOMIAL_PROOF;

assert.ok(M && P, "math and polynomial modules must load");

const fraction = M.solve("1/3 + 1/6");
assert.equal(fraction.value, "1/2");
assert.equal(M.verify(fraction.certificate).ok, true);

const decimal = M.solve("0.1 + 0.2");
assert.equal(decimal.value, "3/10");
assert.equal(M.verify(decimal.certificate).ok, true);

assert.throws(() => M.solve("1/0"), /ноль/i);

const identity = P.prove("(x+y)^2 = x^2 + 2*x*y + y^2");
assert.equal(identity.status, "ALGEBRAIC_IDENTITY_PROVED");
assert.equal(P.verify(identity.certificate).ok, true);

const nonIdentity = P.prove("x^2 = x^3");
assert.equal(nonIdentity.status, "NOT_IDENTICAL");
assert.equal(P.verify(nonIdentity.certificate).ok, true);
assert.equal(P.verify(nonIdentity.certificate).identity, false);

const tampered = JSON.parse(JSON.stringify(fraction.certificate));
tampered.result.canonical = "999";
assert.equal(M.verify(tampered).ok, false);

console.log("AKSI Math & Proof Lab: 7 assertions passed");
