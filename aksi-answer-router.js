/* AKSI Answer Router v2: explicit intents, evidence-aware generation, honest abstention. */
(function (root) {
  "use strict";
  const VERSION = "2.0.0";
  const clean = value => String(value == null ? "" : value)
    .replace(/^\s*(?:(?:команда)\s*[-—:]\s*|(?:акси)\s*[,!:]?\s*|(?:пожалуйста)\s*[,!:]?\s*)/i, "")
    .trim();
  const norm = value => clean(value).toLocaleLowerCase("ru").replace(/[ё]/g, "е").replace(/[—–]/g, "-").replace(/[?!.,:;«»"'()]/g, " ").replace(/\s+/g, " ").trim();
  function mathExpression(query) {
    const q = clean(query).replace(/[?=]+\s*$/, "").trim();
    const match = q.match(/^(?:(?:сколько\s+(?:будет|получится)|посчитай|вычисли|реши|calculate)\s*[:：]?\s*)?([a-zA-Z\d\s().,+\-*/^]+)$/i);
    if (!match) return null;
    const expression = (match[1] || match[0]).trim().replace(/,/g, ".");
    return /\d/.test(expression) && /[+*/^()-]/.test(expression) ? expression : null;
  }
  function isExplicitSearch(query) {
    return /^(?:найди|поищи|поиск|узнай|проверь в интернете|найди в интернете|последние новости|актуальные новости)(?=\s|$)/i.test(clean(query));
  }
  function isMemoryRecallIntent(query) {
    return /(?:что\s+ты\s+помнишь|напомни|вспомни|что\s+я\s+(?:говорил[а]?|писал[а]?|просил[а]?|решил[а]?|выбрал[а]?|сохранил[а]?|упоминал[а]?)|что\s+мы\s+обсуждали|какие\s+у\s+нас\s+были\s+(?:решения|договоренности))/i.test(clean(query));
  }
  function sourcesText(evidence, query) {
    if (!evidence.length) return "Я не нашла доступных источников по запросу «" + query + "». Попробуй переформулировать запрос или проверь подключение к интернету. Я не буду придумывать результат поиска.";
    return "Нашла материалы по запросу «" + query + "». Это выдержки из источников, а не автоматически проверенный вывод:\n\n" +
      evidence.slice(0, 5).map((item, i) => {
        const title = String(item.title || "Источник " + (i + 1));
        const text = String(item.text || item.snippet || "").replace(/\s+/g, " ").trim().slice(0, 650);
        return (i + 1) + ". " + title + (text ? "\n" + text : "") + (item.url ? "\nИсточник: " + item.url : "");
      }).join("\n\n");
  }
  function evidenceCandidates(query, evidence) {
    const checker = root.AKSIClaimEvidence;
    if (!checker || typeof checker.prepareCandidates !== "function") return null;
    try {
      return checker.prepareCandidates(
        { id: "query-" + Date.now().toString(36), text: String(query || "").slice(0, 4000) },
        (evidence || []).map(item => ({
          title: item.title,
          url: item.url,
          provider: item.provider,
          text: item.text || item.snippet || item.summary
        }))
      );
    } catch (error) {
      return { status: "insufficient", reason: "Не удалось подготовить карточки источников.", candidates: [] };
    }
  }
  async function answer(query, options) {
    options = options || {};
    const raw = String(query == null ? "" : query).trim();
    const q = clean(raw);
    if (!q) return { handled: false, version: VERSION };
    const weather = root.AKSIWeather;
    if (weather && typeof weather.detect === "function" && weather.detect(raw)) {
      try {
        const result = await weather.answer(raw);
        return Object.assign({ version: VERSION, route: "weather", handled: true }, result, {
          statusText: result && result.error
            ? "Не удалось получить актуальную погоду из онлайн-источника."
            : result && result.data
              ? "Погодные данные получены онлайн из Open-Meteo."
              : "Команда погоды распознана; нужны уточнения."
        });
      } catch (error) {
        return {
          handled: true, version: VERSION, route: "weather-error",
          statusText: "Погодный сервис не ответил.",
          text: "Не удалось получить актуальную погоду: онлайн-сервис или сетевое соединение недоступны. Я не буду подставлять выдуманные данные."
        };
      }
    }
    if (/^(?:логика|выведи)\s*[:：]/i.test(q)) {
      const symbolic = root.AKSISymbolicInference;
      if (symbolic && typeof symbolic.infer === "function") {
        const result = symbolic.infer(q);
        return { handled: true, version: VERSION, route: "symbolic-inference", statusText: "Символический вывод по явно заданным фактам и правилам.", text: result.text, proof: result.proof || [], inference: result };
      }
    }
    // Use the existing exact polynomial engine for bounded identity proofs.
    // A non-identity is reported as an analysis result, never as a proof or counterexample.
    const polynomial = root.AKSI_POLYNOMIAL_PROOF;
    if (polynomial && typeof polynomial.isIdentityIntent === "function" &&
        typeof polynomial.prove === "function" && polynomial.isIdentityIntent(q)) {
      try {
        const analysis = polynomial.prove(q);
        if (analysis.identity) {
          const verification = typeof polynomial.verify === "function"
            ? polynomial.verify(analysis.certificate)
            : { ok: false, status: "VERIFIER_UNAVAILABLE" };
          if (verification.ok) return {
            handled: true, version: VERSION, route: "polynomial-proof",
            statusText: "Алгебраическое тождество доказано точной нормализацией многочленов и сертификат повторно проверен.",
            text: analysis.explanation + "\n\nСертификат доказательства проверен повторным вычислением AKSI Polynomial Proof.",
            identity: true, polynomial: analysis,
            certificate: analysis.certificate, verification,
            proof: [{
              type: "polynomial_identity",
              protocol: analysis.certificate.protocol,
              verifier: "AKSI_POLYNOMIAL_PROOF.verify",
              verified: true
            }]
          };
          return {
            handled: true, version: VERSION, route: "polynomial-verification-error",
            statusText: "Сертификат тождества не прошёл повторную проверку.",
            text: "Я получила кандидат на тождество, но не могу подтвердить его сертификат. Доказательство не засчитывается.",
            identity: false, polynomial: analysis, proof: []
          };
        }
        const difference = JSON.stringify(analysis.certificate.difference);
        return {
          handled: true, version: VERSION, route: "polynomial-analysis",
          statusText: "Левая и правая части не являются одним и тем же многочленом.",
          text: analysis.explanation + "\n\nНенулевая каноническая разность: " + difference + "\nЭто не автоматически найденный числовой контрпример.",
          identity: false, polynomial: analysis, proof: []
        };
      } catch (error) {
        return {
          handled: true, version: VERSION, route: "polynomial-unsupported",
          statusText: "Формула находится вне поддерживаемой грамматики доказателя.",
          text: "Я не смогла проверить это равенство: " + String(error && error.message || error) + ". Результат не считается доказанным.",
          identity: null, proof: []
        };
      }
    }
    // Prefer exact rational arithmetic when the bounded parser can verify a certificate.
    // Unsupported functions fall through to the existing general calculator below.
    const exactMath = root.AKSI_MATH_INTELLIGENCE;
    if (exactMath && typeof exactMath.isMathIntent === "function" &&
        typeof exactMath.solve === "function" && exactMath.isMathIntent(q)) {
      try {
        const calculation = exactMath.solve(q);
        const verification = typeof exactMath.verify === "function"
          ? exactMath.verify(calculation.certificate)
          : { ok: false, classification: "VERIFIER_UNAVAILABLE" };
        if (calculation.ok && verification.ok) return {
          handled: true, version: VERSION, route: "exact-rational-math",
          statusText: "Точное рациональное вычисление выполнено и сертификат повторно проверен.",
          text: calculation.explanation + "\n\nСертификат вычисления проверен повторным запуском независимого пути проверки AKSI Math Intelligence.",
          calculation, certificate: calculation.certificate, verification,
          proof: [{
            type: "exact_rational_calculation",
            protocol: calculation.certificate.protocol,
            result: calculation.value,
            verifier: "AKSI_MATH_INTELLIGENCE.verify",
            verified: true
          }]
        };
      } catch (_) {
        // The expression may use a function outside the exact-rational grammar.
        // Preserve the established calculator route instead of guessing.
      }
    }
    // Explicit recall requests take precedence over generic semantic and knowledge routes.
    // The core returns only matching stored records with provenance and trust labels.
    if (isMemoryRecallIntent(q) && root.AKSI_UNIFIED_CORE && typeof root.AKSI_UNIFIED_CORE.answer === "function") {
      try {
        const memoryResult = await root.AKSI_UNIFIED_CORE.answer(q, {
          system: String(options.system || ""),
          history: Array.isArray(options.history) ? options.history : [],
          evidence: [],
          useWeb: false,
          memoryItems: Array.isArray(options.memoryItems) ? options.memoryItems : []
        });
        if (memoryResult && typeof memoryResult.text === "string" && memoryResult.text.trim()) {
          return {
            handled: true, version: VERSION,
            route: memoryResult.route || "memory-recall",
            statusText: memoryResult.mode === "transparent_abstention"
              ? "Честное воздержание: совпадающих записей в доступной памяти не найдено."
              : "Найдены сохранённые записи; их происхождение и статус доверия указаны. Истинность отдельно не подтверждена.",
            text: memoryResult.text,
            coreResult: memoryResult,
            memory: Array.isArray(memoryResult.memory) ? memoryResult.memory : [],
            reasoning: Array.isArray(memoryResult.reasoning) ? memoryResult.reasoning : [],
            proof: []
          };
        }
      } catch (_) {
        return {
          handled: true, version: VERSION, route: "memory-recall-error",
          statusText: "Не удалось безопасно прочитать локальную память.",
          text: "Запрос распознан как просьба вспомнить контекст, но память завершилась с ошибкой. Я не буду подменять её догадкой.",
          proof: []
        };
      }
    }
    const semantic = root.AKSISemanticReasoning;
    if (semantic && typeof semantic.answer === "function") {
      const result = semantic.answer(q);
      if (result && result.handled && !["unknown_concept", "unknown_relation"].includes(result.status)) return {
        handled: true, version: VERSION, route: "semantic-reasoning",
        statusText: "Ответ по локальному графу понятий; основания указаны в тексте.",
        text: result.text, proof: result.proof || [], semantic: result
      };
    }
    const knowledge = root.AKSIKnowledgeBase;
    if (knowledge && typeof knowledge.answer === "function") {
      const knowledgeResult = knowledge.answer(q);
      if (knowledgeResult && knowledgeResult.handled) return {
        handled: true, version: VERSION, route: "local-knowledge-base",
        statusText: "Локальная база знаний · выводы основаны на пользовательских записях, а не на независимой проверке.",
        text: knowledgeResult.text, proof: knowledgeResult.proof || [], knowledge: knowledgeResult
      };
    }
    const nativeLanguage = root.AKSINativeLanguageCore;
    if (nativeLanguage && typeof nativeLanguage.answer === "function") {
      const nativeResult = nativeLanguage.answer(q);
      if (nativeResult && nativeResult.handled) return {
        handled: true, version: VERSION, route: "native-language-core",
        statusText: nativeResult.status === "grounded_composition"
          ? "Собственное языковое ядро AKSI · ответ собран из локального графа понятий; основания доступны."
          : "Собственное языковое ядро распознало вопрос, но не нашло достаточного понятия для ответа.",
        text: nativeResult.text, proof: nativeResult.proof || [], native: nativeResult
      };
    }
    const expression = mathExpression(q);
    if (expression && root.AKSICalculator && typeof root.AKSICalculator.evaluate === "function") {
      const result = root.AKSICalculator.evaluate(expression);
      if (result.ok || /^(?:посчитай|вычисли|реши|сколько\s+(?:будет|получится))/i.test(q)) {
        return {
          handled: true, version: VERSION, route: "calculator",
          statusText: result.ok ? "Вычисление выполнено детерминированным парсером." : "Выражение не удалось вычислить.",
          text: result.ok ? expression + " = " + result.formatted : "Не удалось вычислить выражение: " + result.error,
          calculation: result, proof: result.ok ? [{ type: "calculation", expression, value: result.value, method: "AKSICalculator" }] : []
        };
      }
    }
    if (/^(?:помощь|команды|что ты умеешь|как пользоваться|help)$/i.test(norm(q))) {
      return {
        handled: true, version: VERSION, route: "help",
        statusText: "Справка по реально доступным функциям AKSI.",
        text: "Что можно проверить в AKSI сейчас:\n\n" +
          "1. Понятия: «Что такое математика?», «Чем отличается математика и логика?». Это небольшой встроенный граф понятий, не универсальная энциклопедия.\n" +
          "2. Вычисления: «сколько будет 2+2?» или «sqrt(81)». Результат вычисляет детерминированный калькулятор.\n" +
          "3. Погода: «Команда — узнай погоду в Анапе». Требуется доступ к Open-Meteo; при сбое я сообщу об ошибке.\n" +
          "4. Веб-поиск: «Команда — найди в интернете причины приливов». Это явная команда на сетевой запрос. Можно также включить флажок веб-поиска.\n" +
          "5. Локальная база знаний: «запомни факт: кошка — это животное», затем «запомни факт: животное --is-a--> живое существо», затем «является ли кошка живым существом?». Связи сохраняются в браузере и считаются пользовательскими утверждениями, а не проверенными фактами.\n" +
          "6. Запросы по сохранённым связям: «что у кошки есть?», «из чего состоит кошка?», «что связано с животным?», «что вызывает X?». Ответы показывают только записи локальной базы.\n" +
          "7. Просмотр записей: «что ты знаешь о кошке?».\n\n" +
          "Для свободных вопросов нужна работающая языковая модель или разрешённый веб-поиск. Если ни одного источника ответа нет, AKSI честно сообщает об ограничении вместо выдуманного ответа."
      };
    }
    if (/^(?:кто ты|представься|что такое aksi|что такое акси)$/i.test(norm(q))) {
      return {
        handled: true, version: VERSION, route: "identity",
        statusText: "Информация о текущей реализации AKSI.",
        text: "Я АКСИ — браузерный прототип проекта AKSI MATRIX. Сейчас у меня есть локальная память, детерминированный калькулятор, небольшой граф понятий, проверяемый символический вывод, погодный обработчик и возможность использовать языковую модель, если она загружена и поддерживается устройством. Без загруженной модели я не являюсь универсальным интеллектом и не должна изображать его."
      };
    }
    const webApi = root.AKSI_INTERNET;
    const explicitSearch = isExplicitSearch(q);
    const useWeb = options.useWeb === true || explicitSearch;
    let evidence = [];
    let searchError = null;
    if (useWeb) {
      if (!webApi || typeof webApi.gather !== "function") {
        searchError = "Модуль веб-поиска не загружен.";
      } else {
        try {
          const searchQuery = explicitSearch ? q.replace(/^(?:проверь в интернете|найди в интернете|поищи в интернете|последние новости|актуальные новости|найди|поищи|поиск|узнай)\s*/i, "") : q;
          const pack = await webApi.gather(searchQuery, { mode: explicitSearch ? "full" : "lite" });
          evidence = Array.isArray(pack && pack.evidence) ? pack.evidence.slice(0, 6) : [];
          if (pack && Array.isArray(pack.errors) && pack.errors.length && !evidence.length) searchError = pack.errors.join("; ");
        } catch (error) {
          searchError = String(error && error.message || error);
        }
      }
    }
    const llm = root.AKSI_WEBLLM;
    let modelFailure = null;
    if (llm && typeof llm.ready === "function" && llm.ready() && typeof llm.complete === "function") {
      const evidenceContext = evidence.length
        ? "\n\nМатериалы найденных источников. Используй их осторожно, не считай каждую фразу доказанным фактом; при утверждениях укажи номера источников:\n" +
          evidence.map((x, i) => "[" + (i + 1) + "] " + String(x.title || "Источник") + "\n" + String(x.text || x.snippet || "").slice(0, 900) + "\nURL: " + String(x.url || "")).join("\n\n")
        : "";
      const system = [
        "Ты — АКСИ, русскоязычный помощник. Отвечай прямо на вопрос, а не описывай внутренние алгоритмы.",
        "Не выдумывай факты, ссылки, цитаты или выполненные действия. Отделяй сведения источников от собственных выводов. Если контекста недостаточно, скажи, что именно неизвестно.",
        "Не выводи диагностические поля, отпечатки, топологические признаки или внутренние квитанции в обычный ответ.",
        String(options.system || ""),
        evidenceContext
      ].filter(Boolean).join("\n\n");
      let modelResult = null;
      try {
        modelResult = await llm.complete(q, {
          system,
          history: Array.isArray(options.history) ? options.history : [],
          max_tokens: options.max_tokens || 700,
          temperature: 0.35
        });
      } catch (error) {
        modelFailure = String(error && error.message || error).slice(0, 160);
      }
      if (modelResult && typeof modelResult.text === "string" && modelResult.text.trim()) {
        const citations = evidence.length ? "\n\nИсточники для проверки:\n" + evidence.slice(0, 5).map((x, i) => "[" + (i + 1) + "] " + String(x.title || "Источник") + (x.url ? " — " + x.url : "")).join("\n") : "";
        return {
          handled: true, version: VERSION, route: useWeb ? "webllm+evidence" : "webllm",
          statusText: "Локальная языковая модель: " + (modelResult.model || "модель браузера") + (evidence.length ? " · источников: " + evidence.length : " · без веб-источников") + ". Факты не прошли независимую проверку.",
          text: modelResult.text.trim() + citations, evidence, model: modelResult.model || null,
          evidenceReview: evidenceCandidates(q, evidence),
          proof: [{ type: "generation", model: modelResult.model || "browser-local", evidenceCount: evidence.length, independentlyVerified: false }]
        };
      }
      if (!evidence.length && !useWeb) {
        return {
          handled: true, version: VERSION, route: modelFailure ? "model-error" : "model-unavailable",
          statusText: modelFailure ? "Локальная модель временно недоступна." : "Локальная языковая модель не вернула ответ.",
          text: modelFailure
            ? "Локальная модель завершилась с ошибкой и не сформировала ответ. Попробуй повторить запрос или перезапустить модель. Внутренняя ошибка зарегистрирована без вывода технической трассировки в чат."
            : "Модель не смогла сформировать ответ. Проверь её состояние или повтори запрос."
        };
      }
    }
    if (useWeb) {
      return {
        handled: true, version: VERSION, route: "web-evidence",
        statusText: evidence.length ? "Поиск завершён · найденные материалы не являются автоматически проверенным ответом." : "Поиск не дал источников.",
        text: searchError && !evidence.length ? "Не удалось выполнить веб-поиск: " + searchError + "\nПроверь соединение или повтори запрос. Я не буду выдумывать результат." : sourcesText(evidence, q),
        evidence, searchError,
        evidenceReview: evidenceCandidates(q, evidence),
        proof: evidence.map((x, i) => ({ type: "retrieved_source", index: i + 1, url: x.url || null, title: x.title || null }))
      };
    }
    // The canonical router must hand general-language requests to the shared
    // browser-local cognitive core. Otherwise its explicit abstention below
    // prevents the already-loaded native generator and core from ever running.
    const unifiedCore = root.AKSI_UNIFIED_CORE;
    if (unifiedCore && typeof unifiedCore.answer === "function") {
      let coreResult;
      try {
        coreResult = await unifiedCore.answer(q, {
          system: String(options.system || ""),
          history: Array.isArray(options.history) ? options.history : [],
          evidence: [],
          useWeb: false,
          memoryItems: Array.isArray(options.memoryItems) ? options.memoryItems : []
        });
      } catch (_) {
        return {
          handled: true, version: VERSION, route: "unified-core-error",
          statusText: "Единое локальное ядро завершилось с ошибкой.",
          text: "Не удалось выполнить локальный когнитивный контур AKSI. Ответ не сформирован; повтори запрос или проверь диагностику системы.",
          proof: []
        };
      }
      if (coreResult && typeof coreResult.text === "string" && coreResult.text.trim()) {
        const abstained = coreResult.mode === "transparent_abstention";
        return {
          handled: true, version: VERSION, route: "unified-core",
          statusText: abstained
            ? "Единое локальное ядро: достаточного совпадения с локальными знаниями не найдено; выполнено честное воздержание."
            : "Единое локальное ядро AKSI · " + String(coreResult.source || (coreResult.integration && coreResult.integration.generator) || "локальный механизм") + " · фактическая истинность отдельно не подтверждена.",
          text: coreResult.text,
          coreResult,
          evidence: Array.isArray(coreResult.evidence) ? coreResult.evidence : [],
          memory: Array.isArray(coreResult.memory) ? coreResult.memory : [],
          reasoning: Array.isArray(coreResult.reasoning) ? coreResult.reasoning : [],
          proof: Array.isArray(coreResult.proof) ? coreResult.proof : []
        };
      }
    }
    return {
      handled: true, version: VERSION, route: "honest-abstention",
      statusText: "Для свободного ответа нужна загруженная локальная модель или разрешённый веб-поиск.",
      text: "Я пока не могу надёжно ответить на этот вопрос в текущем режиме: локальная языковая модель не загружена, а веб-поиск выключен.\n\nМожешь загрузить доступную модель в блоке «Локальная модель» или включить «Искать источники в интернете». Тогда я смогу сформировать ответ на основе модели или показать найденные материалы. Я не буду подменять ответ случайным шаблоном."
    };
  }
  root.AKSIAnswerRouter = { version: VERSION, answer, clean, mathExpression, isExplicitSearch };
  if (typeof module === "object" && module.exports) module.exports = root.AKSIAnswerRouter;
})(typeof window !== "undefined" ? window : globalThis);
