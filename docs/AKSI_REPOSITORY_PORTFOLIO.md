# AKSI — первичная инвентаризация портфеля репозиториев

**Дата проверки:** 2026-12-26  
**Владелец/фильтр GitHub:** MILANA808  
**Доступно через подключённый GitHub:** 21 репозиторий  
**Глубина текущего прохода:** список репозиториев + README.md каждого (где найден) + ключевые архитектурные документы backend/main + открытые PR/issues основного репозитория. Это первичная инвентаризация, не полный построчный security/code audit всех 21 репозиториев.

## 1. Карта репозиториев

| Репозиторий | Наблюдаемое назначение по README/документам | Класс | Следующее действие |
|---|---|---|---|
| `milana808.github.io` | Главный публичный продукт AKSI; UI, native-first чат, локальная память, калькулятор, исследования, Lean/Python проверки и документация | **Канонический продукт** | Сохранять единый roadmap; проверять claims и связи с backend |
| `Milana-backend` | FastAPI execution plane; Infinity Agent, task lifecycle, permissions, journal, evidence, receipts; опубликован cross-repository contract | **Канонический backend/runtime** | Проверить реальные health/readiness endpoints, deployment и end-to-end связь с сайтом |
| `AKSI-` | Персональная user-directed agent architecture; явные internet permissions, evidence/facts/inference separation, integration with backend | **Архитектурный клиент/протокол** | Сопоставить с backend contract и главным сайтом, устранить дублирование |
| `AKSI-TEST-1` | FastAPI prototype: chat, notes, memory, web search, purpose/identity endpoints; AI provider dependency | **Прототип продукта** | Сверить с каноническим runtime; не считать free provider стабильным/постоянным без smoke tests |
| `aksi_apps` | Full product skeleton: vanilla JS frontend, FastAPI JWT backend, tests, Docker | **Прототип/скелет** | Проверить код и тесты, определить — самостоятельный продукт или устаревший дубль |
| `AKSI-GROK-HYBRID` | README прямо называет проект статическим UI prototype; чатовые ответы — заранее заданные фразы, модель/backend не подключены | **UI demo, не AI runtime** | Не использовать как доказательство генерации; можно переиспользовать только UI после аудита |
| `AKSI-GROK-HYBRID-v1` | Ранний FastAPI prototype; README ограничивает scope health endpoint и CORS; нет chat model/3D/crypto implementation | **Backend prototype** | Сравнить с Milana-backend; вероятно не канонический |
| `Agi` | README только указывает на proprietary/copyright status, без технической архитектуры | **Назначение требует аудита** | Изучить дерево и историю; README недостаточен |
| `Aksi-love` (private) | Виртуальный AI-companion / приложение общения | **Отдельный продуктовый эксперимент** | Не смешивать с core AKSI без явного интеграционного контракта |
| `milana_site` | README.md не найден в проверенном пути | **Не классифицирован** | Изучить дерево, Pages/deploy и исходные файлы |
| `MCP-GitLab-insights-` | README.md не найден в проверенном пути | **Не классифицирован** | Изучить дерево и определить связь с AKSI |
| `Bulat` | README.md не найден в проверенном пути | **Не классифицирован** | Изучить дерево и определить назначение |
| `SuperAGI` | README.md не найден в проверенном пути; название само по себе не доказывает происхождение | **Внешний/экспериментальный кандидат, происхождение не проверено** | Проверить fork/upstream metadata и diff прежде чем считать частью продукта |
| `codex` | README описывает Codex CLI от OpenAI | **Внешний инструмент/upstream candidate** | Проверить fork metadata; не включать в собственную AKSI кодовую базу без причины |
| `openai-cookbook` | README описывает примеры и руководства OpenAI API | **Справочный upstream candidate** | Использовать как источник примеров, проверить fork status/licence |
| `gpt-oss-safeguard` | README описывает OpenAI safeguard models и их safety use cases | **Внешняя модель/справочный код** | Исследовать как опциональный safety adapter; не считать модель собственным ядром |
| `glorious-potato` | README описывает чистый GitHub Models Codespace starter | **Экспериментальная песочница** | Не считать работающим AKSI; проверить, есть ли пользовательский код поверх starter |
| `plugins-quickstart` | README — устаревший ChatGPT plugins TODO sample; прямо сообщает, что Plugins superseded by GPTs/actions | **Учебный/устаревший пример** | Не строить на нём современный runtime |
| `AKSI-TEST` | README совпадает с ChatGPT plugins quickstart sample | **Учебный/legacy sample** | Не считать самостоятельной AKSI реализацией |
| `Test-site` | README содержит только краткое название AKSI/Test-site | **Не классифицирован** | Проверить исходники и deployment |
| `MILANA808` | README содержит только символ/краткую заглушку | **Не классифицирован** | Проверить дерево и назначение |

