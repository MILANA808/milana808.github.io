"use strict";
const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");
const { createJournal } = require("../aksi-math-journal.js");

(async () => {
  const journal = createJournal(webcrypto);
  const a = await journal.append({ expression: "1/3+1/6", exact: "1/2" });
  const b = await journal.append({ expression: "0.1+0.2", exact: "3/10" });
  assert.equal(a.sequence, 1);
  assert.equal(b.sequence, 2);
  assert.equal(b.previousHash, a.hash);
  assert.equal((await journal.verify()).valid, true);

  const changed = journal.list();
  changed[0].payload.exact = "2/2";
  assert.equal((await journal.verify(changed)).valid, false);

  const brokenLink = journal.list();
  brokenLink[1].previousHash = "0".repeat(64);
  assert.equal((await journal.verify(brokenLink)).valid, false);

  const imported = createJournal(webcrypto);
  imported.import(journal.list());
  assert.equal((await imported.verify()).valid, true);
  console.log("AKSI math hash-chain journal tests: all passed");
})().catch(error => { console.error(error); process.exitCode = 1; });
