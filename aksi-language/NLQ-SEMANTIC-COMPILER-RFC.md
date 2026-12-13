# AKSI QIC — Natural-Language Mathematical and Quantum Compiler RFC 0.1

**Status:** architecture proposal; not implemented  
**Target:** AKSI Q compiler and Proof Engine  
**Design rule:** language models may propose interpretations, but only typed, validated IR may execute.

## 1. Purpose and terminology

QIC means **Quantum-Intelligence Compiler**. It is not a claim that the system is a quantum computer, a new physical theory, AGI, or a proven advantage over established systems.

The intended system converts a human request into an explicit mathematical task, checks its meaning and assumptions, compiles the accepted representation into AKSI Q typed IR, executes only a supported subset, and emits a replayable evidence receipt.

“Intelligence” here means an engineered loop of interpretation, formalization, planning, execution, counterexample search, evaluation, and revision. It does not imply consciousness or general intelligence.

## 2. Architectural relationship to existing AKSI Q

This RFC extends the existing compiler foundation; it does not create a parallel programming language.

Existing pipeline (prototype):
`.aksi source -> lexer -> parser -> AST -> resolver/type/effect analysis -> AKSI-Q-TIR/0.2 -> bounded evaluator`

Proposed pipeline:
`human text -> candidate intent frames -> Semantic IR (SIR) -> mathematical obligations -> AKSI-Q AST/TIR or AKSI-QIR -> bounded backend -> Proof Receipt`

The current parser, resolver, typechecker, TIR schema, and bounded TIR evaluator remain authoritative for the language features they actually support. SIR and QIR are new, separately versioned intermediate representations. No source feature is claimed executable until a backend and conformance tests exist.

## 3. Five-stage interpretation contract

### Stage A — text and source anchoring

Input may be Russian or English prose, a formula, or AKSI Q source. Preserve the exact original text and character spans. Normalize Unicode only in a reversible, documented representation; never silently change minus signs, decimal separators, variable names, units, or quantifiers.

Output:
- original text and content hash;
- detected language and input mode;
- token candidates with source spans;
- parse diagnostics.

### Stage B — candidate meaning, not executable code

A deterministic grammar handles explicitly supported mathematical phrases. An optional language model may propose candidate parses for free-form language, but it is an untrusted proposer.

Each candidate contains:
- entities and variables;
- quantifiers and scopes;
- predicates and relations;
- domains and types;
- units and coordinate systems;
- assumptions and constraints;
- requested operation or theorem goal;
- source spans and unresolved ambiguities.

Candidate confidence is advisory only. It never substitutes for type checking, proof, or user confirmation. If two materially different interpretations remain, return `NEEDS_CLARIFICATION`; do not guess.

### Stage C — Semantic Intermediate Representation (SIR)

Initial schema: `AKSI-SIR/0.1`.

Core node kinds:
- `Symbol(name, declared_type, source_span)`
- `Domain(symbol, set_or_type)`
- `Quantifier(kind, bound_symbols, body)`, where kind is `forall` or `exists`
- `Predicate(name, arguments)`
- `Relation(operator, left, right)`
- `Arithmetic(operator, operands)`
- `Unit(value, unit_id, dimension_vector)`
- `Assumption(statement, provenance)`
- `Claim(statement, quantifier_scope)`
- `Goal(kind, target)`

Every SIR node must carry a stable identifier and source provenance. Every implicit assumption must be recorded with provenance `user_explicit`, `language_rule`, or `unresolved`. An unresolved assumption blocks theorem classification.

SIR is a meaning representation, not a proof object and not directly executable code.

### Stage D — mathematical typing and obligation generation

The math checker verifies:
- symbol declaration and scope;
- compatible domains and types;
- valid operator signatures;
- dimensional consistency for physical quantities;
- quantifier binding and variable capture;
- preconditions for partial operations (division, logarithms, matrix inverse, etc.);
- exact versus approximate numeric mode.

It then creates explicit proof obligations and a backend plan. Unsupported constructs return a typed diagnostic and `UNVERIFIED`, not a fabricated answer.

### Stage E — lowering, execution, and evidence

Only accepted SIR may be lowered:
- supported classical expressions -> AKSI Q AST/TIR;
- supported quantum circuits -> AKSI-QIR;
- theorem goals -> a proof-checker adapter when one is integrated;
- bounded search tasks -> counterexample harness.

The backend emits outputs, resource usage, method/version, assumptions, and limitations. The receipt is cryptographically tamper-evident where configured, but a signature or hash never proves the mathematical claim.

## 4. Mathematical execution profile