*Примечание:* в текущем проходе `README.md` не найден для нескольких репозиториев; это не доказывает, что в них нет документации под другим именем. Fork/upstream status не объявляется без проверки GitHub metadata.

## 2. Каноническая архитектура, подтверждённая документами

### Public product
Главный README `milana808.github.io` описывает native-first browser product: локальные инструменты/корпус и калькулятор отдельно от optional WebLLM экспериментального runtime; web search — по согласию; локальные заметки в IndexedDB; произвольные вопросы вне корпуса должны приводить к честному отказу/уточнению. Это описание README, а не live acceptance test.

### Backend contract
`Milana-backend/docs/AKSI_UNIFIED_CORE_CONTRACT.md` называет Milana-backend каноническим FastAPI execution plane, а `milana808.github.io` — каноническим product client. Контракт перечисляет health/readiness, runtime diagnostics, chat/stream, agent task lifecycle, approval и events. Документ прямо предупреждает: endpoint contract не доказывает, что live deployment доступен; readiness нужно измерять. Клиенту запрещено хранить credentials в публичном JS, автоматически выдавать internet/browser/download permissions и считать source URL доказательством claim.

### Other prototypes
`AKSI-TEST-1`, `aksi_apps`, `AKSI-GROK-HYBRID` и `AKSI-GROK-HYBRID-v1` описывают перекрывающиеся фрагменты продукта. До сравнения кода/тестов/deployment они не должны считаться четырьмя независимыми работающими системами.

## 3. Открытые PR основного репозитория

Поиск на 2026-12-26 вернул 28 открытых PR. Основные кластеры:
- DFS pending-completion lineage: #496, #499, #500, #501; новый интеграционный PR #502 успешно прошёл проверки и объединён в commit `ff7569566345d8cebec12b2143840e4a64c8b520`.
- Формализация GCD/signed-sum: #398–403; требуется единый порядок и проверка, какие PR дублируют друг друга.
- Lattice Lab/reproducibility: #383, #389, #432.
- Product/runtime/system bridge: #321–326.
- Security/privacy/hygiene: #347, #377–379.
- Research: #303–304, #327.
- Deliberation protocol: #495.
- Dependency update: #266.

Открытый PR сам по себе не означает, что код не работает или не работает; для каждого кластера нужно сравнить diff с main, статусы и взаимное перекрытие. Не объединять несколько похожих PR без анализа конфликтов и дублирования.

## 4. Открытые issues основного репозитория

