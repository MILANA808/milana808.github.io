# T15 — Полная инвентаризация формально доказанных результатов AKSI Lattice Lab

**Дата аудита:** 2026-12-26  
**Репозиторий:** `MILANA808/milana808.github.io`  
**Lean source:** `research/lattice-lab/formal/AksiLatticeFormal.lean`  
**Lean blob SHA-1:** `10b15c4e3baabca51d70e8ae3edaac67de198fa4`  
**Python implementation:** `research/lattice-lab/signed_sum_solver.py`  
**Python blob SHA-1:** `14a00082fb858377ef1eb7b8124e526ba06fe10a`

## Краткий итог

В проверенном Lean-файле обнаружено **342 именованных объявления theorem**, 102 определения `def`, 16 индуктивных типов и 11 структур. Это количество именованных деклараций в одном формальном модуле, а не количество независимых открытий или новых математических теорем.

В самом Lean-файле:
- буквальные токены `sorry`, `admit`, `sorryAx`: **не обнаружены**;
- явные декларации `axiom`: **0**;
- Lean source blob SHA совпадает с формальным релизом, проверенным в PR #457.

## Строгое подтверждение ядром

Формальный релиз PR #457 проверял исходный Lean blob `10b15c4e3baabca51d70e8ae3edaac67de198fa4` на commit `f900f13b8881d85a3847f692e3fda78e271498fc`. Для этого exact HEAD обнаружено 13 завершённых workflow runs; все имеют conclusion `success`, включая Automated Proof Pipeline:
- [PR #457](https://github.com/MILANA808/milana808.github.io/pull/457)
- [Automated Proof Pipeline](https://github.com/MILANA808/milana808.github.io/actions/runs/51711734015)
- [Lean job](https://github.com/MILANA808/milana808.github.io/actions/runs/51711734015/job/159857413906)
- [Проверки exact commit](https://github.com/MILANA808/milana808.github.io/commit/f900f13b8881d85a3847f692e3fda78e271498fc/checks)

Workflow задаёт `lake build --wfail`, LeanChecker, axiom audit для корня `AksiLatticeFormal` с allowlist `propext, Classical.choice, Quot.sound`, а также scan на незавершённые proof placeholders. В записи proof log для этого релиза указан успешный audit 1402 деклараций и отсутствие `sorry/admit/sorryAx`. Эти результаты относятся к exact Lean source blob выше; они не означают, что любой Python runtime автоматически доказан.

Отдельно: последний дневниковый commit `eec568bd5e6ce23cd50d7dc6ec8797c905ec6339` получил 11 завершённых push-workflow runs, все SUCCESS, включая Pages validation. Этот CI не заменяет формальный Pipeline #457, а подтверждает проверки дневникового commit.

## Что именно доказано

### 1. Звуковость отсечения по диапазону и суффиксной ёмкости

Ключевые результаты:
- `interval_pruning_is_sound`
- `signed_target_pruning_is_sound`
- `suffix_capacity_bounds`
- `suffix_capacity_pruning_is_sound`
- `valid_completion_is_not_pruned`
- `signed_valid_completion_is_not_pruned`
- `outside_interval_has_no_bounded_completion`
- `no_valid_assignment_prefix_is_pruned`

Смысл: если остаточная цель выходит за достижимый диапазон, продолжение невозможно; если существует настоящий bounded completion, соответствующий безопасный фильтр не должен его отбросить.

### 2. Модульные остатки и динамическое программирование

Ключевые результаты:
- `modular_residue_pruning_is_sound`
- `suffix_residues_dp_eq_exhaustive`
- `multi_modular_signed_target_pruning_is_sound`
- `multi_modular_signed_target_pruning_is_sound_for_dp`
- `suffix_residue_reverse_fold_mem_iff_exists_coefficients`
- `suffix_residue_reverse_fold_get_eq_python_remainders`

Смысл: конечные множества достижимых остатков описаны рекурсией и связаны с исчерпывающей моделью коэффициентов; использование остаточного фильтра не удаляет истинное решение при указанных предпосылках.

### 3. НОД и делимость

Ключевые результаты:
- `common_divisor_signed_target_pruning_is_sound`
- `computed_list_gcd_signed_target_pruning_is_sound`
- `python_gcd_divisibility_check_iff_dvd`
- `python_gcd_signed_target_predicate_iff_dvd`
- `python_gcd_predicate_rejection_is_sound`

Смысл: любой допустимый суффиксный взвешенный остаток кратен НОД оставшихся весов; проверка делимости по вычисленному НОД — необходимое условие продолжения, поэтому её отказ безопасен.

### 4. Исполняемый фильтр кандидатов и сохранение настоящего завершения

Ключевые результаты:
- `python_viable_candidates_mem_iff`
- `python_viable_candidates_executable_eq_spec`
- `python_viable_candidate_rejection_has_no_completion`
- `python_viable_candidates_preserve_bounded_completion`
- `python_viable_candidates_executable_preserve_bounded_completion`

Смысл: конкретно определённый в Lean упорядоченный Boolean candidate filter соответствует своей спецификации; настоящий bounded suffix completion сохраняется фильтром. Это важнейшая предпосылка для полноты DFS, но сама по себе она не доказывает, что стек обязательно посетит witness-ветку.

### 5. Точная характеристика полного покрытия ограниченными знаковыми суммами

Главная теорема:
`bounded_signed_coverage_iff_ascending_gap`

Пусть `weights = [w_1, ..., w_n]` — непустой неубывающий список положительных целых весов, а `r > 0`. Каждый целый target из интервала `[-r * sum(weights), r * sum(weights)]` представим как `sum(c_i * w_i)` с целыми коэффициентами `-r <= c_i <= r` тогда и только тогда, когда одновременно выполняются условия:

- `w_1 = 1`;
- для каждого `k >= 2`: `w_k <= 1 + 2*r*sum_{i<k}(w_i)`.

Это конечная точная характеристика без пропусков внутри указанного интервала.

Поддерживающие результаты:
- `bounded_signed_coverage_implies_ascending_gap`
- `ascending_gap_implies_bounded_signed_coverage`
- `bounded_signed_sum_coverage_of_ascending_gcd_conditions`
- `bounded_signed_sum_exact_characterization`
- `bounded_signed_sum_coverage_iff_normalized_interval`

Условия теоремы существенны: список непустой, веса положительные и неубывающие, радиус положительный. Это конечная теорема. Она не устанавливает автоматически полноту DFS или новизну результата в мировой литературе.

### 6. Структурные инварианты DFS и переходы

Ключевые результаты:
- `initial_state_invariant`
- `dfs_step_preserves_invariant`
- `dfs_reachable_preserves_invariant`
- `dfs_reachable_from_initial_invariant`
- `dfs_step_preserves_frame_index_bound`
- `dfs_reachable_from_initial_invariant_with_index_bound`
- `dfs_reachable_terminal_end_to_end`

Смысл: для формальной операционной машины Lean доказано сохранение сложного инварианта на разрешённых переходах; из достижимого terminal-success события извлекается ограниченный коэффициентный witness правильной длины, сумма которого равна одному из исходных signed targets.

### 7. Конечное завершение абстрактной DFS-машины

Ключевые результаты:
- `dfsStateWork_strictly_decreases_on_step`
- `dfs_progress_decreases`
- `dfs_progress_wellFounded`
- `dfs_execution_terminates`
- `dfs_nonempty_result_execution_terminates`
- `dfs_nonempty_initial_result_terminates`
- `dfs_empty_weights_result_terminates`

Смысл: при указанных инвариантах и ограничениях на вход мера работы строго убывает; well-foundedness даёт конечную трассу до terminal success либо root exhaustion. Result wrapper явно допускает оба исхода.

**Критическая граница:** конечное завершение не равно полноте. Теорема `dfs_nonempty_initial_result_terminates` утверждает «успешный witness ИЛИ rootExhausted», а не «если решение существует, то DFS обязательно найдёт его». Для второго требуется отдельная completeness theorem.

### 8. Формальная модель Python-переходов и trace refinement

Ключевые результаты:
- `python_initial_state_refines_lean`
- `python_initial_state_invariant`
- `python_dfs_step_refines_lean`
- `python_dfs_reachable_preserves_lean_invariant`
- `python_dfs_reachable_refines_lean`
- `python_terminal_success_refines_lean`
- `python_root_exhaustion_refines_lean`
- `python_dfs_trace_certificate_terminal_refines_lean`

В Lean задана отдельная relation `PythonDFSStep` в bottom-first stack orientation; каждый её переход переводится в соответствующий `DFSStep` после reverse mapping стека. Это существенно сильнее одной лишь структурной аналогии.

Но доказательство `python_dfs_reachable_refines_lean` принимает доказанную конечную `PythonDFSReachable` трассу как вход. Конструктор каждого шага требует Lean proof соответствующего `PythonDFSStep`. Экспортёр реальной Python-трассы создаёт данные, а не такие proof terms. Документ T9 прямо отмечает, что автоматически построенный sample пока не превращается в доказательство каждого перехода и что универсальная CPython-to-Lean refinement не установлена.

Следовательно, корректная формулировка: **Lean доказывает refinement для любой трассы, уже снабжённой доказательствами переходов**. Нельзя пока говорить, что ядро доказало соответствие всех исполнений реального CPython-кода этой модели.

### 9. Сборка суффиксных таблиц

Есть отдельные loop/state/refinement результаты для suffix capacity, suffix GCD и suffix residue tables, включая:
- `python_suffix_capacity_indexed_run_complete`
- `python_suffix_gcd_indexed_run_complete`
- `python_suffix_residue_indexed_run_complete`
- `python_suffix_tables_indexed_run_eq_loop_state`
- `python_suffix_tables_indexed_run_complete`
- `python_suffix_capacity_source_loop_refines_lean`
- `python_suffix_capacity_source_loop_final_refinement`

Это доказывает математические свойства формализованных indexed-loop машин и их таблиц. Комментарии в самом Lean-файле явно оговаривают, что такая модель не является доказательством семантики интерпретатора CPython или всех его mutable list/set операций.

## Что пока НЕ доказано

1. **DFS completeness:** из существования коэффициентного witness ещё не выведено, что actual operational DFS достигает terminal success, а не root exhaustion.
2. **Автоматическая сертификация реального trace:** текущий экспортёр выдаёт наблюдённые состояния/данные; он не создаёт Lean proofs для всех переходов.
3. **Полная CPython refinement:** нет универсального доказательства, что каждая конкретная операция/ветвь интерпретатора соответствует формальной relation.
4. **First-witness correctness:** точный порядок первого найденного witness не доказан как теорема Lean для всех входов.
5. **Новизна/приоритет:** нет систематического обзора литературы и независимой экспертной проверки.
6. **Независимая репликация:** CI проекта и его proof kernel — сильная внутренняя проверка, но не сторонняя независимая репликация.
7. **AGI/ASI:** количество формальных деклараций и доказательство конкретных алгоритмических свойств не доказывают AGI/ASI.

## Следующий математический шаг

Не дублировать уже доказанную лемму `python_viable_candidates_executable_preserve_bounded_completion`.

Нужен новый completeness bridge:
1. Зафиксировать существующий полный bounded coefficient witness (c_0,\ldots,c_{n-1}).
2. Показать, что в каждом reachable prefix state коэффициент (c_i) ещё доступен в cursor order, если witness ещё не найден.
3. Использовать сохранение completion фильтром, чтобы доказать, что child candidate list остаётся непустым для выбранного witness coefficient.
4. Доказать, что DFS advance/push/pop semantics не может пропустить этот коэффициент и в конечном числе шагов дойдёт до terminal success.
5. Связать theorem с result-state wrapper, чтобы исключить `rootExhausted` при наличии witness.
6. Проверить exact source SHA через `lake build --wfail`, LeanChecker, axiom audit и no-placeholder scan.

Не добавлять новых аксиом, не ослаблять предпосылки молча, не менять `initial_state_invariant` или `DFSOperationalStateInvariant` без отдельного обоснования.

## Полный индекс именованных theorem/lemma

Ниже приведены все 342 именованных theorem/lemma, извлечённых из проверенного Lean source blob. Индекс помогает находить формальные декларации; сам по себе список имён не заменяет просмотр proof terms и зависимостей.

### Перед тематическими разделами

- `coefficient_contribution_bounds` (стр. 11)
- `interval_pruning_is_sound` (стр. 34)
- `signed_target_pruning_is_sound` (стр. 49)
- `coefficient_suffix_sum_bounds` (стр. 71)
- `suffix_capacity_bounds` (стр. 97)
- `suffix_capacity_pruning_is_sound` (стр. 125)
- `bounded_suffix_target_in_interval` (стр. 146)
- `bounded_suffix_signed_targets_in_interval` (стр. 165)
- `valid_completion_is_not_pruned` (стр. 194)
- `signed_valid_completion_is_not_pruned` (стр. 217)
- `outside_interval_has_no_bounded_completion` (стр. 247)
- `outside_interval_has_no_signed_completion` (стр. 269)
- `full_assignment_survives_prefix_pruning` (стр. 303)
- `no_valid_assignment_prefix_is_pruned` (стр. 328)
- `centered_coefficient_bounds` (стр. 354)
- `centered_coefficient_representation_complete` (стр. 366)
- `every_tuple_is_in_bounded_box` (стр. 399)
- `every_target_tuple_is_enumerated` (стр. 405)
- `finite_box_tuple_survives_prefix_pruning` (стр. 414)
- `every_signed_target_tuple_is_enumerated` (стр. 450)
- `finite_box_signed_tuple_survives_prefix_pruning` (стр. 463)
- `finite_sum_decomposes_over_partition` (стр. 491)
- `finite_box_assignment_survives_partition_pruning` (стр. 506)
- `finite_box_signed_assignment_survives_partition_pruning` (стр. 528)
- `decode_encode_centered_coefficient` (стр. 571)
- `decode_encode_centered_assignment` (стр. 591)
- `every_bounded_integer_target_tuple_is_enumerated` (стр. 603)

### Refinement-facing model of the Python recursion

- `python_suffix_capacity_table_head_eq_list_suffix_capacity` (стр. 650)
- `python_suffix_capacity_table_length` (стр. 665)
- `python_suffix_capacity_table_get_eq_drop` (стр. 675)
- `python_suffix_capacity_table_step` (стр. 701)
- `listSuffixCapacity_eq_sum_abs` (стр. 710)
- `signed_target_assignments_survive_partition_pruning` (стр. 743)
- `canReachSignedTarget_iff_not_both_outside` (стр. 780)
- `branchPartial_preserves_prefix_sum` (стр. 794)
- `python_range_coefficient_bounds` (стр. 803)
- `rejected_python_state_has_no_signed_completion` (стр. 811)

### Shard recombination theorem for virtual-cluster execution

- `target_filter_distributes_over_shards` (стр. 840)
- `partitioned_target_filter_recombines` (стр. 858)

### Arbitrary finite-shard recombination

- `target_filter_distributes_over_finite_shards` (стр. 881)
- `finite_shard_target_filter_recombines` (стр. 899)

### Composition of a finite family of pruning checks

- `signed_target_survives_finite_family_of_partitions` (стр. 924)

### Exact finite model of all-prefix interval pruning

- `prefix_suffix_coordinates_partition` (стр. 986)
- `all_prefix_pruning_equals_signed_target_assignments` (стр. 1004)

### Exact modular-residue pruning reference model

- `bounded_suffix_sum_residue_mem` (стр. 1094)
- `modular_residue_pruning_is_sound` (стр. 1107)

### Integer representation bridge for the Python coefficient and residue domains

- `zmod_intCast_canonical_representative` (стр. 1176)
- `suffix_residue_step_mem` (стр. 1183)

### Canonical-integer update bridge for the Python residue transition

- `zmod_intCast_add_canonical_representative` (стр. 1207)
- `suffix_residue_step_matches_python_remainder` (стр. 1217)

### Recursive suffix-residue DP against an explicit coefficient-list oracle

- `bounded_coefficient_lists_length` (стр. 1275)
- `suffix_residues_dp_eq_exhaustive` (стр. 1300)
- `multi_modular_signed_target_pruning_is_sound` (стр. 1364)
- `suffix_residue_dp_sum_mem` (стр. 1403)
- `multi_modular_signed_target_pruning_is_sound_for_dp` (стр. 1416)

### Reverse-filled suffix table model

- `suffix_residue_table_length` (стр. 1471)
- `suffix_residue_table_head_eq_dp` (стр. 1481)
- `suffix_residue_table_get_eq_dp_drop` (стр. 1497)

### Reverse-order fold model of the table-building loop

- `suffix_residue_table_reverse_fold_eq` (стр. 1540)

### Complete suffix-table to exhaustive-oracle correspondence

- `suffix_residue_table_get_eq_exhaustive_drop` (стр. 1571)
- `suffix_residue_reverse_fold_get_eq_exhaustive_drop` (стр. 1582)
- `suffix_residue_reverse_fold_mem_iff_exists_coefficients` (стр. 1592)

### Python's concrete nonnegative-integer residue representation

- `zmod_exhaustive_image_val_eq_python_suffix_residues` (стр. 1623)
- `suffix_residue_reverse_fold_get_eq_python_remainders` (стр. 1647)
- `common_divisor_dvd_bounded_suffix_sum` (стр. 1661)
- `common_divisor_signed_target_pruning_is_sound` (стр. 1675)
- `common_divisor_dvd_list_weighted_sum` (стр. 1704)
- `common_divisor_signed_target_pruning_is_sound_for_dp` (стр. 1730)

### Computed suffix GCD and the common-divisor hypothesis

- `list_weight_gcd_dvd_each` (стр. 1772)
- `list_weight_gcd_common_divisor` (стр. 1788)
- `computed_list_gcd_signed_target_pruning_is_sound` (стр. 1796)

### Full suffix-GCD table recurrence

- `python_suffix_gcd_table_head_eq_list_weight_gcd` (стр. 1832)
- `python_suffix_gcd_table_length` (стр. 1846)
- `python_suffix_gcd_table_get_eq_drop` (стр. 1858)
- `python_suffix_gcd_table_step` (стр. 1886)

### Exact divisibility specification of Python's suffix-GCD predicate

- `python_gcd_divisibility_check_iff_dvd` (стр. 1911)
- `python_gcd_signed_target_predicate_iff_dvd` (стр. 1939)
- `python_gcd_predicate_rejection_is_sound` (стр. 1980)

### Executable-order model of Python's viable-target checks

- `python_gcd_divisibility_check_bool_eq_true_iff` (стр. 2043)
- `python_viable_target_check_eq_true_iff` (стр. 2071)
- `python_viable_target_check_rejects_below_capacity` (стр. 2124)
- `python_viable_target_check_rejects_above_capacity` (стр. 2134)
- `python_viable_target_check_rejects_gcd` (стр. 2144)

### Adjacent-interval bridge for bounded signed-sum coverage

- `adjacent_integer_intervals_cover` (стр. 2183)

### Complete local union lemma

- `adjacent_integer_intervals_union` (стр. 2204)

### Coefficient-list decomposition for the coverage induction

- `bounded_coefficient_lists_cons_decomposition` (стр. 2230)

### Consecutive coefficient-center coverage

- `exists_bounded_coefficient_interval` (стр. 2259)

### One-step extension of a covered bounded signed-sum set

- `bounded_signed_sum_cons_extension` (стр. 2325)

### Recursive admissibility and full coverage for a normalized ordered list

- `bounded_coefficient_lists_cons_intro` (стр. 2359)
- `bounded_signed_sum_coverage_of_admissible` (стр. 2394)
- `listWeightedSum_append_singleton` (стр. 2442)
- `listWeightedSum_reverse` (стр. 2462)
- `listWeightedSum_add_constant_shift` (стр. 2496)
- `bounded_coefficient_lists_mem_bounds` (стр. 2519)
- `bounded_coefficient_lists_shifted_mem_bounds` (стр. 2558)
- `bounded_digit_lists_eq_shifted` (стр. 2584)
- `listWeightedSum_map_add_constant` (стр. 2658)
- `bounded_signed_coverage_iff_digit_coverage` (стр. 2670)
- `bounded_digit_lists_mem_bounds` (стр. 2733)
- `bounded_digit_lists_length` (стр. 2750)
- `listWeightedSum_append` (стр. 2761)
- `bounded_coefficient_lists_iff_length_and_bounds` (стр. 2790)
- `bounded_coefficient_lists_reverse_iff` (стр. 2854)
- `listWeightedSum_digit_capacity` (стр. 2874)

### Bridge from ascending weights to the recursive coverage invariant

- `ascendingNoGap_append_singleton` (стр. 2938)
- `ascendingNoGap_to_admissible` (стр. 2970)

### Scaling witnesses across a common positive factor

- `boundedCoefficientLists_scale_weights` (стр. 3021)
- `listWeightedSum_scale_weights` (стр. 3031)
- `bounded_signed_sum_coverage_scale_weights` (стр. 3051)

### End-to-end coverage transport from ascending normalized weights

- `bounded_signed_sum_coverage_of_scaled_ascending` (стр. 3076)

### GCD factorization interface for the end-to-end coverage theorem

- `bounded_signed_sum_coverage_of_factorization` (стр. 3110)

### Automatic quotient normalization by the computed list GCD

- `list_weight_gcd_quotient_factorization` (стр. 3142)
- `list_weight_gcd_pos_of_all_pos` (стр. 3176)
- `gcdNormalizedWeights_pos_of_all_pos` (стр. 3193)

### End-to-end theorem using the computed list GCD

- `bounded_signed_sum_coverage_of_computed_gcd` (стр. 3241)

### Arithmetic transport of a no-gap inequality through GCD normalization

- `quotient_preserves_no_gap_inequality` (стр. 3277)

### Recursive source condition with the actual GCD allowance

- `list_sum_map_mul` (стр. 3316)
- `ascendingGcdNoGap_to_ascendingNoGap` (стр. 3328)
- `quotient_preserves_le` (стр. 3373)
- `gcdNormalizedWeights_pairwise_le` (стр. 3392)

### End-to-end theorem from the original ascending GCD gap conditions

- `ascendingGcdNoGap_of_gapBounds` (стр. 3481)
- `bounded_signed_sum_coverage_of_ascending_gcd_conditions` (стр. 3522)

### Soundness of the bounded signed-sum representation

- `bounded_signed_sum_interval` (стр. 3579)
- `bounded_signed_sum_gcd_dvd` (стр. 3618)
- `bounded_coefficient_list_suffix_capacity` (стр. 3632)
- `python_viable_target_of_bounded_completion` (стр. 3664)
- `python_viable_candidates_mem_iff` (стр. 3716)
- `python_viable_candidates_executable_eq_spec` (стр. 3737)
- `python_viable_candidate_rejection_has_no_completion` (стр. 3770)
- `python_viable_candidates_sublist` (стр. 3793)
- `python_viable_candidates_preserve_bounded_completion` (стр. 3807)
- `python_viable_candidates_executable_preserve_bounded_completion` (стр. 3825)
- `bounded_signed_sum_sound` (стр. 3845)
- `bounded_signed_sum_coverage_iff_normalized_interval` (стр. 3878)
- `bounded_signed_sum_exact_characterization` (стр. 3958)
- `listWeightedSum_ge_head_of_exists_pos` (стр. 4135)
- `listWeightedSum_first_missing_of_gap` (стр. 4197)
- `bounded_signed_coverage_forces_no_gap_at_split` (стр. 4261)
- `bounded_signed_coverage_implies_ascending_gap_aux` (стр. 4445)
- `bounded_signed_coverage_implies_ascending_gap` (стр. 4519)
- `ascending_gap_implies_bounded_signed_coverage` (стр. 4546)
- `bounded_signed_coverage_iff_ascending_gap` (стр. 4609)

### Explicit-stack structural transition model

- `advance_dfs_cursor_preserves_stack_path` (стр. 4678)
- `push_dfs_child_preserves_stack_path` (стр. 4691)
- `pop_dfs_child_restores_parent_path` (стр. 4705)

### Enriched explicit-stack frame model

- `dfsWeightedPrefixSum_append_one` (стр. 4741)
- `dfs_weighted_child_partial_sum_incremental` (стр. 4779)
- `advance_dfs_refinement_cursor_preserves` (стр. 4834)
- `push_dfs_refinement_child_preserves` (стр. 4850)
- `pop_dfs_refinement_child_restores` (стр. 4866)

### Operational transition skeleton matching the Python DFS representation

- `python_push_matches_lean_cons` (стр. 4907)
- `python_pop_matches_lean_tail` (стр. 4914)
- `operational_root_pop_clears_state` (стр. 4961)
- `dfs_root_exhaustion_clears_state` (стр. 4990)
- `advanceOperationalFrames_length` (стр. 5002)
- `operational_advance_preserves_shape` (стр. 5007)
- `operational_push_child_preserves_shape` (стр. 5017)
- `operational_pop_child_preserves_shape` (стр. 5035)

### Exact coefficient-cursor exhaustion

- `dfs_cursor_exhaustion_exact` (стр. 5084)
- `dfs_cursor_advance_bounds` (стр. 5091)

### Operational frame refinement: index, weighted prefix, and stable candidates

- `python_stable_candidate_filter_spec` (стр. 5125)
- `operational_child_frame_matches_extended_prefix` (стр. 5137)
- `operational_push_keeps_advanced_parent` (стр. 5163)

### Reverse-fold refinement for Python suffix capacity and GCD tables

- `python_suffix_capacity_reverse_fold_eq` (стр. 5196)
- `python_suffix_capacity_reverse_fold_get_eq_drop` (стр. 5217)
- `python_suffix_gcd_reverse_fold_eq` (стр. 5233)
- `python_suffix_gcd_reverse_fold_get_eq_drop` (стр. 5253)

### Indexed-write contract for the Python suffix-capacity loop

- `python_suffix_capacity_indexed_write_target` (стр. 5279)
- `python_suffix_capacity_indexed_write_other` (стр. 5286)
- `python_suffix_capacity_indexed_write_computes_prepend` (стр. 5297)

### Generalized indexed suffix-table step contracts

- `python_suffix_capacity_indexed_write_computes_prepend_suffix` (стр. 5316)
- `python_suffix_gcd_indexed_write_computes_prepend_suffix` (стр. 5324)
- `python_suffix_gcd_indexed_write_target` (стр. 5337)
- `python_suffix_gcd_indexed_write_other` (стр. 5344)
- `python_suffix_capacity_indexed_write_length` (стр. 5351)
- `python_suffix_gcd_indexed_write_length` (стр. 5358)

### Exact zero-table initialization used by the Python suffix loops

- `python_suffix_capacity_initial_table_length` (стр. 5384)
- `python_suffix_capacity_initial_table_get` (стр. 5389)
- `python_suffix_capacity_initial_table_terminal` (стр. 5395)
- `python_suffix_gcd_initial_table_length` (стр. 5402)
- `python_suffix_gcd_initial_table_get` (стр. 5407)
- `python_suffix_gcd_initial_table_terminal` (стр. 5413)

### Descending-loop state characterization: exact suffix/prefix split

- `list_replicate_append_set_last` (стр. 5433)
- `list_replicate_append_singleton_eq_cons` (стр. 5456)
- `python_suffix_capacity_loop_state_initial` (стр. 5467)
- `python_suffix_gcd_loop_state_initial` (стр. 5476)
- `python_suffix_capacity_loop_state_terminal` (стр. 5485)
- `python_suffix_gcd_loop_state_terminal` (стр. 5493)
- `python_suffix_capacity_loop_state_step` (стр. 5500)
- `python_suffix_gcd_loop_state_step` (стр. 5513)
- `python_suffix_capacity_loop_state_set_step` (стр. 5529)
- `python_suffix_gcd_loop_state_set_step` (стр. 5549)

### Right-neighbor lookup bridge for the descending suffix loops

- `python_suffix_capacity_loop_state_right_neighbor` (стр. 5578)
- `python_suffix_gcd_loop_state_right_neighbor` (стр. 5586)

### Totality of the concrete right-neighbor reads

- `python_suffix_capacity_loop_state_right_neighbor_read` (стр. 5604)
- `python_suffix_gcd_loop_state_right_neighbor_read` (стр. 5619)

### Read-compute-write transition using the actual right-neighbor lookup

- `python_suffix_capacity_loop_state_indexed_iteration` (стр. 5647)
- `python_suffix_gcd_loop_state_indexed_iteration` (стр. 5662)

### Indexed mutable-state contract for the suffix-residue table

- `python_suffix_residue_loop_state_initial` (стр. 5694)
- `python_suffix_residue_loop_state_terminal` (стр. 5701)
- `python_suffix_residue_loop_state_set_step` (стр. 5709)
- `python_suffix_residue_loop_state_right_neighbor` (стр. 5729)
- `python_suffix_residue_loop_state_right_neighbor_read` (стр. 5737)
- `python_suffix_residue_loop_state_indexed_iteration` (стр. 5752)

### A1 — unified operational DFS state invariant

- `operational_frames_candidate_mem_initial` (стр. 5834)
- `python_viable_candidate_rejection_executable_has_no_completion` (стр. 5890)
- `list_filter_eq_of_pointwise_eq` (стр. 5956)
- `initial_state_invariant` (стр. 5975)
- `list_drop_cursor_eq_cons_drop_succ` (стр. 6055)
- `python_suffix_capacity_loop_state_indexed_iteration_of_cursor` (стр. 6084)
- `python_suffix_gcd_loop_state_indexed_iteration_of_cursor` (стр. 6097)
- `python_suffix_residue_loop_state_indexed_iteration_of_cursor` (стр. 6110)

### Loop-wide induction for the indexed suffix-capacity builder

- `python_suffix_capacity_indexed_run_eq_loop_state` (стр. 6155)
- `python_suffix_capacity_indexed_run_complete` (стр. 6183)

### Loop-wide induction for the indexed suffix-GCD builder

- `python_suffix_gcd_indexed_run_eq_loop_state` (стр. 6218)
- `python_suffix_gcd_indexed_run_complete` (стр. 6246)

### Loop-wide induction for the indexed suffix-residue builder

- `python_suffix_residue_indexed_run_eq_loop_state` (стр. 6278)
- `python_suffix_residue_indexed_run_complete` (стр. 6306)

### Synchronized contract for all three suffix tables

- `python_suffix_tables_indexed_run_eq_loop_state` (стр. 6333)
- `python_suffix_tables_indexed_run_complete` (стр. 6348)

### Synchronized suffix-table lookup contract

- `python_suffix_tables_get_eq_viability_components` (стр. 6372)
- `list_take_succ_eq_append_of_getElem` (стр. 6468)
- `operational_terminal_success_sound` (стр. 6508)
- `operational_frames_match_path_top_cursor_irrel` (стр. 6559)
- `operational_frames_parent_cursor_advanced_top_cursor_irrel` (стр. 6569)
- `operational_frames_candidate_provenance_top_cursor_irrel` (стр. 6578)
- `operational_frames_pruning_sound_top_cursor_irrel` (стр. 6589)
- `list_eq_prefix_of_append_singleton_eq` (стр. 6600)
- `operational_push_child_preserves_parent_cursor_advanced` (стр. 6610)
- `dfs_terminal_success_target_is_signed` (стр. 6683)
- `dfs_terminal_success_sound` (стр. 6721)
- `dfs_step_preserves_invariant` (стр. 6776)
- `dfs_reachable_preserves_invariant` (стр. 7048)
- `dfs_reachable_from_initial_invariant` (стр. 7060)
- `dfs_step_preserves_frame_index_bound` (стр. 7090)
- `dfs_initial_state_frame_index_bound` (стр. 7137)
- `dfs_reachable_preserves_frame_index_bound` (стр. 7154)
- `dfs_reachable_from_initial_invariant_with_index_bound` (стр. 7177)
- `python_viable_terminal_candidate_eq_partial` (стр. 7204)
- `dfs_reachable_terminal_end_to_end` (стр. 7227)
- `dfs_live_state_has_next_event` (стр. 7301)
- `dfs_step_exclusive_terminal` (стр. 7408)
- `dfs_step_exclusive_root_exhaustion` (стр. 7458)
- `dfs_terminal_exclusive_root_exhaustion` (стр. 7491)
- `dfs_live_event_categories_pairwise_disjoint` (стр. 7508)
- `dfs_step_frame_delta` (стр. 7554)
- `dfs_live_state_has_exact_next_event` (стр. 7575)
- `dfs_forward_pop_events_exclusive` (стр. 7597)
- `dfs_live_exact_event_groups_pairwise_disjoint` (стр. 7634)
- `dfsFrameWork_exhausted` (стр. 7693)
- `dfsFrameWork_cursor_decomposition` (стр. 7700)
- `dfsFrameRank_cursor_decomposition` (стр. 7752)
- `dfsFrameRank_after_advance` (стр. 7783)
- `dfsFrameRank_child_initial` (стр. 7793)
- `dfsFrameRank_exhausted` (стр. 7806)
- `dfsStateWork_advance_head_decreases` (стр. 7834)
- `dfsStateWork_push_child_head_decreases` (стр. 7854)
- `dfsStateWork_pop_child_head_decreases` (стр. 7877)
- `dfsStateWork_root_exhaustion_decreases` (стр. 7905)
- `dfsStateWork_strictly_decreases_on_step` (стр. 7930)
- `dfs_progress_decreases` (стр. 8000)
- `dfs_progress_wellFounded` (стр. 8010)
- `dfs_reachable_prepend` (стр. 8018)
- `dfs_step_keeps_live` (стр. 8027)
- `dfs_execution_terminates` (стр. 8043)

### Explicit operational machine for Python's suffix-capacity loop

- `python_suffix_capacity_machine_initial_matches` (стр. 8122)
- `python_suffix_capacity_machine_step_matches` (стр. 8167)
- `python_suffix_capacity_machine_step_next` (стр. 8215)

### Complete finite execution of the explicit suffix-capacity machine

- `python_suffix_capacity_machine_run_next_zero` (стр. 8243)
- `python_suffix_capacity_machine_run_matches` (стр. 8262)
- `python_suffix_capacity_machine_run_parameters` (стр. 8281)
- `python_suffix_capacity_machine_complete` (стр. 8296)

### Source-level loop bridge for Python `_suffix_capacity`

- `python_suffix_capacity_source_range_first` (стр. 8346)
- `python_suffix_capacity_source_range_index_bound` (стр. 8351)
- `python_suffix_capacity_source_range_descends` (стр. 8359)
- `python_suffix_capacity_source_range_covers` (стр. 8368)
- `python_suffix_capacity_source_indexed_step` (стр. 8395)
- `python_suffix_capacity_machine_run_matches_any` (стр. 8406)
- `python_suffix_capacity_machine_run_next_subtract` (стр. 8423)
- `python_suffix_capacity_source_loop_refines_lean` (стр. 8445)
- `python_suffix_capacity_source_range_injective` (стр. 8480)
- `python_suffix_capacity_source_table_length` (стр. 8492)
- `python_suffix_capacity_source_right_read_in_bounds` (стр. 8514)
- `python_suffix_capacity_source_write_uses_direct_right_read` (стр. 8529)
- `python_suffix_capacity_source_loop_final_refinement` (стр. 8563)
- `python_suffix_capacity_source_empty_input` (стр. 8582)

### Explicit source-state semantics for Python `_suffix_capacity`

- `python_suffix_capacity_source_initial_state` (стр. 8647)
- `python_suffix_capacity_source_state_at_step` (стр. 8659)
- `python_suffix_capacity_source_step_deterministic` (стр. 8670)
- `python_suffix_capacity_source_step_decreases_remaining` (стр. 8683)
- `python_suffix_capacity_source_state_at_table_length` (стр. 8693)
- `python_suffix_capacity_source_state_at_refines_machine` (стр. 8703)
- `python_suffix_capacity_source_state_at_terminal` (стр. 8714)
- `python_suffix_capacity_source_terminal_has_no_step` (стр. 8725)

### Exact mathematical meaning of suffix capacity

- `capacity_attaining_coefficients_mem` (стр. 8761)
- `list_weighted_sum_capacity_attaining_coefficients` (стр. 8779)
- `list_suffix_capacity_nonneg` (стр. 8799)
- `list_suffix_capacity_is_exact_maximum` (стр. 8814)

### Transition relation and ranking function for the operational machine

- `python_suffix_capacity_machine_transition_deterministic` (стр. 8847)
- `python_suffix_capacity_machine_transition_decreases` (стр. 8860)
- `python_suffix_capacity_machine_terminal_has_no_step` (стр. 8869)

### Mathematical consequences of exact suffix capacity

- `list_suffix_capacity_mono_radius` (стр. 8885)
- `list_suffix_capacity_cons_ge_tail` (стр. 8901)
- `list_suffix_capacity_cons_gt_tail` (стр. 8912)
- `list_suffix_capacity_zero_radius` (стр. 8925)
- `list_suffix_capacity_zero_head` (стр. 8936)
- `list_suffix_capacity_append` (стр. 8944)
- `python_suffix_capacity_machine_progress_wellFounded` (стр. 8967)

### DFS coefficient-cursor history

- `dfs_initial_state_cursor_history` (стр. 9005)
- `dfs_step_preserves_cursor_history` (стр. 9019)
- `dfs_reachable_preserves_cursor_history` (стр. 9076)
- `dfs_reachable_from_initial_cursor_history` (стр. 9089)
- `dfs_cursor_history_implies_cursor_bounds` (стр. 9102)

### DFS cursor coverage — every earlier coefficient is accounted for

- `dfs_frame_cursor_history_exhausted_attempt_count` (стр. 9127)
- `dfs_frame_cursor_history_covers_prior_coefficients` (стр. 9140)
- `dfs_reachable_from_initial_cursor_covers_prior_coefficients` (стр. 9170)
- `dfs_frame_cursor_history_prior_coefficient_position_unique` (стр. 9195)
- `dfs_reachable_live_state_has_result_step` (стр. 9325)
- `dfs_reachable_lifts_to_result_reachable` (стр. 9378)
- `dfs_nonempty_result_execution_terminates` (стр. 9395)
- `dfs_nonempty_initial_result_state_cases` (стр. 9447)
- `dfs_nonempty_initial_result_terminates` (стр. 9460)
- `python_viable_target_empty_weights_iff` (стр. 9501)
- `python_viable_candidates_empty_weights_exact` (стр. 9517)
- `dfs_empty_weights_result_terminates` (стр. 9565)
- `dfs_empty_weights_exhaustion_matches_python_filter` (стр. 9583)
- `python_empty_weights_initial_stack_is_empty` (стр. 9649)
- `python_initial_state_refines_lean` (стр. 9656)
- `python_initial_state_invariant` (стр. 9676)
- `python_dfs_cursor_bound_of_lean_invariant` (стр. 9701)
- `python_dfs_step_refines_lean` (стр. 9820)
- `python_dfs_reachable_preserves_lean_invariant` (стр. 9876)
- `python_dfs_reachable_refines_lean` (стр. 9896)
- `python_terminal_success_refines_lean` (стр. 9915)
- `python_root_exhaustion_refines_lean` (стр. 9932)

### T9: proof-carrying finite Python DFS traces

- `python_dfs_list_trace_to_reachable` (стр. 9979)
- `python_dfs_trace_certificate_reachable` (стр. 10009)
- `python_dfs_trace_certificate_lean_reachable` (стр. 10019)
- `python_dfs_trace_certificate_terminal_refines_lean` (стр. 10032)
- `pythonDFSLastTwo_complete` (стр. 10088)
- `pythonDFSRecognizePop_sound` (стр. 10128)
- `pythonDFSRecognizePop_complete` (стр. 10148)



---
**Итог аудита:** в Lean-модуле уже накоплен значительный набор машинно-проверенных результатов о bounded signed sums, pruning, GCD/residue tables, структурных DFS-инвариантах, конечном завершении абстрактной машины и условном Python-trace refinement. Самый важный недостающий результат — полнота DFS при наличии witness и доказательство, что трасса реального Python execution действительно порождает Lean proof object, а не только наблюдённые данные.
