(function (root) {
  "use strict";
  var VERSION = "0.1.0";
  function abs(n) { return n < 0n ? -n : n; }
  function gcd(a, b) { a = abs(a); b = abs(b); while (b !== 0n) { var t = a % b; a = b; b = t; } return a; }
  function rational(n, d) {
    if (d === 0n) throw new Error("Деление на ноль.");
    if (d < 0n) { n = -n; d = -d; }
    var g = gcd(n, d); return { n: n / g, d: d / g };
  }
  function fromDecimal(raw) {
    var parts = raw.split("."), whole = parts[0] || "0", fraction = parts[1] || "";
    return rational(BigInt(whole + fraction), 10n ** BigInt(fraction.length));
  }
  function add(a,b){return rational(a.n*b.d+b.n*a.d,a.d*b.d);}
  function sub(a,b){return rational(a.n*b.d-b.n*a.d,a.d*b.d);}
  function mul(a,b){return rational(a.n*b.n,a.d*b.d);}
  function div(a,b){return rational(a.n*b.d,a.d*b.n);}
  function pow(a,e) {
    if(e.d!==1n) throw new Error("В версии 0.1 показатель степени должен быть целым числом.");
    var n=e.n;
    if(n>10000n||n< -10000n) throw new Error("Предел степени версии 0.1 — ±10000.");
    if(n<0n){if(a.n===0n)throw new Error("Ноль не может иметь отрицательную степень.");return rational(a.d**(-n),a.n**(-n));}
    return rational(a.n**n,a.d**n);
  }
  function format(r) {
    var exact=r.d===1n?r.n.toString():r.n.toString()+"/"+r.d.toString();
    var value=Number(r.n)/Number(r.d);
    return {numerator:r.n.toString(),denominator:r.d.toString(),exact:exact,decimal:Number.isFinite(value)?Number(value.toPrecision(15)).toString():null};
  }
  function evaluate(expression) {
    var source=String(expression==null?"":expression).trim();
    if(!source||source.length>500)return {ok:false,error:"Введите выражение длиной от 1 до 500 символов.",version:VERSION};
    var i=0;
    function ws(){while(/\\s/.test(source[i]||""))i++;}
    function eat(ch){ws();if(source[i]===ch){i++;return true;}return false;}
    function expr(){var v=term();for(;;){if(eat("+"))v=add(v,term());else if(eat("-"))v=sub(v,term());else return v;}}
    function term(){var v=unary();for(;;){if(eat("*"))v=mul(v,unary());else if(eat("/"))v=div(v,unary());else return v;}}
    function unary(){if(eat("+"))return unary();if(eat("-")){var v=unary();return rational(-v.n,v.d);}return power();}
    function power(){var v=primary();if(eat("^"))v=pow(v,unary());return v;}
    function primary(){
      ws();
      if(eat("(")){var v=expr();if(!eat(")"))throw new Error("Не хватает закрывающей скобки.");return v;}
      var m=source.slice(i).match(/^(?:\\d+(?:\\.\\d*)?|\\.\\d+)/);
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
  function integer(v){var s=String(v);if(!/^-?\\d+$/.test(s))throw new Error("Ожидается целое число.");return BigInt(s);}
  function gcdInteger(a,b){return gcd(integer(a),integer(b)).toString();}
  function lcmInteger(a,b){var x=integer(a),y=integer(b);if(x===0n||y===0n)return "0";return abs((x/gcd(x,y))*y).toString();}
  root.AKSIMath={version:VERSION,evaluate:evaluate,verify:verify,gcd:gcdInteger,lcm:lcmInteger};
})(typeof globalThis!=="undefined"?globalThis:this);