The first useful profile should be deliberately narrow and exact.

### 4.1 Numeric tower

1. `Int`: arbitrary-precision integer in the reference implementation, with explicit resource limits.
2. `Rational`: normalized numerator/denominator; denominator positive and non-zero.
3. `Decimal`: fixed precision with declared rounding mode.
4. `RealApprox`: approximate value with precision and error-bound metadata.
5. `Complex`: exact rational components initially; approximate complex arithmetic only with declared precision.

Implicit conversion from exact to approximate is forbidden. A result derived from floating point is never silently upgraded to an exact result.

### 4.2 First supported operations

- integer and rational arithmetic;
- comparisons and Boolean logic;
- polynomial construction and normalization over integers/rationals;
- finite sums/products over explicitly finite ranges;
- vectors and matrices over exact rational/complex fields where feasible;
- dimensional quantities using a fixed unit registry.

No general symbolic algebra, calculus, theorem proving, or arbitrary real-number decision procedure is claimed in v0.1.

### 4.3 Result classes

Every run receives exactly one primary status:
- `FORMAL_PROOF`: accepted proof term from a named trusted kernel and explicit assumptions;
- `COMPUTATIONAL_VERIFICATION`: deterministic computation reproduced independently;
- `FINITE_TESTING`: exhaustive or sampled tests over a declared finite set (say which);
- `COUNTEREXAMPLE_FOUND`: a concrete witness falsifies the claim;
- `HEURISTIC_SUPPORT`: numerical or heuristic evidence only;
- `UNVERIFIED`: unsupported, ambiguous, or insufficient evidence.

A passing test suite is not a theorem proof. Numerical agreement is not exact equality. A finite search cannot prove an unbounded universal statement unless a separately justified reduction theorem is supplied and checked.

## 5. Quantum profile — explicit simulation boundary

Initial quantum representation: `AKSI-QIR/0.1`.

A circuit module contains:
- qubit count and named registers;
- ordered gate operations with typed targets;
- parameters with declared numeric domain;
- measurement declarations and classical output slots;
- simulator profile, seed, and resource limits.

Initial gates: `I, X, Y, Z, H, S, T, CNOT, CZ, SWAP, RX, RY, RZ` subject to a tested implementation. Gate arity, target uniqueness, control/target disjointness, parameter units, and circuit dimensions must be validated.

The reference simulator uses a state vector of dimension (2^n). Memory and runtime grow exponentially in qubit count; the simulator must enforce conservative limits before allocation. The initial prototype must expose its maximum qubit count and measured memory/time, rather than hiding limits.

Required invariants:
- normalized state within a documented floating-point tolerance;
- unitary gate transforms preserve norm within tolerance;
- measurement probabilities are non-negative and sum to one within tolerance;
- seeded sampling is reproducible;
- circuit serialization round-trips;
- invalid gate operands fail closed.

The initial QIR backend is a **classical state-vector simulator**. It is not quantum hardware, does not demonstrate quantum advantage, and does not provide post-quantum cryptographic security. Hardware execution is a later optional adapter requiring device-specific validation.

## 6. Classical-versus-quantum planner

The planner must not route a task to a quantum simulator merely because the user says “quantum”.

For each task it records:
- mathematical problem class;
- input size and representation;
- available classical algorithm and complexity baseline;
- candidate quantum algorithm, assumptions, and oracle model if applicable;
- simulated resource estimate;
- backend availability;
- evidence class.

If no valid quantum algorithm is known for the formalized task, the planner selects a classical method or returns `NO_SUPPORTED_QUANTUM_METHOD`. It must not infer speedup from circuit execution time in a state-vector simulator.

## 7. Worked examples and expected classifications

### Example A — exact natural-language arithmetic

Input: “Сложи одну треть и одну шестую.”

Expected SIR: rational addition with explicit constants (1/3) and (1/6).

Expected exact output: (1/2).

Classification: `COMPUTATIONAL_VERIFICATION` for the executed exact arithmetic operation, not a new theorem.

### Example B — ambiguous theorem

Input: “Докажи, что сумма всегда больше нуля.”

Missing: domain, summation bounds, summand constraints, and meaning of “always”.

Expected output: `NEEDS_CLARIFICATION`; no executable claim is generated.

### Example C — bounded counterexample

Input: “Для всех целых n, n² > n.”

A bounded search can find (n=0) or (n=1) as counterexamples, depending on the exact inequality and integer domain. The engine must return the actual witness and show substitution. Classification: `COUNTEREXAMPLE_FOUND`. It must not present a finite search as proof of the universal statement; one valid counterexample is sufficient to disprove it.

