const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

test("remaining signing demos do not generate extractable private keys", () => {
  const cases = [
    ["aksi-exocortex.js", /generateKey\([\s\S]*?\{\s*name:\s*"ECDSA",\s*namedCurve:\s*"P-256"\s*\},\s*false,\s*\["sign",\s*"verify"\]/],
    ["aksi-unity.p0.js", /generateKey\(\{name:"ECDSA",namedCurve:"P-256"\},false,\["sign","verify"\]\)/],
    ["aksi-vai-receipts.js", /generateKey\(\{name:'Ed25519'\},false,\['sign','verify'\]\)/]
  ];
  for (const [file, pattern] of cases) {
    const source = fs.readFileSync(file, "utf8");
    assert.match(source, pattern, file + " must generate a non-extractable signing key");
    assert.doesNotMatch(source, /exportKey\(['"]pkcs8['"]/, file + " must not export private PKCS8 bytes");
  }
});
