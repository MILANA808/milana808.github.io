"use strict";
const assert=require("node:assert/strict");

// Simulate the browser storage/network boundary used by AKSI Bot startup.
global.sessionStorage={removeItem(){}};
global.localStorage={getItem(){return "[]";},setItem(){}};
global.fetch=async()=>({ok:true,json:async()=>({items:[]})});

require("../aksi-polynomial-proof.js");
require("../aksi-math-intelligence.js");
require("../aksi-bot.js");

(async()=>{
  const B=global.AKSI_BOT;
  assert.ok(B,"bot API must initialize");

  const arithmetic=await B.think("Сколько будет одна треть плюс одна шестая?");
  assert.equal(arithmetic.source,"math-core");
  assert.equal(arithmetic.offline,true);
  assert.equal(arithmetic.exact,true);
  assert.match(arithmetic.text,/1\/2/);
  assert.equal(global.AKSI_MATH_INTELLIGENCE.verify(arithmetic.certificate).ok,true);

  const identity=await B.think("Докажи, что (x+y)^2 равно x^2 + 2*x*y + y^2");
  assert.equal(identity.source,"polynomial-proof");
  assert.equal(identity.offline,true);
  assert.equal(identity.identity,true);
  assert.equal(identity.classification,"ALGEBRAIC_IDENTITY_PROVED");
  assert.equal(global.AKSI_POLYNOMIAL_PROOF.verify(identity.certificate).ok,true);

  const notIdentity=await B.think("x^2+1=(x+1)*(x-1)");
  assert.equal(notIdentity.source,"polynomial-proof");
  assert.equal(notIdentity.identity,false);
  assert.equal(notIdentity.classification,"NOT_IDENTICAL");

  const unsupported=await B.think("x/y=y");
  assert.equal(unsupported.source,"polynomial-proof");
  assert.equal(unsupported.classification,"UNVERIFIED");
  assert.match(unsupported.text,/не поддерживается/i);

  console.log("AKSI Bot math integration: 4 end-to-end routing cases passed");
})().catch(error=>{console.error(error);process.exitCode=1;});
