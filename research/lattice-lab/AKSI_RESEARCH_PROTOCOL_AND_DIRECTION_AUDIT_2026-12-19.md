> Historical research audit dated 2026-12-19. This document records the evidence and novelty assessment available at that date; it is not an accepted proof baseline. Later T7.11–T10.2 implementation and verification are merged into main at `9685aaf07aa3d1a9d76348d16a7212aed0b5f1d2` by PR #457 and recorded in the capability matrix. Its caution against unsupported novelty claims remains applicable.

# AKSI: исследовательский протокол и аудит направления

**Дата:** 2026-12-19  
**Статус:** рабочий исследовательский документ; не является публикацией и не заявляет новизну.  
**Область:** signed-sum coverage, формальная спецификация решателя, refinement Python/Lean, исследовательская архитектура AKSI.

## 0. Обязательный рабочий промт

Действуй как строгий исследователь и инженер формальной верификации. Цель — воспроизводимые результаты, а не впечатление прогресса.

### Непереговорные правила

1. Сначала спецификация, затем код. До изменения Lean/Python запиши математическое утверждение, область применимости, предпосылки, ожидаемый результат и способ проверки.
2. Проверяй литературу до заявления новизны. Ищи эквивалентные формулировки, преобразования переменных, более общие теоремы, смежные алгоритмы и формализации. Записывай дату поиска и источники.
3. Разделяй уровни: математическая теорема; формальная модель; доказательство Lean; refinement конкретной реализации; тесты; научная новизна; продуктовая возможность. Успех на одном уровне не доказывает остальные.
4. Никаких догадок о CI. Для каждого результата указывай точный исходный SHA, run ID, event, PR head SHA, проверенный merge SHA (если GitHub использовал synthetic merge), статусы lake build --wfail, LeanChecker, axiom audit, тестов и source scan.
5. Python-тесты не являются доказательством. Модель списка не доказывает мутабельные массивы/множества. Контракт одного перехода не доказывает цикл целиком. Зеленый CI не доказывает новизну.
6. Не маскируй ошибки. Сохраняй неудачные попытки и точные причины; исправляй первопричину, а не добавляй лемму, обходящую симптом.
7. Минимизируй изменение. Один смысловой шаг на коммит; до записи проверь сигнатуры, namespace, порядок объявлений, импорты и соответствие реальному Python-коду.
8. Не сливай Draft PR без отдельного разрешения владельца проекта.
9. Не объявляй AKSI самостоятельным математическим ИИ. Для этого нужны работающая система генерации гипотез/планирования/проверки/обновления знаний и независимые измеримые эксперименты.
10. Веди журнал: дата, цель, изменённые файлы, SHA, CI, вывод, ограничения и следующий критерий завершения.

### Шаблон перед каждым изменением

- Вопрос/дефект:
- Точная текущая спецификация:
- Предположения и ограничения:
- Известные результаты/источники:
- План доказательства:
- Какие части реализации затрагиваются:
- Контрпример/тест, способный опровергнуть утверждение:
- Какой exact-SHA CI необходим:
- Критерий остановки/отката:

## 1. Краткий вывод аудита

Предыдущая стратегия чрезмерно дробила доказательства таблиц и локальных DFS-переходов. Эти результаты полезны, но не были достаточно рано объединены вокруг одной спецификации всей процедуры. Следующий этап — specification-first refinement, а не добавление очередной независимой леммы.

Вторая проблема — риск спутать известную математику с новым вкладом. Условие отсутствия разрывов для последовательностей сумм имеет классический аналог в критерии Брауна. Сдвиг signed-коэффициентов в ограниченные неотрицательные цифры показывает прямую связь с bounded-multiplicity subset sums. Это делает условие содержательным формальным обобщением/переформулировкой известного interval-filling аргумента, но само по себе ещё не доказывает новизну.

## 2. Математическая постановка и связь с Brown

Для положительных весов и коэффициентов c_i ∈ {-r,…,r} положим d_i = c_i + r. Тогда d_i ∈ {0,…,2r} и

Σ c_i w_i = Σ d_i w_i - r Σ w_i.

Поэтому покрытие всех значений signed-суммы на симметричном интервале эквивалентно покрытию всех целых значений от 0 до 2r Σ w_i суммами Σ d_i w_i, где каждая координата имеет ограниченную кратность 0,…,2r.