Поиск на 2026-12-26 вернул 9 открытых issues. Критичные для приоритизации:
- **#124 — Critical:** приватные ключи/PKCS#8/JWK в браузерном хранилище и некорректное заявление о PQ attestation. В описании есть частичные реализации PR #283–285, но issue остаётся открытым; нужно проверить все перечисленные модули и остаточные пути.
- **#126 — High, deployment-dependent:** cloud API keys в браузерном localStorage. Описание указывает, что PR #294 merged и удалил direct cloud adapters/перевёл cloud calls через backend; issue открыт — проверить secure-mode и регрессии на текущем main.
- **#131 — High:** предсказуемый default Cortex password. Описание указывает на PR #288 как реализацию миграции; issue открыт — проверить финальные критерии и тесты.
- **#128:** rolling tracker повторяющихся Autopilot failures; требует группировки первопричин, а не отдельных косметических фиксов.
- **#179:** широкий запрос на завершение продукта с GitHub Pages-first ограничениями; его scope необходимо разложить на измеримые задачи.
- **#386:** зафиксирован старый automated verification failure на SHA `67de51b...`; это историческая запись, не доказательство текущей поломки.
- **#471/#474:** регистрации Moltbook через issue с публичными ключами; требуется отдельно проверить безопасность и назначение, не публиковать приватные ключи.
- **#475:** общий issue AKSI, содержимое требует отдельного чтения.

## 5. Первичная дорожная карта

1. **P0 — security truth audit:** перепроверить #124/#126/#131 на текущем main, найти остаточные browser storage/key/secret paths и не закрывать issue только по старому описанию PR.
2. **P1 — runtime reality:** проверить live backend `/health`, `/ready`, runtime diagnostics и task lifecycle; проверить, что публичный сайт действительно подключается по явному HTTPS origin и отображает реальный статус.
3. **P1 — canonicalization:** сравнить `Milana-backend`, `AKSI-`, `AKSI-TEST-1`, `aksi_apps`, `AKSI-GROK-HYBRID-v1`; выбрать единственный runtime contract, обозначить prototypes/deprecated repos.
4. **P1 — verification stack:** продолжить Lean/Python correspondence после A5, но сначала формализовать реальные semantics Python DFS; отдельно проверять source evidence и tool execution.
5. **P2 — memory/context:** унифицировать факты, пользовательские заметки, временной контекст, источники и гипотезы с explicit consent, provenance и экспортом/удалением.
6. **P2 — product UX/ops:** статусы задач, отмена/восстановление, журнал, error classes, smoke/e2e, observability, reproducible release.
7. **P3 — research:** только после проверки existing work и holdout/evaluator separation.

## 6. Ограничения текущего аудита

- Список включает 21 репозиторий, доступный через GitHub connection и owner filter; это не гарантирует, что это все репозитории владельца на GitHub, если connection не имеет доступа к некоторым.
- Для всех 21 выполнен README.md-level pass. Полный исходный код, branch protection, secrets, deployments, Actions, tests и fork metadata ещё не аудированы во всех репозиториях.
- Основной репозиторий: открыт 28 PR/9 issues на момент запроса; отдельные PR/issues в других репозиториях требуют адресной выборки.
- Не проверялись live endpoints backend; документация контракта не равна работающему deployment.
- Следующий запуск должен начать с P0 security audit #124, затем проверить runtime readiness, не создавая параллельных прототипов.


## 7. Сверка с ранее выполненным полным аудитом и backend

В репозитории уже существует более глубокий [AKSI Full System Audit — Pass 1](../research/AKSI_FULL_SYSTEM_AUDIT.md). Он фиксирует main baseline `e760d411...`, 1,361 tree entries, 1,103 tracked files, 217 HTML, 360 JS, 71 Python, 10 Lean и 177 Markdown. Это исторический baseline, не текущий HEAD. Он уже содержит трассировку homepage/chat и вывод, что основной сайт — multi-path local flow, а не единый вызов удалённого agent runtime. Этот аудит следует продолжать, а не переписывать заново.

### Повторная проверка security issues по текущим файлам main

