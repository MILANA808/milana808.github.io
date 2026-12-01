const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

test("playground signing keys are stored as non-extractable CryptoKeys, not PKCS8 bytes", () => {
  for (const file of ["aksi-playground/index.html", "quantum-playground/index.html"]) {
    const source = fs.readFileSync(file, "utf8");
    assert.match(source, /privateKey\.extractable===false|privateKey\.extractable === false/, file + " must reject extractable stored keys");
    assert.match(source, /importKey\(["']pkcs8["'][\s\S]*?false,\s*\[["']sign["']\]\)/, file + " must migrate legacy PKCS8 as non-extractable");
    assert.match(source, /idbSet\(["']ed25519["'],?\s*\{[^}]*privateKey/, file + " must store a CryptoKey");
    assert.doesNotMatch(source, /exportKey\(["']pkcs8["']/, file + " must not export PKCS8 private bytes");
    assert.doesNotMatch(source, /priv:\s*bufToHex/, file + " must not persist PKCS8 hex");
  }
});