При добавлении очередного положительного веса w_k предыдущий непрерывный интервал имеет верхнюю границу S_k = 2r Σ_{i<k} w_i. Интервальный аргумент не допускает разрыва, если w_k ≤ S_k + 1, то есть

w_k ≤ 1 + 2r Σ_{i<k} w_i.

Это объясняет происхождение нашего условия.

**Более сильное наблюдение из аудита:** при целочисленном r наша постановка непосредственно сводится к конечной версии Brown criterion. Построим расширенный неубывающий список, в котором каждый исходный вес w_i повторён ровно 2r раз. Выбор подмножества индексов этого расширенного списка эквивалентен выбору цифры d_i ∈ {0,…,2r} для исходного веса w_i. Сумма всех элементов расширенного списка равна 2r Σw_i. В блоке из 2r копий веса w_k самое строгое Brown-условие возникает на первой копии блока и имеет вид w_k ≤ 1 + 2r Σ_{i<k}w_i; остальные копии того же блока удовлетворяют условию автоматически. Значит, interval coverage signed sums — это конечный Brown interval-filling criterion для списка с повторёнными элементами, после сдвига коэффициентов c_i ↔ d_i.

Следствие для позиционирования: **само gap-условие, скорее всего, не является новым математическим результатом**; оно является прямой конечной формой Brown criterion на expanded multiset. Это не обесценивает Lean formalization и реализацию, но снимает основание называть эту формулу новым критерием. Для публикации нужно искать новизну в refinement конкретного решателя, сертификатах pruning, воспроизводимости/эффективности или в общей архитектуре AKSI — и сравнить это с существующими системами.

Нужен дальнейший поиск по bounded-multiplicity complete sequences, restricted sumsets, h-fold sumsets и integer interval tilings, но уже с исходной гипотезой «математический критерий, вероятно, известное следствие Brown», а не с предположением, что он новый.

### Что уже известно по проверенным источникам

- Brown's criterion для неубывающих положительных последовательностей с единичным использованием каждого индекса: a_k ≤ 1 + Σ_{i<k} a_i при начальном a_0 = 1 характеризует sum-completeness. Это классический результат Brown; формулировка и доказательство приведены, например, в Schissel (1989), Characterizations of Three Types of Completeness: https://www.fq.math.ca/Scanned/27-5/schissel.pdf
- В 2026 году Nikhil R. опубликовал A Short Note on Sum-Complete Sequences (12 Dec 2026), где описывает interval-filling доказательство Brown condition и Lean 4 формализацию: https://concord-z.pages.dev/posts/complete_sequences/
- В связанной Lean-разработке CompleteSeqs/Brown.lean формализованы BrownRepresentableBelow и BrownImpliesSumComplete; файл помечает результат как достаточность Brown condition и использует неотрицательные натуральные значения: https://github.com/nikhilr612/complete-seqs/blob/1e4be736619710fc82b5c80cafc0c43e8eaf3920/CompleteSeqs/Brown.lean
- В аддитивной комбинаторике используется и более общий язык generalized h-fold sumsets с индивидуальными ограничениями на кратности. Например, статья в INTEGERS 24 (2024) описывает множества сумм с коэффициентами 0 ≤ s_a ≤ r_a и фиксированной общей суммой коэффициентов h: https://math.colgate.edu/~integers/y116/y116.pdf. Это близкая область, но ограничение на общий вес h отличается от нашей независимой покоординатной коробки 0 ≤ d_i ≤ 2r; найденная статья не устанавливает точную эквивалентность нашей gap-характеристике.
- Следовательно, interval-filling индукция и её Lean-формализация не являются новыми сами по себе. Bounded multiplicity 0…2r в этой одномерной положительной отсортированной задаче сводится к повторению каждого элемента 2r раз и, следовательно, не выглядит новым критерием. Потенциальный вклад нужно искать за пределами этой эквивалентности: например, refinement конкретного solver или композиция pruning-сертификатов с first-witness guarantee.

### Границы сравнения

Текущая основная Lean-характеристика AKSI относится к конечному списку положительных неубывающих весов и покрытию всего интервала signed-сумм. Python-функция find_signed_representation решает другую, более операционную задачу: ищет один из target ±scale, поддерживает отрицательные/нулевые/повторяющиеся/неотсортированные веса, строит suffix capacity/GCD/residue tables и использует explicit-stack DFS. Нельзя выдавать теорему о покрытии интервала для положительных отсортированных весов за доказательство корректности этой общей Python-функции.

## 3. Сравнительная карта: известное / наше / открыто

