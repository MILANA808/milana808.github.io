/* AKSI Bot Unified Diagnostics v1.0
 * Browser-side end-to-end checks for the currently loaded public bot stack.
 * Reports only checks actually executed; never claims general correctness.
 */
(function (G) {
  "use strict";
  async function run() {
    var checks = [];
    function record(name, ok, detail) {
      checks.push({name:name, ok:!!ok, detail:detail || (ok ? "OK" : "failed")});
    }
    function assert(name, condition, detail) {
      record(name, condition, detail);
      if (!condition) throw Error(name + ": " + (detail || "check failed"));
    }
    try {
      assert("Bot API loaded", !!(G.AKSI_BOT && G.AKSI_BOT.think), "AKSI_BOT.think доступен");
      assert("Exact rational engine loaded", !!(G.AKSI_MATH_INTELLIGENCE && G.AKSI_MATH_INTELLIGENCE.solve && G.AKSI_MATH_INTELLIGENCE.verify), "AKSI_MATH_INTELLIGENCE доступен");
      assert("Polynomial checker loaded", !!(G.AKSI_POLYNOMIAL_PROOF && G.AKSI_POLYNOMIAL_PROOF.prove && G.AKSI_POLYNOMIAL_PROOF.verify), "AKSI_POLYNOMIAL_PROOF доступен");

      var rational = G.AKSI_MATH_INTELLIGENCE.solve("одна треть плюс одна шестая");
      assert("Exact rational calculation", rational.value === "1/2", "1/3 + 1/6 = " + rational.value);
      assert("Rational certificate replay", G.AKSI_MATH_INTELLIGENCE.verify(rational.certificate).ok === true, "сертификат вычисления повторно проверен");

      var identity = G.AKSI_POLYNOMIAL_PROOF.prove("(x+y)^2 = x^2 + 2*x*y + y^2");
      assert("Polynomial identity proof", identity.status === "ALGEBRAIC_IDENTITY_PROVED", "статус " + identity.status);
      assert("Polynomial certificate replay", G.AKSI_POLYNOMIAL_PROOF.verify(identity.certificate).ok === true, "сертификат тождества повторно проверен");

      var routedMath = await G.AKSI_BOT.think("Сколько будет одна треть плюс одна шестая?");
      assert("Bot → exact math routing", routedMath.source === "math-core" && routedMath.exact === true && /1\/2/.test(routedMath.text || ""), "источник " + routedMath.source + "; результат " + (routedMath.text || "").slice(0,100));

      var routedProof = await G.AKSI_BOT.think("Докажи, что (x+y)^2 равно x^2 + 2*x*y + y^2");
      assert("Bot → proof routing", routedProof.source === "polynomial-proof" && routedProof.classification === "ALGEBRAIC_IDENTITY_PROVED", "источник " + routedProof.source + "; статус " + routedProof.classification);

      var falseIdentity = await G.AKSI_BOT.think("Докажи, что x^2 равно x^3");
      assert("False identity is not proved", falseIdentity.classification === "NOT_IDENTICAL" && falseIdentity.identity === false, "статус " + falseIdentity.classification);

      var divisionByZero = await G.AKSI_BOT.think("1 / 0");
      assert("Division by zero is rejected", divisionByZero.classification === "UNVERIFIED" && /ноль/i.test(divisionByZero.text || ""), "деление на ноль не выдано за результат");

      var failed = checks.filter(function (x) { return !x.ok; });
      var lines = [
        failed.length ? "Самопроверка АКСИ: ЕСТЬ ОШИБКИ" : "Самопроверка АКСИ: ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ",
        "Проверено: " + checks.length + "; успешно: " + (checks.length - failed.length) + "; ошибок: " + failed.length,
        ""
      ];
      checks.forEach(function (x, i) {
        lines.push((x.ok ? "✓ " : "✗ ") + (i + 1) + ". " + x.name + " — " + x.detail);
      });
      return {ok:failed.length === 0, passed:checks.length-failed.length, total:checks.length, checks:checks, text:lines.join("\n")};
    } catch (e) {
      var failedCheck = checks.length ? checks[checks.length-1] : null;
      if (failedCheck && failedCheck.ok) record("Unexpected diagnostic error", false, String(e && e.message || e));
      var failed = checks.filter(function (x) { return !x.ok; });
      return {
        ok:false, passed:checks.filter(function(x){return x.ok;}).length,
        total:checks.length, checks:checks,
        text:"Самопроверка АКСИ: ОШИБКА\n" + String(e && e.message || e) + "\n\n" +
          checks.map(function(x,i){return (x.ok ? "✓ " : "✗ ") + (i+1) + ". " + x.name + " — " + x.detail;}).join("\n")
      };
    }
  }
  G.AKSI_BOT_DIAGNOSTICS = {version:"1.0.0", run:run};
})(typeof window !== "undefined" ? window : globalThis);
