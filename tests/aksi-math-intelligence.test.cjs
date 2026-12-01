"use strict";
const assert=require("node:assert/strict");
require("../aksi-math-intelligence.js");
const M=globalThis.AKSI_MATH_INTELLIGENCE;
assert.equal(M.solve("1/3 + 1/6").value,"1/2");
assert.equal(M.solve("Сколько будет одна треть плюс одна шестая?").value,"1/2");
assert.equal(M.solve("одна шестая.").value,"1/6");
assert.equal(M.solve("(2 + 3) * 7 / 5").value,"7");
assert.equal(M.solve("0.1 + 0.2").value,"3/10");
assert.equal(M.solve("2^10").value,"1024");
assert.equal(M.solve("-3/4 + 1/2").value,"-1/4");
assert.equal(M.verify(M.solve("123456789012345678901234567890/3").certificate).ok,true);
const c=M.solve("7/9 + 2/9").certificate;
c.result.canonical="2"; assert.equal(M.verify(c).ok,false);
const astTamper=M.solve("2+2").certificate; astTamper.ast.op="sub"; assert.equal(M.verify(astTamper).ok,false);
assert.throws(()=>M.solve("1/0"),/ноль/i);
assert.throws(()=>M.solve("2^(300)"),/Степень/);
assert.throws(()=>M.solve("1 + alert(1)"),/Не понимаю/);
assert.equal(M.isMathIntent("вычисли 4*5"),true);
assert.equal(M.isMathIntent("привет, как дела?"),false);
console.log("AKSI Math Intelligence: 15 direct assertions passed");

// Exhaustive finite regression over a small rational domain.
// The expected-value oracle below uses a separate implementation in the test.
function gcdRef(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){const r=a%b;a=b;b=r;}return a||1n;}
function expectedRef(n,d){if(d<0n){n=-n;d=-d;}const g=gcdRef(n,d);n/=g;d/=g;return d===1n?String(n):String(n)+"/"+String(d);}
for(let an=-3;an<=3;an++) for(let ad=1;ad<=4;ad++)
for(let bn=-3;bn<=3;bn++) for(let bd=1;bd<=4;bd++) {
  const a=BigInt(an), da=BigInt(ad), b=BigInt(bn), db=BigInt(bd);
  assert.equal(M.solve("(" + an + "/" + ad + ") + (" + bn + "/" + bd + ")").value, expectedRef(a*db+b*da,da*db));
  assert.equal(M.solve("(" + an + "/" + ad + ") - (" + bn + "/" + bd + ")").value, expectedRef(a*db-b*da,da*db));
  assert.equal(M.solve("(" + an + "/" + ad + ") * (" + bn + "/" + bd + ")").value, expectedRef(a*b,da*db));
  if (b!==0n) assert.equal(M.solve("(" + an + "/" + ad + ") / (" + bn + "/" + bd + ")").value, expectedRef(a*db,da*b));
}
console.log("AKSI Math Intelligence: finite rational-domain regression passed");
