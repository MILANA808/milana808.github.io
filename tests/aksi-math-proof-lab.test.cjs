const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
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
assert.throws(() => M.solve("0^-1"), /не определена/i);
assert.throws(() => M.solve("2^1.5"), /целым числом/i);
assert.throws(() => M.solve("2^257"), /целым числом/i);
assert.throws(() => M.solve("2 +"), /Ожидалось число/i);
assert.throws(() => M.solve("2 + @"), /Не понимаю фрагмент/i);

const identity = P.prove("(x+y)^2 = x^2 + 2*x*y + y^2");
assert.equal(identity.status, "ALGEBRAIC_IDENTITY_PROVED");
assert.equal(P.verify(identity.certificate).ok, true);

const tamperedPolynomial = JSON.parse(JSON.stringify(identity.certificate));
tamperedPolynomial.lhs[0].numerator = "999";
assert.equal(P.verify(tamperedPolynomial).ok, false);
const tamperedField = JSON.parse(JSON.stringify(identity.certificate));
tamperedField.field = "R";
assert.equal(P.verify(tamperedField).ok, false);
const tamperedMethod = JSON.parse(JSON.stringify(identity.certificate));
tamperedMethod.method = "unverified method";
assert.equal(P.verify(tamperedMethod).ok, false);
const missingPolynomialFields = JSON.parse(JSON.stringify(identity.certificate));
delete missingPolynomialFields.difference;
assert.equal(P.verify(missingPolynomialFields).ok, false);
const changedPolynomialInput = JSON.parse(JSON.stringify(identity.certificate));
changedPolynomialInput.input = "x = y";
assert.equal(P.verify(changedPolynomialInput).ok, false);
assert.equal(P.verify({ protocol: "AKSI-POLY-ID/0.1", input: "x=x" }).ok, false);
assert.throws(() => P.prove("x^9 = x^9"), /от 0 до 8/i);

const nonIdentity = P.prove("x^2 = x^3");
assert.equal(nonIdentity.status, "NOT_IDENTICAL");
assert.equal(P.verify(nonIdentity.certificate).ok, true);
assert.equal(P.verify(nonIdentity.certificate).identity, false);

const tampered = JSON.parse(JSON.stringify(fraction.certificate));
tampered.result.canonical = "999";
assert.equal(M.verify(tampered).ok, false);

// Differential test: the Python oracle uses a different parser and
// fractions.Fraction implementation; it does not call AKSI's arithmetic code.
const vectors = [
  "1/3 + 1/6",
  "0.1 + 0.2",
  "(7/9) * (27/14)",
  "5 - 11/4",
  "2.75 + 0.125",
  "(3/5) / (9/10)",
  "-2 + 5/3",
  "(1 + 2) * (4 - 7/3)",
  "2^8",
  "(3/2)^-3",
  "2^3*2",
  "2*3^2",
  "-2^2",
  "(-2)^2",
  "2^3^2",
  "2^-2",
  "0^0",
  "0.0001 + 0.0099",
  "((17/19) * (19/17)) - 1"
];
const oracleCases = vectors.map(expression => ({
  expression,
  aksi: M.solve(expression).value
}));
const oracle = spawnSync("python3", [
  path.join(__dirname, "aksi-rational-independent-oracle.py")
], {
  input: JSON.stringify(oracleCases),
  encoding: "utf8"
});
assert.equal(oracle.error, undefined, oracle.error && oracle.error.message);
assert.equal(oracle.status, 0, oracle.stderr || oracle.stdout);
assert.match(oracle.stdout, /19 vectors passed/);

console.log("AKSI Math & Proof Lab: regression checks + 19 independent rational oracle vectors passed");