- **#124 — частично исправлено, issue остаётся открытым.** Текущий `aksi-crypto-provider.js` хранит non-extractable CryptoKey в IndexedDB и удаляет legacy localStorage private fields; `permit/aksi-permit.js`, `aksi-seal.js`, `aksi-capsule.js`, `aksi-trust.js`, `mandate/aksi-mandate.js` используют shared provider. `aksi-pq.js` имеет отдельный IndexedDB store, импортирует legacy JWK с `extractable=false`, а в localStorage записывает публичный профиль; это не shared provider и требует browser migration tests. Matrix `matrix/app.js` и `matrix-app-v6.js` импортируют legacy key в provider и удаляют старую запись из IndexedDB. `lab/index.html` по-прежнему позволяет пользователю экспортировать PKCS#8 private key после явного warning/confirmation; это обозначено как educational-only, не production identity. В `aksi-seal.js` текущий текст явно говорит PQ NOT IMPLEMENTED, `pq_hybrid_seal:false), а custom hash commitment не объявлен PQ signature. Остаток #124 — browser-level migration/reload/rotation validation, проверка всех consumers и same-origin XSS boundary; не закрывать issue только по source scan.
- **#126 — browser-side cloud key path исправлен в текущем коде, deployment acceptance ещё не подтверждён.** `aksi-llm.js` очищает retired local/session storage keys; `getSecret()` возвращает null; `setSecret()` отвергает переданный key; cloud completion идёт через backend gateway URL. Но нельзя считать issue закрытым без проверки live gateway, secret configuration/rotation и end-to-end completion.
- **#131 — кодовая часть выглядит исправленной, browser migration smoke не выполнен.** `aksi-bot.js` очищает старый sessionStorage key, начинает с пустого пароля в памяти вкладки, требует минимум 12 символов, использует password input и отдельное явное подтверждение legacy vault migration. Browser-level migration/recovery всё ещё нужно проверить.

### Backend repository: текущие open PR/issues

В `MILANA808/Milana-backend` поиск обнаружил 5 открытых Draft PR:
- #89 — CORS for two-party Browser Actions;
- #87 — DNS rebinding model / pinned egress contract;
- #86 — offline browser egress IP policy PoC;
- #84 — two-party approval for sensitive actions;
- #83 — Python JCS and strict JSON parsing boundary.

Открытые backend issues включают:
- **#85 — SSRF/egress boundary:** hostname validation + Playwright routing не устраняют DNS TOCTOU; требуется egress proxy/network policy с pinned destination, redirect/subresource/popup/WebSocket coverage и fail-closed behavior.
- **#43 — stable production signing identity:** `AKSI_PRIVATE_KEY_B64` есть в Blueprint как `sync: false`, но issue прямо говорит, что стабильный ключ должен быть настроен в Render Dashboard и проверен через live `/health` (signing_key_mode environment/file) и restart continuity. Секреты через GitHub не видны и не должны выводиться в дневник.
- **#38 — production runtime:** SQLite task store и background worker уже являются основой, но issue отмечает отсутствие HA queue/multi-worker coordination, полноценного SSE/WebSocket journal, retry/dead-letter, полного approval-token workflow и доказанной SSRF network boundary.
- #19 — историческая задача оживления bot automation; требуется проверить, не закрыта ли она фактическим runtime/Actions.

### Render deployment inventory (read-only)

Через подключённый Render workspace найдены 6 web services, все привязаны к `MILANA808/Milana-backend`, branch `main`, plan `free`, `autoDeploy=yes`, `suspended=not_suspended`:
- 3 Docker services: `aksi-backend-ym4b`, `aksi-backend`, `aksi-backend-f0x5`;
- 3 legacy Python services: `milana-backend-f0x5`, `Milana-backend`, `milana-backend`.

Последний deploy каждого из шести показан как `live` на backend commit `8172e84d183081346c77be54bb1226beb533d5f2`. Browser LLM router по умолчанию указывает на `https://aksi-backend-ym4b.onrender.com`, соответствующий service `aksi-backend`. Это подтверждает статус Render deploy, но не полноценную работоспособность API. Прямой HTTP probe через web недоступен, Render logs query вернул 503, а HTTP metrics вернули пустые данные. Поэтому live `/health`, `/ready`, runtime/task lifecycle остаются **NOT VERIFIED**. Не удалять/останавливать дублирующие сервисы без отдельного согласия: сначала определить пользовательские DNS/clients и зависимости; потенциальны лишние дубли и неоднозначность канонического service.

## 8. Обновлённый приоритет

