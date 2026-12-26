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
