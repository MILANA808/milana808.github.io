"use strict";
const fs = require("node:fs");
const path = require("node:path");

const SECRET_PATTERNS = [
  ["AKSI test secret", /AKSI_TEST_SECRET_[A-Z0-9]{16,}/g],
  ["PEM private key", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
  ["GitHub token", /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g],
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/g],
  ["OpenAI-style API key", /\bsk-[A-Za-z0-9]{24,}\b/g]
];

const CLAIM_PATTERNS = [
  ["absolute cryptographic security", /криптографически\s+непробиваем|\bproven\s+secure\b/i],
  ["unsupported quantum-first claim", /перв(?:ый|ого)\s+живой\s+квантов/i],
  ["unsupported consciousness proof", /доказываем\s+(?:вместе\s+)?сознани/i],
  ["disabled ML-KEM presented as active", /(?:опционально|optionally)\s+ML-KEM/i]
];

function scanSecrets(text) {
  const findings = [];
  for (const [label, pattern] of SECRET_PATTERNS) {
    pattern.lastIndex = 0;
    if (pattern.test(String(text))) findings.push(label);
  }
  return findings;
}

function scanClaims(text) {
  const source = String(text);
  const findings = CLAIM_PATTERNS.filter(([, pattern]) => pattern.test(source)).map(([label]) => label);
  if (/(?:post-quantum|пост-квант)/i.test(source) &&
      !/(?:not|no|не|нет|disabled|отключ[её]н|экспериментальн)/i.test(source)) {
    findings.push("unqualified post-quantum wording");
  }
  if (/\bAGI\b/i.test(source) && !/(?:не заявляем|не является|not an? AGI|non-claim|ограничени)/i.test(source)) {
    findings.push("unqualified AGI wording");
  }
  return findings;
}

function scanFiles(root, relativePaths) {
  const results = [];
  for (const relative of relativePaths) {
    const absolute = path.join(root, relative);
    if (!fs.existsSync(absolute)) continue;
    const stat = fs.statSync(absolute);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
        if (entry.isFile()) {
          const child = path.join(relative, entry.name);
          const findings = scanSecrets(fs.readFileSync(path.join(root, child), "utf8"));
          if (findings.length) results.push({ path: child, findings });
        }
      }
    } else {
      const findings = scanSecrets(fs.readFileSync(absolute, "utf8"));
      if (findings.length) results.push({ path: relative, findings });
    }
  }
  return results;
}

module.exports = { scanSecrets, scanClaims, scanFiles };
