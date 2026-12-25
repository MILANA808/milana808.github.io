/* AKSI Polynomial Proof v0.1 — exact polynomial identity checker over Q.
 * Canonicalizes bounded polynomial expressions; no eval or dynamic code execution.
 * A zero difference proves an identity for all real substitutions.
 */
(function(G){
  "use strict";
  var VERSION="0.1.0", MAX_INPUT=512, MAX_TERMS=2048, MAX_DEGREE=32, MAX_POWER=8, MAX_BITS=4096;
  function abs(n){return n<0n?-n:n;}
  function gcd(a,b){a=abs(a);b=abs(b);while(b){var t=a%b;a=b;b=t;}return a||1n;}
  function q(n,d){
    if(d===0n)throw Error("Деление на ноль.");
    if(d<0n){n=-n;d=-d;}
    var g=gcd(n,d);n/=g;d/=g;
    if(abs(n).toString(2).length>MAX_BITS||d.toString(2).length>MAX_BITS)throw Error("Превышен лимит точности.");
    return {n:n,d:d};
  }
  function qadd(a,b){return q(a.n*b.d+b.n*a.d,a.d*b.d);}
  function qsub(a,b){return q(a.n*b.d-b.n*a.d,a.d*b.d);}
  function qmul(a,b){return q(a.n*b.n,a.d*b.d);}
  function qdiv(a,b){if(b.n===0n)throw Error("Деление на ноль.");return q(a.n*b.d,a.d*b.n);}
  function qstr(a){return a.d===1n?String(a.n):String(a.n)+"/"+String(a.d);}
  function parseDecimal(s){
    var p=s.split("."),w=p[0]||"0",f=p[1]||"";
    if((w+f).length>256)throw Error("Слишком длинное число.");
    return q(BigInt(w+f||"0"),10n**BigInt(f.length));
  }
  function monoKey(vars){return Object.keys(vars).filter(k=>vars[k]>0).sort().map(k=>k+"^"+vars[k]).join("*");}
  function polyConst(v){return new Map([["",{vars:{},c:v}]]);}
  function polyVar(name){var vars=Object.create(null);vars[name]=1;return new Map([[monoKey(vars),{vars:vars,c:q(1n,1n)}]]);}
  function cleanSet(out,key,vars,c){
    if(c.n===0n)out.delete(key);else out.set(key,{vars:vars,c:c});
    if(out.size>MAX_TERMS)throw Error("Превышен лимит количества членов многочлена.");
  }
  function polyAdd(a,b,sign){
    var out=new Map();
    a.forEach(function(term,key){
      if(term.c.n!==0n)cleanSet(out,key,term.vars,term.c);
    });
    b.forEach(function(term,key){
      var prev=out.get(key),signed=sign===1n?term.c:q(-term.c.n,term.c.d);
      var c=prev?qadd(prev.c,signed):signed;
      cleanSet(out,key,term.vars,c);
    });
    return out;
  }
  function polyMul(a,b){
    var out=new Map();
    a.forEach(function(x){
      b.forEach(function(y){
        var vars=Object.assign(Object.create(null),x.vars);
        Object.keys(y.vars).forEach(function(k){vars[k]=(vars[k]||0)+y.vars[k];});
        var degree=Object.keys(vars).reduce(function(s,k){return s+vars[k];},0);
        if(degree>MAX_DEGREE)throw Error("Превышена максимальная степень многочлена.");
        var key=monoKey(vars),prev=out.get(key),c=qmul(x.c,y.c);
        if(prev)c=qadd(prev.c,c);
        cleanSet(out,key,vars,c);
      });
    });
    return out;
  }
  function polyScaleDiv(a,k){
    if(k.n===0n)throw Error("Деление на ноль.");
    var out=new Map();
    a.forEach(function(term,key){out.set(key,{vars:term.vars,c:qdiv(term.c,k)});});
    return out;
  }
  function polyPow(a,n){
    if(n<0||n>MAX_POWER)throw Error("Степень многочлена должна быть от 0 до 8.");
    var out=polyConst(q(1n,1n));
    for(var i=0;i<n;i++)out=polyMul(out,a);
    return out;
  }
  function canonical(p){
    return Array.from(p.entries()).filter(function(x){return x[1].c.n!==0n;}).sort(function(a,b){return a[0]<b[0]?-1:a[0]>b[0]?1:0;}).map(function(x){
      return {monomial:x[0]||"1",numerator:String(x[1].c.n),denominator:String(x[1].c.d)};
    });
  }
  function isZero(p){
    var zero=true;
    p.forEach(function(term){if(term.c.n!==0n)zero=false;});
    return zero;
  }
  function tokenize(s){
    if(!s||s.length>MAX_INPUT)throw Error("Пустое или слишком длинное выражение.");
    var out=[],i=0;
    while(i<s.length){
      if(/\s/.test(s[i])){i++;continue;}
      var r=s.slice(i),m=r.match(/^(?:\d+(?:\.\d*)?|\.\d+)/);
      if(m){out.push({t:"num",v:m[0]});i+=m[0].length;continue;}
      m=r.match(/^[A-Za-z][A-Za-z0-9_]*/);
      if(m){out.push({t:"id",v:m[0]});i+=m[0].length;continue;}
      if("+-*/^()".indexOf(s[i])>=0){out.push({t:s[i],v:s[i]});i++;continue;}
      throw Error("Недопустимый символ в формуле: "+s[i]);
    }
    return out;
  }
  function parsePoly(s){
    var ts=tokenize(s),at=0;
    function peek(t){return ts[at]&&ts[at].t===t;}
    function primary(){
      if(peek("num"))return polyConst(parseDecimal(ts[at++].v));
      if(peek("id"))return polyVar(ts[at++].v);
      if(peek("(")){at++;var p=expr();if(!peek(")"))throw Error("Не закрыта скобка.");at++;return p;}
      throw Error("Ожидалось число, переменная или скобка.");
    }
    function power(){
      var p=primary();
      if(peek("^")){
        at++;var e=unary();
        if(e.size!==1||!e.has(""))throw Error("Показатель степени должен быть целой константой.");
        var v=e.get("").c;
        if(v.d!==1n)throw Error("Показатель степени должен быть целым.");
        p=polyPow(p,Number(v.n));
      }
      return p;
    }
    function unary(){
      if(peek("+")){at++;return unary();}
      if(peek("-")){at++;return polyMul(polyConst(q(-1n,1n)),unary());}
      return power();
    }
    function term(){
      var p=unary();
      while(peek("*")||peek("/")){
        var op=ts[at++].t,r=unary();
        if(op==="*")p=polyMul(p,r);
        else{
          if(r.size!==1||!r.has(""))throw Error("Деление на переменную или многочлен не поддерживается.");
          p=polyScaleDiv(p,r.get("").c);
        }
      }
      return p;
    }
    function expr(){
      var p=term();
      while(peek("+")||peek("-")){
        var op=ts[at++].t,r=term();
        p=polyAdd(p,r,op==="+"?1n:-1n);
      }
      return p;
    }
    var p=expr();
    if(at!==ts.length){
      var previous=ts[at-1],next=ts[at];
      if(previous&&next&&((previous.t==="num"||previous.t==="id"||previous.t===")")&&(next.t==="num"||next.t==="id"||next.t==="(")))
        throw Error("Лишний фрагмент формулы. Используйте явный знак умножения, например 2*x.");
      throw Error("Лишний фрагмент формулы.");
    }
    return p;
  }
  function normalizeEquation(input){
    return String(input||"").trim()
      .replace(/^(?:докажи(?:те)?|проверь(?:те)?)(?:\s*,?\s*(?:что|тождество))?\s*/i,"")
      .replace(/\s+равно\s+/i,"=");
  }
  function prove(input){
    var original=String(input||"").trim(),s=normalizeEquation(original),parts=s.split("=");
    if(parts.length!==2||!parts[0].trim()||!parts[1].trim())throw Error("Нужно ровно одно равенство вида левая_часть = правая_часть.");
    var lhs=parsePoly(parts[0]),rhs=parsePoly(parts[1]),diff=polyAdd(lhs,rhs,-1n);
    var cert={protocol:"AKSI-POLY-ID/0.1",input:original,normalizedInput:s,field:"Q",lhs:canonical(lhs),rhs:canonical(rhs),difference:canonical(diff),method:"exact sparse-polynomial normalization"};
    return {ok:true,identity:isZero(diff),status:isZero(diff)?"ALGEBRAIC_IDENTITY_PROVED":"NOT_IDENTICAL",certificate:cert,
      explanation:isZero(diff)?"Тождество доказано точной нормализацией многочленов над Q. Оно верно для всех вещественных значений переменных.":"Левая и правая части — разные многочлены. Контрпример автоматически не утверждается."};
  }
  function verify(c){
    if(!c||c.protocol!=="AKSI-POLY-ID/0.1"||typeof c.input!=="string")return {ok:false,reason:"Некорректный сертификат."};
    try{
      var r=prove(c.input),x=r.certificate;
      var ok=r.identity&&x.normalizedInput===c.normalizedInput&&JSON.stringify(x.lhs)===JSON.stringify(c.lhs)&&JSON.stringify(x.rhs)===JSON.stringify(c.rhs)&&JSON.stringify(x.difference)===JSON.stringify(c.difference);
      return {ok:ok,status:ok?"REPLAY_VERIFIED":"CERTIFICATE_MISMATCH"};
    }catch(e){return {ok:false,reason:String(e.message||e)};}
  }
  function isIdentityIntent(s){s=String(s||"");return (s.indexOf("=")>=0||/\sравно\s/i.test(s))&&/[A-Za-z0-9]/.test(s);}
  G.AKSI_POLYNOMIAL_PROOF={version:VERSION,prove:prove,verify:verify,isIdentityIntent:isIdentityIntent,limits:{input:MAX_INPUT,terms:MAX_TERMS,degree:MAX_DEGREE,power:MAX_POWER,coefficientBits:MAX_BITS}};
})(typeof window!=="undefined"?window:globalThis);
