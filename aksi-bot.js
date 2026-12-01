/**
 * AKSI Bot v1.5.1 — clear human answers
 * Cortex + Research + Gate + ADIA · aksilove@internet.ru
 */
(function (G) {
  "use strict";
  var VER = "1.6.0-math";
  var seed = [];
  var CORTEX_MIN_SCORE = 0.002;

  var cortexSessionPassword = "";
  try { if (G.sessionStorage) G.sessionStorage.removeItem("aksi_cortex_pw"); } catch (e) {}
  function cortexPw() { return cortexSessionPassword; }
  function setCortexPw(pw) {
    pw = String(pw || "").trim();
    if (pw && pw.length < 12) throw new Error("Пароль Cortex должен содержать не менее 12 символов.");
    cortexSessionPassword = pw;
    if (G.AKSI_CORTEX_KERNEL && G.AKSI_CORTEX_KERNEL.setSessionPassword)
      G.AKSI_CORTEX_KERNEL.setSessionPassword(pw);
    return true;
  }
  function askSecret(label) {
    return new Promise(function (resolve) {
      if (!G.document || !G.document.body) { resolve(null); return; }
      var overlay = G.document.createElement("div");
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.62);display:grid;place-items:center;padding:20px";
      var form = G.document.createElement("form");
      form.style.cssText = "width:min(420px,100%);background:#fff;color:#222;border-radius:16px;padding:20px;box-shadow:0 12px 48px rgba(0,0,0,.28);font:16px system-ui";
      var title = G.document.createElement("p");
      title.textContent = label;
      var input = G.document.createElement("input");
      input.type = "password";
      input.autocomplete = "new-password";
      input.required = true;
      input.style.cssText = "box-sizing:border-box;width:100%;padding:12px;border:1px solid #aaa;border-radius:8px;margin:8px 0 14px";
      var submit = G.document.createElement("button");
      submit.type = "submit";
      submit.textContent = "Продолжить";
      var cancel = G.document.createElement("button");
      cancel.type = "button";
      cancel.textContent = "Отмена";
      cancel.style.cssText = "margin-left:8px";
      function finish(value) {
        input.value = "";
        overlay.remove();
        resolve(value);
      }
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        finish(input.value);
      });
      cancel.addEventListener("click", function () { finish(null); });
      form.appendChild(title);
      form.appendChild(input);
      form.appendChild(submit);
      form.appendChild(cancel);
      overlay.appendChild(form);
      G.document.body.appendChild(overlay);
      input.focus();
    });
  }
  function ensureCortexSession() {
    if (!G.AKSI_CORTEX_KERNEL || !cortexPw()) return null;
    try { G.AKSI_CORTEX_KERNEL.setSessionPassword(cortexPw()); } catch (e) {}
    return G.AKSI_CORTEX_KERNEL;
  }
  function loadSeed() {
    return fetch("/data/self-taught.json?v=" + Date.now())
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && Array.isArray(d.items)) seed = d.items;
        try {
          var local = JSON.parse(localStorage.getItem("aksi_bot_mem_v1") || "[]");
          if (Array.isArray(local))
            for (var i = 0; i < local.length; i++)
              if (local[i] && local[i].text) seed.push({ t: local[i].t, text: local[i].text, source: "local" });
        } catch (e) {}
        return seed.length;
      })
      .catch(function () { return 0; });
  }
  function matchSeed(q) {
    var low = String(q || "").toLowerCase();
    var words = low.split(/\s+/).filter(function (w) {
      return w.length > 2 && !/^(что|как|это|для|или|the|what|who|how|and)$/i.test(w);
    });
    var best = null, bestHit = 0;
    for (var i = seed.length - 1; i >= 0; i--) {
      var t = String(seed[i].text || ""), tl = t.toLowerCase(), hit = 0;
      for (var j = 0; j < words.length; j++) if (tl.indexOf(words[j]) >= 0) hit += (words[j].length >= 5 ? 2 : 1);
      if (low.length > 8 && tl.indexOf(low.slice(0, 32)) >= 0) hit += 2;
      if (hit > bestHit) { bestHit = hit; best = { text: t, source: "self-taught", offline: true, hit: hit }; }
    }
    return best && bestHit >= 1 ? best : null;
  }
  async function cortexHit(q) {
    var cx = ensureCortexSession();
    if (!cx || !cx.resonantQuery || !cx.size) return null;
    try {
      var hit = await cx.resonantQuery(q);
      if (hit && hit.text) {
        var low = String(q || "").toLowerCase();
        var words = low.split(/\s+/).filter(function (w) { return w.length > 3; });
        var lex = 0, tl = String(hit.text).toLowerCase();
        for (var i = 0; i < words.length; i++) if (tl.indexOf(words[i]) >= 0) lex++;
        var score = hit.score || 0;
        if (lex > 0) score += 0.01 * lex;
        if (score >= CORTEX_MIN_SCORE || lex > 0)
          return { text: hit.text, source: "cortex", offline: true, score: score, cortexId: hit.id, lex: lex };
      }
    } catch (e) {}
    return null;
  }
  function applyAdia(out, q) {
    try {
      if (!out || !G.AKSI_ALGORITHM || !G.AKSI_ALGORITHM.evaluate) return out;
      var r = G.AKSI_ALGORITHM.evaluate(q || "", { text: out.text, source: out.source }, { policy: "companion" });
      if (r) {
        out.adia = r;
        out.eqs = r.EQS != null ? r.EQS : (r.metrics && r.metrics.EQS);
        out.aksiScore = r.AKSI != null ? r.AKSI : (r.metrics && r.metrics.AKSI);
        if (r.metrics) out.metrics = r.metrics;
      }
    } catch (e) {}
    return out;
  }
  function applyGate(out, q) {
    out = applyAdia(out, q);
    try {
      if (!G.AKSI_FLY_GATE || !G.AKSI_FLY_GATE.evaluate || !out) return out;
      var conf = 0.55;
      if (out.source === "cortex" || out.source === "self-taught") conf = 0.82;
      if (out.source === "research") conf = 0.75;
      if (out.source === "organism") conf = 0.5;
      if (out.source === "bot-fallback") conf = 0.35;
      if (out.score) conf = Math.min(0.95, 0.5 + Number(out.score) * 10);
      if (out.eqs != null) conf = Math.min(0.95, Math.max(conf, Number(out.eqs) / 100));
      var g = G.AKSI_FLY_GATE.evaluate({
        confidence: conf, eqs: conf, policy: "companion", text: out.text || "",
        lowEvidence: out.source === "bot-fallback", sourceConflict: false
      });
      out.gate = g; out.decision = g.decision;
      if (g.veto && out.source === "bot-fallback")
        out.text = (out.text || "") + "\n\n[Проверка: ответ слабый — " + (g.reason || "ниже порога") + "]";
    } catch (e) {}
    return out;
  }
  function normalizeQuery(q) {
    var s = String(q || "").trim().replace(/^(исследуй|изучи|найди|research|explore)\s+/i, "");
    return s.split(/\s+/).map(function (w) {
      if (w === "ИИ" || w === "ии") return "искусственный интеллект";
      if (w === "AI" || w === "ai") return "artificial intelligence";
      return w;
    }).join(" ").trim() || String(q || "").trim();
  }
  function researchNetworkPolicy() {
    var firewall = G.AKSIPolicyFirewall;
    if (!firewall || typeof firewall.decide !== "function") {
      return { allowed: false, reason: "policy_firewall_unavailable" };
    }
    try {
      var policyName = typeof firewall.getActivePolicy === "function" ? firewall.getActivePolicy() : "sovereign";
      var decision = firewall.decide(policyName, "network", {
        source: "aksi-bot", purpose: "wikipedia-research"
      });
      return decision && decision.allowed === true
        ? decision
        : { allowed: false, reason: decision && decision.reason || "policy_denied" };
    } catch (error) {
      return { allowed: false, reason: "policy_decision_error" };
    }
  }

  async function localResearch(topic) {
    var policy = researchNetworkPolicy();
    if (!policy.allowed) {
      return {
        text: "Сетевое исследование не выполнено: политика sovereign не разрешила доступ к интернету. Причина: " + policy.reason + ".",
        sources: [], provider: "wikipedia", status: "blocked",
        network: false, offline: true, errors: [],
        policy: { capability: "network", allowed: false, reason: policy.reason }
      };
    }
    topic = normalizeQuery(topic);
    var lang = /[а-яё]/i.test(topic) ? "ru" : "en";
    var api = "https://" + lang + ".wikipedia.org/w/api.php?action=opensearch&search=" +
      encodeURIComponent(topic) + "&limit=4&namespace=0&format=json&origin=*";
    var sources = [], errors = [];
    var response;
    try {
      response = await fetch(api, { cache: "no-store" });
      if (!response || !response.ok) throw new Error("Wikipedia search HTTP " + (response ? response.status : "unavailable"));
      var a = await response.json();
      var titles = a[1] || [], urls = a[3] || [];
      for (var i = 0; i < titles.length; i++) {
        try {
          var summaryResponse = await fetch("https://" + lang + ".wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(titles[i]), { cache: "no-store" });
          if (!summaryResponse || !summaryResponse.ok) throw new Error("Summary HTTP " + (summaryResponse ? summaryResponse.status : "unavailable"));
          var p = await summaryResponse.json();
          if (p && (p.extract || p.description))
            sources.push({ title: p.title || titles[i], url: urls[i], text: p.extract || p.description });
        } catch (error) {
          errors.push({ title: titles[i], message: String(error && error.message || error).slice(0, 240) });
        }
      }
    } catch (error) {
      errors.push({ provider: "wikipedia", message: String(error && error.message || error).slice(0, 240) });
    }
    var status = sources.length ? (errors.length ? "partial" : "ok") : (errors.length ? "unavailable" : "no_results");
    var lines = ["Исследование: " + topic, "Источник: Wikipedia (" + lang + ")", "Статус: " + status, "Источников: " + sources.length, ""];
    if (!sources.length) lines.push(status === "no_results" ? "По запросу не найдено подходящих страниц." : "Не удалось получить данные из сети. Проверьте подключение и повторите попытку.");
    else sources.forEach(function (s, i) {
      lines.push((i + 1) + ". " + s.title + " — " + (s.text || "").slice(0, 220));
      if (s.url) lines.push("   " + s.url);
    });
    if (errors.length) lines.push("", "Ошибок получения данных: " + errors.length);
    lines.push("", "Запрос выполнялся через сеть; выдержки из источников не являются независимой проверкой истинности.");
    return { text: lines.join("\n"), sources: sources, provider: "wikipedia", status: status, network: true, offline: false, errors: errors };
  }

  async function status() {
    var n = await loadSeed();
    var cx = G.AKSI_CORTEX_KERNEL;
    return {
      version: VER, seed: n,
      organism: !!(G.AKSI_ORGANISM && G.AKSI_ORGANISM.decide),
      agent: !!(G.AKSIAgent && G.AKSIAgent.ask),
      flyGate: !!G.AKSI_FLY_GATE, flyBrain: !!G.AKSI_FLY_BRAIN, receipt: !!G.AKSI_RECEIPT,
      cortex: !!(cx && cx.resonantQuery), cortexDocs: cx ? cx.size : 0,
      mathIntelligence: !!(G.AKSI_MATH_INTELLIGENCE && G.AKSI_MATH_INTELLIGENCE.solve),
      polynomialProof: !!(G.AKSI_POLYNOMIAL_PROOF && G.AKSI_POLYNOMIAL_PROOF.prove),
      adia: !!(G.AKSI_ALGORITHM && G.AKSI_ALGORITHM.evaluate),
      selfGithub: !!(G.AKSI_SELF_GITHUB && G.AKSI_SELF_GITHUB.token && G.AKSI_SELF_GITHUB.token()),
      product: "AKSI"
    };
  }

  async function think(q, opts) {
    opts = opts || {};
    q = String(q || "").trim();
    if (!q) return { text: "Пустой запрос", source: "empty", offline: true };

    /* Exact symbolic polynomial identity checking precedes numeric evaluation. */
    if (G.AKSI_POLYNOMIAL_PROOF && G.AKSI_POLYNOMIAL_PROOF.isIdentityIntent(q)) {
      try {
        var polynomialResult = G.AKSI_POLYNOMIAL_PROOF.prove(q);
        return {
          text: polynomialResult.explanation + "\n\nСтатус: " + polynomialResult.status + "\nСертификат: " + polynomialResult.certificate.protocol + "\nПовторная проверка: AKSI_POLYNOMIAL_PROOF.verify(certificate).",
          source: "polynomial-proof", offline: true,
          identity: polynomialResult.identity, classification: polynomialResult.status,
          certificate: polynomialResult.certificate
        };
      } catch (polynomialError) {
        return { text: "Символьное доказательство остановлено: " + String(polynomialError.message || polynomialError), source: "polynomial-proof", offline: true, identity: false, classification: "UNVERIFIED" };
      }
    }

    /* Deterministic exact-math path runs before memory/model generation. */
    if (G.AKSI_MATH_INTELLIGENCE && G.AKSI_MATH_INTELLIGENCE.isMathIntent(q)) {
      try {
        var mathResult = G.AKSI_MATH_INTELLIGENCE.solve(q);
        return {
          text: mathResult.explanation + "\n\nКласс результата: точное вычисление рационального выражения.\nСертификат: " + mathResult.certificate.protocol + "\nПроверить повторно: AKSI_MATH_INTELLIGENCE.verify(certificate).",
          source: "math-core", offline: true, exact: true,
          classification: mathResult.classification, certificate: mathResult.certificate
        };
      } catch (mathError) {
        return { text: "Математический разбор остановлен: " + String(mathError.message || mathError), source: "math-core", offline: true, exact: false, classification: "UNVERIFIED" };
      }
    }

    if (/^(статус|status)$/i.test(q) || /^покажи\s+статус/i.test(q)) {
      var st = await status();
      return {
        text: [
          "Статус АКСИ (в этом браузере):",
          "· Версия: v" + st.version,
          "· Память Cortex: " + (st.cortex ? "включена, документов " + (st.cortexDocs || 0) : "выключена"),
          "· Проверка ответов (Gate): " + (st.flyGate ? "включена" : "выключена"),
          "· Сохранённых фактов: " + (st.seed || 0),
          "",
          "Команды: запомни: факт · исследуй: тема · обычный вопрос"
        ].join("\n"),
        source: "status", offline: true
      };
    }
    if (/^(кто\s*ты\??|who\s*are\s*you\??|что\s+ты\s+такое\??)$/i.test(q)) {
      return {
        text: [
          "Я АКСИ — локальный помощник в браузере.",
          "Могу искать с источниками («исследуй:»), запоминать у вас на устройстве («запомни:»), отвечать из памяти.",
          "Без обязательных ключей к облачным API. Это ваш offline-first контур, не «магия из чужого облака»."
        ].join("\n"),
        source: "identity", offline: true
      };
    }

    if (/^(кортекс\s+пароль|cortex\s+password)$/i.test(q)) {
      var pw = await askSecret("Новый пароль Cortex (не менее 12 символов). Он останется только в памяти этой вкладки.");
      if (!pw) return { text: "Установка пароля отменена.", source: "cortex", offline: true };
      if (pw.length < 12) return { text: "Пароль слишком короткий: нужно не менее 12 символов.", source: "cortex", offline: true };
      setCortexPw(pw);
      return { text: "Пароль Cortex установлен в памяти вкладки. Он не записан в историю чата или хранилище браузера.", source: "cortex", offline: true };
    }
    if (/^кортекс\s+пароль\s*[:：]/i.test(q) || /^cortex\s+pass(word)?\s*[:：]/i.test(q)) {
      return { text: "Не вводите пароль в текст чата. Напишите «кортекс пароль» без двоеточия — откроется защищённое поле ввода.", source: "cortex", offline: true };
    }
    if (/^кортекс\s+миграция$/i.test(q)) {
      var kernel = G.AKSI_CORTEX_KERNEL;
      if (!kernel || !kernel.migrateLegacyVault) return { text: "Миграция Cortex недоступна в этой версии.", source: "cortex", offline: true };
      if (!G.confirm || !G.confirm("Перешифровать все старые записи Cortex новым паролем? Старые записи будут заменены только после успешной миграции всех фрагментов.")) {
        return { text: "Миграция отменена; данные не изменены.", source: "cortex", offline: true };
      }
      var oldPw = await askSecret("Старый пароль, которым зашифрованы существующие записи Cortex.");
      if (!oldPw) return { text: "Миграция отменена; данные не изменены.", source: "cortex", offline: true };
      var newPw = await askSecret("Новый пароль Cortex (не менее 12 символов).");
      if (!newPw || newPw.length < 12) return { text: "Новый пароль не принят; данные не изменены.", source: "cortex", offline: true };
      try {
        var migrated = await kernel.migrateLegacyVault(oldPw, newPw, true);
        setCortexPw(newPw);
        oldPw = ""; newPw = "";
        return { text: "Миграция завершена. Перешифровано записей: " + migrated.migrated + ". Старые ключевые параметры заменены новыми.", source: "cortex", offline: true };
      } catch (e) {
        oldPw = ""; newPw = "";
        return { text: "Миграция не завершена; старые данные сохранены. Проверьте старый пароль. " + String(e.message || e).slice(0, 100), source: "cortex", offline: true };
      }
    }

    if (/^запомни\s*[:：]/i.test(q) || /^remember\s*[:：]/i.test(q)) {
      var fact = q.replace(/^запомни\s*[:：]\s*/i, "").replace(/^remember\s*[:：]\s*/i, "").trim();
      var out = { text: "Сохранено у вас на устройстве:\n«" + fact.slice(0, 300) + "»", source: "teach", offline: true, taught: fact };
      try {
        var arr = JSON.parse(localStorage.getItem("aksi_bot_mem_v1") || "[]");
        arr.push({ t: Date.now(), text: fact });
        localStorage.setItem("aksi_bot_mem_v1", JSON.stringify(arr.slice(-200)));
      } catch (e) {}
      seed.push({ t: Date.now(), text: fact, source: "local" });
      var cx = ensureCortexSession();
      if (cx && cx.ingestDocument) {
        try {
          var ing = await cx.ingestDocument(fact, cortexPw());
          out.text += "\nЗапись в защищённой памяти: да.";
          out.cortex = ing;
        } catch (e) {
          out.text += "\nCortex: " + String(e.message || e).slice(0, 80);
        }
      }
      if (G.AKSI_ORGANISM && G.AKSI_ORGANISM.remember) {
        try { await G.AKSI_ORGANISM.remember(fact); } catch (e) {}
      }
      return out;
    }

    if (/^(исследуй|изучи|research)\s*[:：]?\s+/i.test(q) || /^исследуй\s+/i.test(q)) {
      var researchPolicy = researchNetworkPolicy();
      if (!researchPolicy.allowed) {
        return {
          text: "Сетевое исследование не выполнено: политика sovereign не разрешила доступ к интернету. Причина: " + researchPolicy.reason + ".",
          source: "research", offline: true, network: false, sources: [],
          policy: { capability: "network", allowed: false, reason: researchPolicy.reason }
        };
      }
      var topic = q.replace(/^(исследуй|изучи|research)\s*[:：]?\s*/i, "").trim() || q;
      if (G.AKSI_AGENT_RUNTIME && G.AKSI_AGENT_RUNTIME.run) {
        try {
          var live = await G.AKSI_AGENT_RUNTIME.run(topic, { max_sources: 10, timeout_ms: 120000 });
          var body = live.report && live.report.analysis ? live.report.analysis : (live.report && live.report.summary) || "";
          var head = "AKSI Infinity · " + live.status + "\nЗадача: " + live.id + "\n\n";
          var ev = live.verification ? "\n\nПроверка: источников " + live.verification.sources_count + ", независимых доменов " + live.verification.independent_source_count + "." : "";
          var rc = live.receipt ? "\nReceipt: " + live.receipt.protocol + " · " + live.receipt.result_hash : "";
          return applyGate({ text: head + body + ev + rc, source: "infinity-agent", offline: false, sources: live.sources, receipt: live.receipt, verification: live.verification, score: live.sources.length ? 0.08 : 0.001 }, q);
        } catch (e) {
          /* fall through to the historic local research path */
        }
      }
      try {
        var report = await localResearch(topic);
        return applyGate({ text: report.text, source: "research", offline: true, sources: report.sources, score: report.sources.length ? 0.05 : 0.001 }, q);
      } catch (e) {
        return applyGate({ text: "Ошибка поиска: " + (e.message || e), source: "research", offline: true }, q);
      }
    }

    var s = matchSeed(q);
    var c = await cortexHit(q);
    if (c && s) return applyGate((c.score || 0) >= (s.hit || 0) * 0.001 ? c : s, q);
    if (c) return applyGate(c, q);
    if (s) return applyGate(s, q);

    if (G.AKSI_ORGANISM && G.AKSI_ORGANISM.decide) {
      try {
        var d = await G.AKSI_ORGANISM.decide(q, opts);
        if (d && (d.answer || d.text))
          return applyGate({ text: d.answer || d.text, source: d.source || "organism", offline: true, receipt: d.receipt, gate: d.gate }, q);
      } catch (e) {}
    }
    if (G.AKSIAgent && G.AKSIAgent.ask) {
      try {
        var a = await G.AKSIAgent.ask(q, opts);
        if (a && a.text) return applyGate(a, q);
      } catch (e) {}
    }
    return applyGate({
      text: "Пока нет ответа в памяти.\nНапишите «запомни: …» или «исследуй: …» или «статус».",
      source: "bot-fallback", offline: true
    }, q);
  }

  try { ensureCortexSession(); } catch (e) {}
  try { loadSeed(); } catch (e) {}

  G.AKSI_BOT = {
    version: VER, think: think, ask: think, status: status,
    loadSeed: loadSeed, matchSeed: matchSeed, setCortexPassword: setCortexPw, research: localResearch
  };
})(typeof window !== "undefined" ? window : globalThis);
