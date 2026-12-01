/* AKSI Math Intelligence v1.0 — exact rational arithmetic, no eval/Function.
 * Scope: a deliberately small arithmetic language with replayable certificates.
 * It does not claim general theorem proving or quantum computation.
 */
(function (G) {
  "use strict";
  var VERSION = "1.0.0-exact-rational";
  var MAX_INPUT = 256, MAX_DIGITS = 256, MAX_BITS = 4096, MAX_POWER = 256;

  function abs(n) { return n < 0n ? -n : n; }
  function gcd(a, b) {
    a = abs(a); b = abs(b);
    while (b !== 0n) { var t = a % b; a = b; b = t; }
    return a || 1n;
  }
  function rat(n, d) {
    if (d === 0n) throw Error("Деление на ноль.");
    if (d < 0n) { n = -n; d = -d; }
    var g = gcd(n, d); n /= g; d /= g;
    if (abs(n).toString(2).length > MAX_BITS || d.toString(2).length > MAX_BITS)
      throw Error("Превышен лимит точности AKSI Math.");
    return { n:n, d:d };
  }
  function add(a,b) { return rat(a.n*b.d+b.n*a.d,a.d*b.d); }
  function sub(a,b) { return rat(a.n*b.d-b.n*a.d,a.d*b.d); }
  function mul(a,b) { return rat(a.n*b.n,a.d*b.d); }
  function div(a,b) { if (b.n===0n) throw Error("Деление на ноль."); return rat(a.n*b.d,a.d*b.n); }
  function pow(a,e) {
    if (e.d!==1n || abs(e.n)>BigInt(MAX_POWER)) throw Error("Степень должна быть целым числом от -256 до 256.");
    var k=Number(e.n);
    if (k<0 && a.n===0n) throw Error("Нулевая степень с отрицательным показателем не определена.");
    if (k<0) return rat(a.d ** BigInt(-k), a.n ** BigInt(-k));
    return rat(a.n ** BigInt(k), a.d ** BigInt(k));
  }
  function fmt(a) { return a.d===1n ? String(a.n) : String(a.n)+"/"+String(a.d); }
  function decimal(s) {
    var neg=s[0]==="-"; if (neg) s=s.slice(1);
    var p=s.split("."), whole=p[0]||"0", frac=p[1]||"";
    if ((whole+frac).length>MAX_DIGITS) throw Error("Слишком длинное число.");
    var den=10n ** BigInt(frac.length), num=BigInt(whole+frac||"0");
    if (neg) num=-num;
    return rat(num,den);
  }
  function normalizeWords(s) {
    s=s.toLowerCase().replace(/ё/g,"е").replace(/[,:?]/g," ").replace(/[.!;]\s*$/,"").replace(/^\s*(сколько\s+будет|вычисли|посчитай|реши|calculate|compute)\s*/i,"");
    var fractions=[
      [/одн[ау]\s+третью?/g," 1/3 "],[/одн[ау]\s+треть/g," 1/3 "],
      [/одн[ау]\s+шестую?/g," 1/6 "],[/одна\s+шестая/g," 1/6 "],[/одн[ау]\s+пятую?/g," 1/5 "],
      [/одн[ау]\s+вторую?/g," 1/2 "],[/половину/g," 1/2 "],
      [/one\s+third/g," 1/3 "],[/one\s+half/g," 1/2 "],
      [/one\s+sixth/g," 1/6 "]
    ];
    fractions.forEach(function(x){s=s.replace(x[0],x[1]);});
    return s.replace(/(^|\s)(плюс|прибавить|и|plus)(?=\s|$)/g,"$1 + ")
      .replace(/(^|\s)(минус|вычесть|minus)(?=\s|$)/g,"$1 - ")
      .replace(/(^|\s)(умножить\s+на|умножить|times|multiplied\s+by)(?=\s|$)/g,"$1 * ")
      .replace(/(^|\s)(разделить\s+на|делить\s+на|divided\s+by)(?=\s|$)/g,"$1 / ")
      .replace(/скобка\s+открывается/g," ( ")
      .replace(/скобка\s+закрывается/g," ) ")
      .replace(/,/g,".");
  }
  function tokenize(s) {
    if (!s || s.length>MAX_INPUT) throw Error("Пустое или слишком длинное выражение.");
    var tokens=[], i=0;
    while(i<s.length) {
      if (/\s/.test(s[i])) {i++;continue;}
      var rest=s.slice(i), m=rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)/);
      if(m) { if(m[0].length>MAX_DIGITS) throw Error("Слишком длинное число."); tokens.push({t:"num",v:m[0]});i+=m[0].length;continue; }
      if ("+-*/^()".indexOf(s[i])>=0) {tokens.push({t:s[i],v:s[i]});i++;continue;}
      throw Error("Не понимаю фрагмент: «"+s.slice(i,i+16)+"». Поддерживаются числа, + − × ÷, степени и скобки.");
    }
    return tokens;
  }
  function parse(input) {
    var normalized=normalizeWords(input), ts=tokenize(normalized), at=0, steps=[];
    function peek(t){return ts[at]&&ts[at].t===t;}
    function take(t){if(!peek(t)) throw Error("Ошибка формулы: ожидался «"+t+"».");return ts[at++];}
    function primary(){
      if(peek("num")) {var tok=ts[at++],v=decimal(tok.v);return {v:v,ast:{op:"rational",value:fmt(v)}};}
      if(peek("(")){take("(");var x=expr();take(")");return x;}
      throw Error("Ожидалось число или открывающая скобка.");
    }
    function unary(){if(peek("+")){take("+");return unary();}if(peek("-")){take("-");var x=unary();return {v:rat(-x.v.n,x.v.d),ast:{op:"neg",arg:x.ast}};}return primaryPower();}
    function primaryPower(){var x=primary();if(peek("^")){take("^");var y=unary();x={v:pow(x.v,y.v),ast:{op:"pow",left:x.ast,right:y.ast}};}return x;}
    function term(){var x=unary();while(peek("*")||peek("/")){var op=ts[at++].t,y=unary();x={v:op==="*"?mul(x.v,y.v):div(x.v,y.v),ast:{op:op==="*"?"mul":"div",left:x.ast,right:y.ast}};}return x;}
    function expr(){var x=term();while(peek("+")||peek("-")){var op=ts[at++].t,y=term();x={v:op==="+"?add(x.v,y.v):sub(x.v,y.v),ast:{op:op==="+"?"add":"sub",left:x.ast,right:y.ast}};}return x;}
    var result=expr();if(at!==ts.length) throw Error("Лишний фрагмент формулы.");
    return {normalized:normalized,ast:result.ast,value:result.v,steps:steps};
  }
  function isMathIntent(q) {
    var s=String(q||"").toLowerCase();
    return /[0-9]/.test(s) && /[+\-*/^()=]/.test(s) ||
      /^(сколько будет|вычисли|посчитай|реши|calculate|compute)\s*/i.test(s) ||
      /(одна треть|одну треть|одна третью|одну третью|одна шестая|одну шестую|одна пятая|одну пятую|одна вторая|одну вторую|половину|one third|one half|one sixth)/i.test(s);
  }
  function solve(q) {
    var p=parse(q), value=fmt(p.value);
    var certificate={protocol:"AKSI-EXACT-RATIONAL/1",input:String(q),normalized:p.normalized,ast:p.ast,result:{numerator:String(p.value.n),denominator:String(p.value.d),canonical:value},claim:"Exact evaluation in the supported rational-arithmetic grammar; not a general theorem proof."};
    return {ok:true,version:VERSION,classification:"COMPUTATIONAL_VERIFICATION",exact:true,value:value,certificate:certificate,
      explanation:"Точный результат: "+value+". Числитель и знаменатель сокращены на НОД."};
  }
  function verify(c) {
    if(!c||c.protocol!=="AKSI-EXACT-RATIONAL/1"||typeof c.input!=="string") return {ok:false,reason:"Некорректный сертификат."};
    try {
      var r=solve(c.input);
      var ok=!!c.result && r.value===c.result.canonical && r.certificate.normalized===c.normalized &&
        JSON.stringify(r.certificate.ast)===JSON.stringify(c.ast) &&
        r.certificate.result.numerator===c.result.numerator && r.certificate.result.denominator===c.result.denominator;
      return {ok:ok,classification:ok?"REPLAY_VERIFIED":"CERTIFICATE_MISMATCH"};
    } catch(e) {return {ok:false,reason:String(e.message||e)};}
  }
  G.AKSI_MATH_INTELLIGENCE={
    version:VERSION,parse:parse,solve:solve,verify:verify,isMathIntent:isMathIntent,
    capabilities:{exactIntegers:true,exactRationals:true,decimalAsRational:true,arithmetic:["+","-","*","/","^","()"],naturalLanguage:["Russian fraction phrases","English fraction phrases"],generalTheoremProving:false,quantumHardware:false}
  };
})(typeof window!=="undefined"?window:globalThis);