### Example D — quantum circuit simulation

Input: “Подготовь один кубит в суперпозиции и измерь его.”

Expected circuit: initialize (|0angle), apply Hadamard, measure in computational basis. In the ideal model, probabilities are (P(0)=P(1)=1/2). A seeded classical simulator can reproduce a sample sequence. Classification: `COMPUTATIONAL_VERIFICATION` of the simulator implementation and `HEURISTIC_SUPPORT`/simulation evidence for sampled outcomes, not a physical quantum experiment.

## 8. Proof-checker strategy

Do not write a large untrusted “proof checker” inside the language model.

The first formal proof adapter should target one established kernel and a deliberately narrow fragment. A Lean 4 adapter is a candidate, subject to a pinned compiler/kernel version and reproducible offline CI. Generated proof source is untrusted until the kernel accepts the elaborated proof term. The receipt records the exact source, assumptions, kernel version, command, and output.

If the proof checker is unavailable, the result must remain computational or unverified. Python/SymPy simplification, model explanation, or symbolic rewriting alone is not a formal proof unless a trusted checker validates the result under the declared assumptions.

## 9. Safety and resource model

- No `eval`, `Function`, dynamic source execution, or untrusted proof payload execution.
- Explicit budgets for input length, AST/SIR nodes, recursion, integer bit length, matrix dimensions, circuit qubits, search cardinality, time, memory, and output bytes.
- Pure mathematical core by default; host I/O requires explicit capabilities.
- Deterministic mode fixes seeds and excludes wall-clock values from semantic output.
- Cancellation and resource exhaustion produce structured failures, not partial success.
- Parser and semantic fuzzing; malformed nested inputs must not crash the host process.
- All source-to-IR mappings retain source spans.

## 10. Implementation sequence and exit criteria

### QIC-0 — specification and test corpus
Freeze SIR/QIR schemas, a constrained Russian/English grammar, ambiguity policy, and golden fixtures. No model dependency required.

### QIC-1 — deterministic text-to-SIR parser
Implement a small grammar for arithmetic, equations, inequalities, finite sums, variable declarations, quantifiers, and units. Reject unsupported prose. Exit: golden parse fixtures and negative/ambiguity fixtures pass.

### QIC-2 — exact math core and TIR lowering
Implement integer/rational operations, polynomial normalization, dimensional checks, and lowering for the supported subset. Exit: Python and browser conformance fixtures agree on canonical outputs.

### QIC-3 — counterexample harness and receipts
Implement bounded finite-domain enumeration with replayable witness artifacts. Exit: known true/false fixtures and tamper tests pass; search completeness is explicit.

### QIC-4 — quantum IR and simulator
Implement validated gate IR, bounded state-vector simulation, deterministic seeded measurement, and invariants. Exit: reference circuits pass analytic expected-state/probability tests; documented limits enforced.

### QIC-5 — formal proof adapter
Integrate one pinned proof kernel for a narrow fragment. Exit: positive and negative proof fixtures, clean offline CI, and independently replayable artifacts.

### QIC-6 — natural-language proposer integration
Only after deterministic SIR exists, optionally connect a model as a candidate parser. Exit: model outputs cannot bypass type checking, ambiguity gates, resource limits, or proof verification; adversarial prompt tests cannot cause arbitrary execution.

## 11. Benchmark and scientific-claim policy

Publish a fixed benchmark with:
- source text and gold SIR;
- ambiguous/underspecified negative examples;
- exact expected results;
- false claims with counterexamples;
- quantum circuits with analytically known outcomes;
- unsupported cases that must be refused.

Report parse accuracy, ambiguity detection, type-check acceptance/rejection, exact arithmetic correctness, counterexample recall on the fixed set, simulator fidelity against analytic fixtures, runtime, memory, and false-positive rate separately.

Do not report a single “intelligence score” as evidence. Do not claim a new theorem, new quantum algorithm, quantum advantage, AGI, or cryptographic security without a separate, independently reviewed result.

## 12. Current status and explicit non-claims

At RFC creation:
- AKSI Q has an existing parser, resolver, conservative type/effect analysis, typed structural TIR prototype, and bounded Python TIR evaluator for a subset.
- Existing quantum functionality is classical state-vector simulation.
- This RFC does not implement SIR, QIR, a natural-language compiler, a proof kernel, or hardware execution.
- No new mathematical theorem, quantum algorithm, quantum advantage, or general intelligence result is claimed.

The next engineering task is QIC-0: schema definitions and a golden conformance corpus. Implementation begins only after the accepted SIR/QIR semantics are testable.