| Область | Известный результат | Что есть в AKSI | Что остаётся доказать / выяснить |
|---|---|---|---|
| Unit multiplicity subset sums | Brown criterion; interval filling | Формализация родственной gap-характеристики | Точная библиографическая связь и корректное позиционирование |
| Bounded multiplicity 0…2r | Смежная теория restricted sums / multisets; точная эквивалентная формулировка пока не установлена этим поиском | Сдвиг d_i=c_i+r и Lean signed coverage theorem | Поиск точного аналога; определить, известный это corollary или новое уточнение |
| Suffix capacity | Стандартная интервальная верхняя оценка | Lean soundness и suffix-table loop models | Refinement реальных Python list writes |
| Suffix GCD | Стандартное необходимое условие делимости | Lean модели и loop-wide contracts | Refinement Python math.gcd и таблицы |
| Modular residues | Стандартное residue DP pruning | Lean ZMod/Finset модели и suffix table contracts | Refinement Python set и операции % |
| Candidate filtering | Стандартный stable filter/short-circuit pattern | Локальные спецификации и некоторые мосты | Доказать фактический порядок проверок и точное соответствие коду |
| DFS | DFS correctness и refinement framework известны; см. Lammich–Neumann (2015) | Локальные frame/push/pop contracts и operational state | Один индуктивный invariant всей машины, все ветви, termination, witness order |
| Python implementation | Refinement imperative mutable state — известная методика | Тесты с независимым brute-force oracle | Формально связать Python execution с Lean abstract machine |
| AKSI as mathematical AI | Автоматическое доказательство, synthesis, hypothesis generation — отдельные области | Есть проверяемый математический исследовательский полигон | Спецификация агента, benchmark, baseline comparison, ablations и независимая оценка |

## 4. DFS: как не повторять существующую работу

Формальная корректность DFS сама по себе давно известна. Lammich & Neumann (2015) описали framework в Isabelle/HOL, который идёт от абстрактного алгоритма к tail-recursive/эффективным структурам данных и executable implementation, включая сложные DFS-based algorithms: https://doi.org/10.1145/2676724.2693165

Есть и Lean 4 пример корректности DFS для достижимости в конечных графах: https://github.com/arnavdandu/dfs-lean

Наш объект не является обычным graph reachability DFS. Поэтому эти работы — не замена нашего доказательства, а архитектурные ориентиры. Не нужно заново «доказывать DFS вообще». Нужно определить инварианты, специфичные для bounded signed-sum search: кандидаты-цели, partial sum, suffix index, cursor, mutable path, candidate monotonicity, pruning certificates и порядок первого witness.

## 5. Единая спецификация: рекомендуемая архитектура доказательства

Сначала определить абстрактную машину с состоянием:

MachineState = (input, tables, stack, path, result, phase)

Каждый frame должен содержать как минимум:

Frame = (index, partialSum, orderedCandidates, nextCoefficient)

Инвариант должен связывать:

1. Таблицы: каждая ячейка i равна математической спецификации соответствующего суффикса.
2. Индекс: индекс кадра совпадает с длиной активного prefix.
3. Частичную сумму: partialSum = Σ_{j<i} path[j] * weights[j].
4. Кандидатов: список сохраняет исходный порядок; каждый удалённый target имеет доказанный сертификат невозможности завершения; ни один достижимый target не теряется.
5. Курсор: коэффициенты меньше nextCoefficient уже рассмотрены ровно один раз; остальные ещё не рассмотрены; диапазон [-r,r].
6. Стек/путь: каждый non-root frame создан конкретным коэффициентом родителя; pop удаляет ровно соответствующий коэффициент.
7. Первый witness: DFS-обход совпадает с заданным лексикографическим порядком Python.

Переходы следует определить явно:
- AdvanceCursor
- RejectChild
- AcceptTerminal
- PushChild
- PopExhaustedFrame
- FinishNoWitness

Затем доказать:
- Init удовлетворяет invariant;
- каждый переход сохраняет invariant;
- measure строго уменьшается/ограничивает число оставшихся ветвей;
- отсутствие активных кадров эквивалентно исчерпанию пространства поиска;
- любой возвращённый witness валиден;
- если witness существует, алгоритм его находит;
- возвращённый witness — первый по заявленному порядку.

Отдельным слоем строится data refinement от Python list/tuple/set/int operations к абстрактным спискам/Finset/целым. Не смешивать семантический invariant и representation invariant.

