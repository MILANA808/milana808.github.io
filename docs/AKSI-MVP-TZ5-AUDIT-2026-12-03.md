# AKSI MVP ТЗ-5 — первичная сверка реализации

**Дата:** 2026-12-03  
**Репозиторий:** `MILANA808/milana808.github.io`  
**Статус:** предварительная инженерная сверка по текущему `main`, не приёмка MVP.

## Вывод

ТЗ-5 описывает новый продуктовый контур, а не только исправление существующего чата. В текущем репозитории есть отдельные компоненты подписей, receipts, evidence и verifier, но нет доказанной сквозной реализации контракта AKSI-VAI/1/JCS → трёх независимых проверяющих → grounded answer/refusal → receipt.

## Проверенные расхождения

1. `/mvp/` и схема `schemas/receipt.v1.json`, `schemas/evidence.v1.json`, `schemas/decision.v1.json` в текущем дереве отсутствуют.
2. `aksi-receipt.js` реализует отдельный Decision Receipt v0.2 и собственную `canonicalJSON`; это не доказательство RFC 8785/JCS и не единый формат AKSI-VAI/1.
3. `aksi-receipt.js` и другие receipt пути не образуют пока один документированный adapter-map с единым контрактом.
4. Python и Node независимые CLI существуют для evidence lifecycle, но не подтверждено, что они принимают один и тот же receipt schema и возвращают один общий четырёхпольный результат из ТЗ-5.
5. Существующий bot использует несколько retrieval/answer paths. Это не доказывает требование «каждое предложение ответа обосновано источником» и не гарантирует receipt на каждом исходе.
6. Текущие тесты математики и receipts не являются benchmark на 100 вопросов, не публикуют Brier/ECE/selective-risk/coverage по отдельному holdout.
7. Полный E2E сценарий ТЗ-5 (ответ/каждый отказ → квитанция → browser/Node/Python verify → tamper matrix → offline) не подтверждён.
8. Bot cache/versioning существует, но регрессию конкретной жалобы нужно воспроизвести на реальном браузерном E2E и зафиксировать root cause отдельно.

## Пакеты и статус

| Пакет | Статус на момент сверки | Следующее обязательное действие |
|---|---|---|
| WP1 Claims/data hygiene | В работе в отдельном PR | Проверить публичные claims и секреты, нейтрализовать персональный training seed, пересобрать отчёт |
| WP2 Receipt/JCS contract | Не готов | JCS RFC 8785 в JS/Node/Python, общие векторы и строгие схемы |
| WP3 Three verifiers | Частично есть отдельные verifier инструменты | Общий CLI-контракт и одинаковая trust matrix |
| WP4 Grounded answer pipeline | Не готов | Один `AKSI.ask`, sentence-level evidence gate, типизированные отказы и receipt для каждого исхода |
| WP5 Evaluation | Не готов | 100+ вопросов, holdout, Brier/ECE/selective risk/coverage и воспроизводимый отчёт |
| WP6 `/mvp/` UI | Не готов | Отдельный маршрут, offline, RU/EN, доступность и Playwright E2E |
| WP7 Bot repair | Частично | Реальный воспроизводимый incident test и root-cause note |
| WP8 Release | Не готов | One-command demo, release artifacts, state record, issue triage |

## Ограничения

- Этот аудит не читает построчно `proofbench/`, `proof-lab/`, `proof/` и `origin-archive/`.
- Он не доказывает отсутствие дефектов во всех исторических ветках и внешних репозиториях.
- Ни одна подпись не превращает ответ в истинный факт.
- MVP нельзя объявлять готовым, пока все acceptance criteria ТЗ-5 не проходят на точном PR head.
