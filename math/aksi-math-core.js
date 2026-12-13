(function (root) {
  "use strict";
  var VERSION = "0.1.1";
  var MAX_SOURCE = 500, MAX_LITERAL_DIGITS = 400, MAX_BITS = 16384, MAX_EXPONENT = 10000n;
  function abs(n) { return n < 0n ? -n : n; }
  function bits(n) { n = abs(n); return n === 0n ? 0 : n.toString(2).length; }
  function guard(n, d) {
    if (bits(n) > MAX_BITS || bits(d) > MAX_BITS) throw new Error("Превышен лимит точной арифметики: максимум 16384 бита на числитель или знаменатель.");
  }
  function gcd(a, b) { a = abs(a); b = abs(b); while (b !== 0n) { var t = a % b; a = b; b = t; } return a; }
  function rational(n, d) {
    if (d === 0n) throw new Error("Деление на ноль.");
    if (d < 0n) { n = -n; d = -d; }
    var g = gcd(n, d); n /= g; d /= g; guard(n, d); return { n: n, d: d };
  }
  function fromDecimal(raw) {
    var digits = raw.replace(".", "");
    if (digits.length > MAX_LITERAL_DIGITS) throw new Error("Максимум 400 цифр в одном числовом литерале.");
    var parts = raw.split("."), whole = parts[0] || "0", fraction = parts[1] || "";
    return rational(BigInt(whole + fraction), 10n ** BigInt(fraction.length));
  }
  function add(a,b){return rational(a.n*b.d+b.n*a.d,a.d*b.d);}
  function sub(a,b){return rational(a.n*b.d-b.n*a.d,a.d*b.d);}
  function mul(a,b){return rational(a.n*b.n,a.d*b.d);}
  function div(a,b){return rational(a.n*b.d,a.d*b.n);}
  function boundedPow(base, exponent) {
    var result = 1n, factor = base, remaining = exponent;
    while (remaining > 0n) {
      if ((remaining & 1n) === 1n) {
        result *= factor;
        if (bits(result) > MAX_BITS) throw new Error("Степень превысит лимит результата в 16384 бита.");
      }
      remaining >>= 1n;
      if (remaining > 0n) {
        factor *= factor;
        if (bits(factor) > MAX_BITS) throw new Error("Степень превысит лимит результата в 16384 бита.");
      }
    }
    return result;
  }
  function pow(a,e) {
    if(e.d!==1n) throw new Error("В версии 0.1 показатель степени должен быть целым числом.");
    var n=e.n;
    if(n>MAX_EXPONENT||n< -MAX_EXPONENT) throw new Error("Предел степени версии 0.1 — ±10000.");
    if(n<0n && a.n===0n) throw new Error("Ноль не может иметь отрицательную степень.");
    var magnitude=n<0n?-n:n;
    if(n<0n)return rational(boundedPow(a.d,magnitude),boundedPow(a.n,magnitude));
    return rational(boundedPow(a.n,magnitude),boundedPow(a.d,magnitude));
  }
  function format(r) {
    var exact=r.d===1n?r.n.toString():r.n.toString()+"/"+r.d.toString();
    var value=Number(r.n)/Number(r.d);
    return {numerator:r.n.toString(),denominator:r.d.toString(),exact:exact,decimal:Number.isFinite(value)?Number(value.toPrecision(15)).toString():null};
  }
  function evaluate(expression) {
    var source=String(expression==null?"":expression).trim();
    if(!source||source.length>MAX_SOURCE)return {ok:false,error:"Введите выражение длиной от 1 до 500 символов.",version:VERSION};
    var i=0;
    function ws(){while(/\s/.test(source[i]||""))i++;}
    function eat(ch){ws();if(source[i]===ch){i++;return true;}return false;}
    function expr(){var v=term();for(;;){if(eat("+"))v=add(v,term());else if(eat("-"))v=sub(v,term());else return v;}}
    function term(){var v=unary();for(;;){if(eat("*"))v=mul(v,unary());else if(eat("/"))v=div(v,unary());else return v;}}
    function unary(){if(eat("+"))return unary();if(eat("-")){var v=unary();return rational(-v.n,v.d);}return power();}
    function power(){var v=primary();if(eat("^"))v=pow(v,unary());return v;}
    function primary(){
      ws();
      if(eat("(")){var v=expr();if(!eat(")"))throw new Error("Не хватает закрывающей скобки.");return v;}
      var m=source.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)/);
      if(!m)throw new Error("Ожидалось число или скобка около позиции "+(i+1)+".");
      i+=m[0].length;return fromDecimal(m[0]);
    }
    try{
      var value=expr();ws();
      if(i!==source.length)throw new Error("Неожиданный символ «"+source[i]+"» около позиции "+(i+1)+".");
      var f=format(value);
      return {ok:true,expression:source,exact:f.exact,numerator:f.numerator,denominator:f.denominator,decimal:f.decimal,version:VERSION};
    }catch(error){return {ok:false,expression:source,error:error.message||"Ошибка вычисления.",version:VERSION};}
  }
  function verify(result){
    if(!result||!result.ok||typeof result.expression!=="string")return false;
    var fresh=evaluate(result.expression);
    return !!(fresh.ok&&fresh.numerator===result.numerator&&fresh.denominator===result.denominator&&fresh.exact===result.exact);
  }
  function integer(v){
    var s=String(v);
    if(!/^-?\d+$/.test(s))throw new Error("Ожидается целое число.");
    if(s.replace("-","").length>MAX_LITERAL_DIGITS)throw new Error("Максимум 400 цифр для целого числа.");
    return BigInt(s);
  }
  function gcdInteger(a,b){return gcd(integer(a),integer(b)).toString();}
  function lcmInteger(a,b){var x=integer(a),y=integer(b);if(x===0n||y===0n)return "0";var result=abs((x/gcd(x,y))*y);if(bits(result)>MAX_BITS)throw new Error("Результат НОК превышает лимит 16384 бита.");return result.toString();}
  root.AKSIMath={version:VERSION,evaluate:evaluate,verify:verify,gcd:gcdInteger,lcm:lcmInteger};
})(typeof globalThis!=="undefined"?globalThis:this);