## 6. Порядок работ и критерии завершения

### Этап A — novelty audit
- Найти первоисточник Brown & Weiss (1961), статьи по bounded multiplicity complete sequences, restricted sumsets и bounded digit expansions.
- Проверить exact equivalence между нашим theorem и известными результатами.
- Сопоставить гипотезы: finite/infinite, positive/nonnegative, sorted/arbitrary order, unit/bounded multiplicity, exact interval/asymptotic completeness.
- Выход: literature matrix с библиографией и формулировками. До этого novelty status = unknown / not established.

### Этап B — frozen executable specification
- Зафиксировать точный Python source SHA.
- Переписать semantics без implementation shortcuts.
- Указать входные предусловия, ошибки валидации, target ordering, modulus ordering/deduplication, short-circuit semantics и first-witness order.
- Выход: одна спецификация, от которой происходят Lean model и Python implementation.

### Этап C — abstract machine and invariant
- Сначала доказать переходы абстрактной машины.
- Использовать маленькие lemmas только как вспомогательные части одного theorem.
- Запретить бессвязные вспомогательные леммы без указания, какую строку/операцию спецификации они закрывают.
- Выход: inductive invariant + preservation for every transition.

### Этап D — data refinement
- Доказать соответствие suffix table builders, mutable path and stack operations, candidate filter и Python integer/set semantics.
- Сначала использовать refinement relations для каждого concrete structure; затем composition.
- Выход: theorem ConcretePythonModel refines AbstractMachine (название условное, не создавать его до спецификации).

### Этап E — end-to-end correctness
- Termination/exhaustion.
- Soundness/completeness.
- First-witness ordering.
- Independent oracle/property tests остаются дополнительным слоем.
- Выход: exact-SHA CI с Lean --wfail, LeanChecker, axiom audit, source scan, tests и сохранённым отчётом.

### Этап F — AKSI research contribution
Только после завершения конкретного solver benchmark проектировать общую систему AKSI: problem formalization → method selection → hypothesis generation → independent checking → evidence ledger → knowledge update. Для доказательства нового AI-подхода потребуются сравнимые задачи, baselines, ablations, error rates, reproducible artifacts и независимая оценка. Signed-sum solver — тестовый полигон, не доказательство AGI/ASI.

## 7. Текущий репозиторий и статус на момент записи

- Основной репозиторий: https://github.com/MILANA808/milana808.github.io
- Текущий рабочий PR: https://github.com/MILANA808/milana808.github.io/pull/425
- PR #425: Open, Draft, not merged.
- PR head SHA на момент проверки: 0f376fb8f9c005e580725db95d6c67ceba505bb5.
- Pipeline #274: https://github.com/MILANA808/milana808.github.io/actions/runs/50414995807
- Pipeline #274 завершился success на точном PR head SHA `0f376fb8f9c005e580725db95d6c67ceba505bb5` (event `pull_request`): Lean build `--wfail` success, 8,925 jobs; LeanChecker success; axiom audit 712 declarations with allowlist `[propext, Classical.choice, Quot.sound]`; source scan no `sorry/admit/sorryAx`; Python exhaustive regression, Velvet pilot, and verification report success. Run: https://github.com/MILANA808/milana808.github.io/actions/runs/50414995807. Это подтверждает Lean lookup composition на данном SHA, но не end-to-end Python refinement.
- Ветка содержит suffix capacity/GCD/residue table loop models, synchronized product-state theorem, lookup-level composition, viability checks, stable candidate filter и local DFS contracts. Это не complete Python refinement.
- В PR description перечислены границы доказанных частей и открытые обязательства. Не трактовать старые CI run IDs как доказательство текущего head, если exact head SHA не совпадает.

## 8. Журнал действий

