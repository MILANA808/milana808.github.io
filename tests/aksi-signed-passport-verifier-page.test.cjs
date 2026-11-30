const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const html = fs.readFileSync("verify-passport/index.html", "utf8");
const provider = html.indexOf('<script src="/aksi-crypto-provider.js?v=1"></script>');
const codec = html.indexOf('<script src="/modules/evidence-passport.js?v=1"></script>');
const signed = html.indexOf('<script src="/modules/aksi-signed-evidence-passport.js?v=1"></script>');
assert.ok(provider >= 0 && provider < codec && codec < signed, "verifier dependencies must load in order");
assert.match(html, /MAX_BYTES = 1024 \* 1024/);
assert.match(html, /file\.text\(\)/);
assert.match(html, /AKSISignedEvidencePassport\.verify\(passport\)/);
assert.match(html, /AKSIEvidencePassport\.verify\(passport\)/);
assert.match(html, /textContent/);
assert.doesNotMatch(html, /\.innerHTML\s*=/, "untrusted passport content must never be rendered as HTML");
assert.doesNotMatch(html, /fetch\s*\(/, "passport verification must remain local-only");
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(match => !/\bsrc\s*=/.test(match[1]))
  .map(match => match[2]).filter(source => source.trim());
assert.equal(scripts.length, 1);
scripts.forEach((source, index) => new vm.Script(source, { filename: "verify-passport/index.html:inline-" + index }));
console.log("AKSI signed passport verifier page tests: OK");
