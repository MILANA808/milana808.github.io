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

  let networkCalls = 0;
  global.fetch=async()=>{networkCalls++;throw new Error("network must not be called without approval");};
  const blockedResearch=await B.research("AKSI");
  assert.equal(blockedResearch.status,"blocked");
  assert.equal(blockedResearch.network,false);
  assert.equal(blockedResearch.offline,true);
  assert.equal(networkCalls,0,"research must fail closed before any network request");
  global.AKSIPolicyFirewall={decide:(policy,capability)=>({allowed:policy==="sovereign"&&capability==="network",reason:"explicitly_allowed"})};

  global.fetch=async url=>String(url).includes("opensearch")
    ? {ok:true,status:200,json:async()=>["AKSI",["AKSI"],[],["https://ru.wikipedia.org/wiki/AKSI"]]}
    : {ok:true,status:200,json:async()=>({title:"AKSI",extract:"Тестовая выдержка"})};
  const research=await B.research("AKSI");
  assert.equal(research.provider,"wikipedia");
  assert.equal(research.status,"ok");
  assert.equal(research.network,true);
  assert.equal(research.offline,false,"Wikipedia research must not be mislabeled as offline");
  assert.equal(research.sources.length,1);

  global.fetch=async()=>{throw new Error("network unavailable");};
  const unavailable=await B.research("AKSI");
  assert.equal(unavailable.status,"unavailable");
  assert.equal(unavailable.offline,false,"a failed network attempt is not offline research");
  assert.equal(unavailable.errors.length,1);
  assert.match(unavailable.text,/не удалось получить данные из сети/i);

  console.log("AKSI Bot math integration: 4 math routes + 2 network-status cases passed");
})().catch(error=>{console.error(error);process.exitCode=1;});