| Дата | Действие | Результат | Ограничение |
|---|---|---|---|
| 2026-12-19 | Прочитан предоставленный пользователем аудит направления | Принята стратегия novelty-first и specification-first | Источник — пользовательский документ, не независимое подтверждение всех его утверждений |
| 2026-12-19 | Проверена статья A Short Note on Sum-Complete Sequences (12 Dec 2026) | Подтверждены Brown criterion, interval filling и Lean 4 формализация; открыт Brown.lean | Не найдено доказательство, что статья рассматривает bounded multiplicity 2r |
| 2026-12-19 | Проверен Schissel (1989) | Brown criterion для nondecreasing sequence с первым членом 1 подтверждён | Это unit multiplicity, не полная signed-sum задача AKSI |
| 2026-12-19 | Проверен Lammich–Neumann (2015) | DFS refinement framework в Isabelle/HOL подтверждён | Не доказывает нашу конкретную Python реализацию |
| 2026-12-19 | Проверен публичный Lean DFS repository | Найден Lean 4 reachability correctness example | Graph reachability ≠ bounded signed-sum solver |
| 2026-12-19 | Найдена работа по generalized h-fold sumsets (INTEGERS 24, 2024) | Подтверждена активная теория ограниченных кратностей | Её fixed-total-h модель не совпадает автоматически с независимыми покоординатными пределами AKSI |
| 2026-12-19 | Построено точное сведение через расширенный список из 2r копий каждого веса | Gap-bound AKSI совпадает с конечным Brown interval-filling условием на повторённом списке | Это сильный признак, что сама характеристика — прямое следствие Brown, а не новый критерий; требуется внешний математический рецензент для окончательной оценки |
| 2026-12-19 | Проверен PR #425 / Pipeline #274 | Exact head `0f376fb...`; Lean `--wfail`, LeanChecker, axiom audit (712 declarations), placeholder scan, Python regression, Velvet pilot и verification report — success | Не доказывает Python interpreter refinement и полную корректность DFS |
| 2026-12-19 | Зафиксирована source-derived executable specification | Добавлен `SIGNED_SUM_SOLVER_EXECUTABLE_SPEC.md`: input contract, target order, pruning tables, explicit-stack cases, invariant and proof obligations | Спецификация проверена по исходнику; ещё не является Lean refinement theorem |
| 2026-12-19 | Обновлены PR descriptions #425 и #426 | #425 отражает завершённый Pipeline #274; #426 содержит оба исследовательских документа и остаётся Draft | Ни один PR не слит |

## 9. Ссылки

1. Brown criterion / Schissel (1989): https://www.fq.math.ca/Scanned/27-5/schissel.pdf
2. Nikhil R., A Short Note on Sum-Complete Sequences (2026-12-12): https://concord-z.pages.dev/posts/complete_sequences/
3. Lean formalization, Brown.lean: https://github.com/nikhilr612/complete-seqs/blob/1e4be736619710fc82b5c80cafc0c43e8eaf3920/CompleteSeqs/Brown.lean
4. Lammich & Neumann (2015), DOI 10.1145/2676724.2693165: https://doi.org/10.1145/2676724.2693165
5. Lean 4 DFS example: https://github.com/arnavdandu/dfs-lean
6. Archive of Formal Proofs, DFS Framework: https://isa-afp.org/entries/DFS_Framework.html
7. Generalized h-fold sumsets with coordinate multiplicity bounds, INTEGERS 24 (2024): https://math.colgate.edu/~integers/y116/y116.pdf

---
**Правило статуса:** пока нет библиографического поиска по точной bounded-multiplicity формулировке и exact-SHA end-to-end refinement, научная новизна и полная корректность реализации остаются неустановленными.


## 10. Follow-up — executable specification

The concrete implementation was re-read directly from `signed_sum_solver.py` (blob SHA `d7faa62fa5409465103e66e350348068309bef98`) and its regression suite (blob SHA `73e1e71d1cc10f3ca0016d8d3f446c7de1ef2efd`). A source-derived contract was added at `research/lattice-lab/SIGNED_SUM_SOLVER_EXECUTABLE_SPEC.md`.

The specification fixes:
- exact Python type validation (including rejection of `bool`);
- stable deduplication and order of moduli;
- target tuple semantics for zero/nonzero scale;
- exact capacity, GCD, and residue suffix recurrences;
- ordered short-circuit viability evaluation;
- all four concrete DFS loop cases (exhausted frame, rejected child, terminal child, internal child);
- lexicographic first-witness ordering;
- the ten-part intended stack/path/frame/candidate/cursor invariant;
- the exact Lean declarations that exist and the semantic links they do not yet establish.

A source comparison shows why the next Lean theorem must be a stack-wide invariant: current shape preservation only proves `frames.length = path.length + 1`; the local frame-prefix theorem handles one frame; and the local push theorem records the parent cursor update. None of those alone relates every frame, the full path, candidate provenance, and cursor history in one reachable-state theorem.

Next code milestone: define one `DFSOperationalStateInvariant`, prove initialization, then prove preservation for advance, rejected child, terminal child, internal push, and pop. Do not change Python merely to fit a weaker Lean model.