1. **P0:** backend #43 — доказать persistent signing identity без раскрытия secret; #85 — подтвердить реальный egress enforcement для Browser Actions. Это выше косметических задач и требует deployment/browser-level доказательств.
2. **P0/P1:** #124 — закрыть остаточные browser migration tests и проверить все key consumers; #126/#131 — завершить end-to-end/browser smoke и только затем закрывать.
3. **P1:** определить один canonical Render service и проверяемую публичную точку доступа; проверить /health, /ready, /api/core/runtime, diagnostics и task lifecycle.
4. **P1:** сравнить backend PR #83/#84/#86/#87/#89 с существующим main; не объединять Draft security changes без полного network-boundary тестирования.
5. **P2:** выбрать единый canonical runtime между основным сайтом, Milana-backend и экспериментальными репозиториями; не переносить все прототипы в один проект.


### Signing-key configuration visibility

Read-only Render variable-name inspection on the three Docker AKSI services (`aksi-backend-ym4b`, `aksi-backend`, `aksi-backend-f0x5`) did **not** list `AKSI_PRIVATE_KEY_B64` among service-level variables. Render's list action explicitly omits variables inherited from linked environment groups, so this is not proof the key is absent. Secret values were not requested or exposed. The legacy Docker service `Milana-backend` returned an empty service-level variable list. The next valid check is a safe live `/health` response exposing only `signing_key_mode`, followed by restart continuity; direct HTTP/log access was unavailable in this session. Keep issue #43 open until that evidence exists.


### Main chat / backend integration revalidation

The homepage now loads `aksi-backend-bridge.js`. Its server route is explicitly opt-in via `#aksiUseBackend`; before local cognition can return early, the main chat retrieves relevant items from the shared `AKSIMemoryHub` when conversation memory is enabled. The local unified router receives this context, and the backend receives it only after explicit server opt-in. The bridge sends chat content only when the server reports a healthy `/health`, `mode=ollama`, `local_ollama_enabled=true`, and `paid_api_providers_enabled=false`. `offline` and paid `auto` modes never receive chat content through this route. Browser E2E covers Memory Hub retrieval, default local-only behavior, offline-mode gating, and a mocked Ollama response. This is a safe client-side integration contract, not proof that a live generative model is configured. The Render workspace has six backend web services and no PostgreSQL instance; service-level listings did not expose `AKSI_GENERATION_MODE` or `AKSI_DATABASE_URL`, and linked environment-group values were not readable. The backend therefore defaults to offline generation and SQLite unless deployment configuration overrides it. The canonical public agent-network URL is `https://aksi-backend-ym4b.onrender.com`; older aliases remain live duplicates and are not deleted automatically.


### Latest backend CI evidence and signing-mode gate

The exact current `Milana-backend/main` SHA at this check is `8172e84d183081346c77be54bb1226beb533d5f2`, and the six Render services' latest deploy records show this same SHA as `live`. Five push workflows on this SHA completed successfully: backend deploy check, Backend CI, live backend smoke, Backend Tests and A2A Live Smoke. The live smoke log explicitly reports PASS for `/health`, `/ready`, `/aksi/cluster/status`, `/api/core/runtime` and `/api/identity`.

However, the current `.github/workflows/live-smoke.yml` only checks `/health.status == healthy` and `/ready.ready == true`; it does not assert `signing_key_mode`. Therefore the green live smoke does **not** establish persistent signing-key custody. Draft PR [Milana-backend #95](https://github.com/MILANA808/Milana-backend/pull/95) adds a fail-closed check requiring `signing_key_mode` to be `environment` or `file` on both endpoints. It remains Draft and unmerged. Its three PR workflows (AKSI Backend CI, Backend Tests, backend deploy check) passed on exact head SHA `4e3ebddc113854a505753ac97135e42daa3a73b9`; the live-smoke workflow is push/schedule-only and was not executed against this PR branch. Merge remains blocked pending confirmation that the persistent key exists (possibly in a linked environment group) and a live smoke result. The change prints only the mode, never the secret value.
