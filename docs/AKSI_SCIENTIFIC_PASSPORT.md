# AKSI Scientific Passport

**Version:** 1.2  
**Snapshot date:** 2026-12-31 (T17 exact-mainline update)  
**Status:** public scientific + technical atlas; living document  
**Canonical repository:** https://github.com/MILANA808/milana808.github.io  
**Public product:** https://milana808.github.io/  
**Research diary:** https://milana808.github.io/diary/  
**Evidence log:** [AKSI_PROOF_LOG.md](../AKSI_PROOF_LOG.md)

> This passport distinguishes implemented product surfaces, formally proved statements, finite experimental observations, and open research claims. A feature's presence in the repository is not evidence that every route, integration, deployment, or use case has been independently validated.

## 1. Executive summary

AKSI is an evolving, browser-first research and software platform. Its most defensible research contribution today is an engineering workflow that combines:

1. deterministic and exact-arithmetic discovery procedures for bounded mathematical structures;
2. independent experimental checks and negative controls;
3. Lean 4 formalization of selected invariants and finite certificates;
4. CI records tied to specific source commits;
5. a public evidence diary that records results, failures, scope, and unresolved limitations.

The current evidence supports selected formal theorems and bounded reproducible experiments. It does **not** establish universal autonomous scientific discovery, general mathematical novelty, AGI, consciousness, quantum advantage, or superiority over established tools.

## 2. What AKSI is — and is not

### Intended system cycle

`intent → plan → hypothesis → experiment → observation → evidence → verification → receipt → next action`

This is the architectural target. Individual components and workflows implement parts of this cycle; the entire cycle is not proven to be universally integrated for every task.

### Product positioning

- A native-first browser workspace with local knowledge, deterministic utilities, research surfaces, and optional integrations.
- A set of separate engines and labs, not one monolithic verified reasoning engine.
- Optional model/runtime integrations are not prerequisites for the bounded mathematical results described below.
- A public evidence and proof trail where claims should be traceable to code, test output, commit SHA, and explicit assumptions.

### Explicit non-claims

AKSI is not claimed to be AGI, conscious, a universally correct reasoner, a quantum computer, or a system that has independently solved an open scientific problem. Hashes and signatures establish integrity/provenance of recorded bytes, not truth of the recorded claim.

## 3. Research results and proof status

### 3.1 DFS operational invariant — T10.3/T11/T12

**Formal result:** within the explicitly defined Lean relation `PythonDFSStep`, the operational invariant is preserved by ADVANCE, PUSH, and non-root POP. Additional theorems transport the invariant over finite reachable traces starting from the validated initializer.

**Verified evidence:** the proof chain was integrated into main through PR #539. The diary and proof log record exact-SHA builds, LeanChecker, axiom audit, placeholder scan, and associated regression workflows.

**Scope limits:**
- The theorem is about the formal transition relation and stated hypotheses.
- It is not a universal equivalence theorem for every CPython execution.
- The runtime trace exporter does not automatically construct all Lean transition proofs.
- Terminal success and root exhaustion are not constructors of the one-step relation covered by the preservation theorem.
- It does not prove DFS completeness, first-witness correctness, or that any particular pruning rule is sound.

Evidence: [proof log — T10.3/T11/T12 and mainline integration](../AKSI_PROOF_LOG.md).

### 3.2 Petri-net weighted conservation — T14

**Formal result:** for an arbitrary finite place type, integer weight vector, initial marking, and finite list of transition deltas, if every delta in that list has zero weighted total, applying the sequence preserves the weighted marking total.

The generic Lean declarations are `AksiPetriNet.one_step_conservation` and `AksiPetriNet.sequence_conservation`.

**Scope limits:** the theorem is conditional on the weighted-zero premise for every transition. It does not prove that an arbitrary supplied Petri net satisfies that premise, nor does it establish a new result in Petri-net theory.

Evidence: [PetriNetInvariant.lean](../research/lattice-lab/formal/PetriNetInvariant.lean), [T14 proof log](../AKSI_PROOF_LOG.md).

### 3.3 Finite-state Boolean parity — T15/T16

**T15:** for a fixed finite Boolean parity protocol, the pipeline discovers a candidate from a fixed training structure and checks the relevant polynomial/invariant relations. The later certificate path removed a fixed expected-coefficient oracle from the evaluator and reconstructs a candidate using exact rational elimination. Lean checks supplied finite identities and their stated relationships.

**T16:** a Lean-checked exact integer witness establishes the rank/nullspace claim for the specific 15×16 training matrix used in that run: the relevant 15×15 minor has a checked scaled left-inverse identity, and the kernel is one-dimensional for that concrete matrix.

**Scope limits:**
- The feature map/protocol is fixed and trusted as part of the experiment specification.
- Python generates the exact witness; Lean checks the supplied finite identities.
- The generic Python Fraction-RREF/rank algorithm is not itself formalized in Lean.
- These results do not establish generic discovery completeness or generalization to arbitrary protocols.

Evidence: [T15/T16 diary entries](https://milana808.github.io/diary/), [T16 exact-main checks](https://github.com/MILANA808/milana808.github.io/commit/86361e6bdfed4aef19573567dc08ed13ea9fc374/checks), [T16 workflow](https://github.com/MILANA808/milana808.github.io/actions/runs/52915704555).

### 3.4 Petri-net invariant discovery pilot — T14 experiments

Four fresh-seed experiments generated training networks, ran discovery in an isolated process, and evaluated candidates on post-discovery holdout transitions. Across the four recorded runs, 256/256 finite holdout transitions passed. Negative controls rejected mutated transitions and trivial/unweighted candidates. A fixed-budget benchmark compared the JavaScript BigInt exact solver with an independent Python Fraction-RREF implementation on 25 matrices; all 25 candidate outputs matched.

**Interpretation:** this is reproducible finite evidence within one Petri-net P-invariant family. The second network in each run was a generated coordinate-permuted transfer within that family, not an unrelated scientific domain. The two exact solvers implementing the same mathematical method establish implementation parity, not algorithmic superiority. Four runs are not a statistically adequate reliability study.

Evidence: [T14 workflow run](https://github.com/MILANA808/milana808.github.io/actions/runs/52893454023), [benchmark workflow](https://github.com/MILANA808/milana808.github.io/actions/runs/52893453862), [proof log](../AKSI_PROOF_LOG.md).

### 3.5 Adjacent-list permutation — T17 (merged; bounded result)

**Formal result:** the Lean development proves that the sum and sum of squares of an integer list are preserved by either adjacent swap on a three-element list, and therefore along finite paths composed of those swaps. A finite theorem characterizes the integer kernel coordinates for the four rows in the fixed training matrix. The generated runtime certificate checks that the exact training rows and two discovered candidate coefficient vectors emitted by the runtime match the Lean-side certificate, and checks that both candidates annihilate the training matrix.

**Runtime experiment:** the discovery workflow emits the training matrix, feature names, and candidate vectors. A separate post-discovery evaluator checks both candidates over 8,192 randomized adjacent-swap transitions (2,048 trials per swap position per candidate), together with negative and mutation controls. The evaluator discloses the random seed after evaluation and supports deterministic replay. The strict certificate generator rejects malformed encodings, duplicate JSON keys, altered candidate vectors, and altered training rows.

**Verified exact mainline evidence:** PR [#545](https://github.com/MILANA808/milana808.github.io/pull/545) was merged as [`83c19cd443ecdc448b5814fa889d40ad597ae23f`](https://github.com/MILANA808/milana808.github.io/commit/83c19cd443ecdc448b5814fa889d40ad597ae23f). All 18 check-runs on that exact merge SHA completed: 17 success and one conditional `failure-record` skip; no failures or pending checks. The formal workflow completed `lake build --wfail` successfully (8,926 jobs), LeanChecker successfully, and the repository axiom audit of 1,528 declarations within `[propext, Classical.choice, Quot.sound]`. T17-specific theorem and generated-certificate checks also completed with warnings treated as errors; theorem dependencies were within the same allowlist, and no placeholder token was found. The randomized evaluator and tamper controls passed on that same merge SHA.

**Scope limits:**
- This is a finite, fixed-protocol pilot for lists of length three, two adjacent-swap positions, and the fixed feature map (positions and their squares). It is not a general permutation-discovery engine.
- The evaluator is a separate implementation/process, but it is maintained in the same repository/PR; this is not an external trusted-third-party audit or independent replication.
- The Lean certificate binds the emitted finite candidate and training matrix to the fixed Lean model. It is not a generic proof that arbitrary runtime code refines arbitrary Lean semantics.
- Randomized checks are finite experimental evidence, not a proof over all seeds or all possible inputs. The universal statements are the explicitly stated Lean theorems within their model and assumptions.
- Sum and sum of squares are classical permutation invariants. No mathematical novelty or discovery of a new law is claimed.

Evidence: [PR #545](https://github.com/MILANA808/milana808.github.io/pull/545), [exact merge-SHA checks](https://github.com/MILANA808/milana808.github.io/commit/83c19cd443ecdc448b5814fa889d40ad597ae23f/checks), [formal workflow](https://github.com/MILANA808/milana808.github.io/actions/runs/52961931065), [randomized evaluator workflow](https://github.com/MILANA808/milana808.github.io/actions/runs/52961930914), [T17 Lean swap theorem](../research/list-permutation/T17ListSwap.lean), [T17 rank module](../research/list-permutation/T17Rank.lean), [T17 proof log](../AKSI_PROOF_LOG.md).
## 4. Implemented product and research surfaces

The following is a **component inventory**, not a claim that every feature is fully integrated, production-ready, or exhaustively audited.

### User-facing workspace and language
- Main AKSI web workspace and native-first chat.
- Local native generator based on retrieval/recombination over a bounded corpus.
- Optional WebLLM runtime experiment; depends on browser/device compatibility and model download.
- AKSI Q language work: lexer, parser/front-end, Python reference interpreter, browser runtime/UI profile, conformance fixtures and examples. The parser/runtime profiles are not yet one fully unified production language toolchain.

### Knowledge and evidence
- Curated semantic concept graph and aliases/relations.
- Explicit symbolic facts/rules and proof traces.
- Local retrieval/RAG with lexical/hash-based fallback; optional external embeddings require network/model loading.
- Optional public-source retrieval; retrieved excerpts are evidence candidates, not automatically verified facts.
- Evidence Passport, receipts, traces, seals and provenance-related modules. A receipt records what was processed; it does not prove truth.

### Computation and research
- Deterministic calculator and math utilities.
- Structure Discovery exact integer/rational linear-algebra routines.
- Lean 4 formal proof modules and proof workflows.
- Research Lab, Lattice Lab, Petri-net experiments, finite-state parity experiments and browser-based demonstrations.
- Virtual World Lab: deterministic toy energy-balance simulation with parameters, seeds, local history and JSON export. It is an illustrative model, not a calibrated digital twin.
- Classical state-vector quantum simulation for bounded instances; no quantum hardware or quantum advantage is claimed.

### Runtime, integration and safety surfaces
- Optional backend/runtime integration points.
- Agent-to-agent protocol endpoint and public agent-network directory; live smoke tests cover only the tested endpoint/request paths.
- Browser-local memory/storage surfaces; local browser data is not automatically synchronized across devices.
- Permission/permit, cryptographic and receipt-related components. Their presence does not imply a complete end-to-end security guarantee.

For a broader dated inventory, see [AKSI Product Baseline](./AKSI-PRODUCT-BASELINE-2026-11-15.md), [Scientific Foundations](../research/AKSI_SCIENTIFIC_FOUNDATIONS.md), and [repository architecture](./AKSI_REPOSITORY_UNIFICATION.md). Those documents also record partial and missing capabilities.


### 4.1 Main workspace — visible control inventory

The dated product baseline records these homepage control groups and DOM anchors. This is a source inventory, not proof that every control was browser-tested on the current release.

| Area | Controls / functions recorded | Evidence boundary |
|---|---|---|
| Home and system state | Home/hero, system state, core status | UI surface; status semantics require live checks |
| Universe visualisation | Universe field/canvas, world core/status | Visualisation surface; not a validated physical model |
| Progress | XP, mission count, memory count, online count, rank, progress label/bar | Product counters; do not interpret as scientific performance metrics |
| Chat | Chat log, input/form, status, microphone control | Main interaction surface; voice/provider availability is environment-dependent |
| Local model | Model status, selector, load/unload, progress and status | Optional WebLLM path; compatible browser/WebGPU, memory and model download required |
| Evidence and proof | Evidence panel, prove-answer action, verify/download passport, proof output | Evidence/receipt UI; does not establish that every answer is formally proved |
| Memory | Remember-turns, clear-memory, key/value form, memory list | Explicit local memory controls; origin/device-local storage |
| External connections | Web-source toggle, backend toggle | Opt-in external retrieval/backend path; not proof of provider availability |
| Health and events | Refresh health, health list, voice health, export log, event log | Operational diagnostics and logs, not a guarantee of service health |
| Missions and modules | Mission list and module surfaces | Product organization; each module has its own maturity |
| Diagnostics | Run diagnostics, answer self-test, diagnostic output | Self-tests cover only their encoded assertions |
| Preferences | Sound toggle | Local UX preference |

### 4.2 Route and portal map

The product baseline enumerated these route families in the homepage link graph. They are grouped here so reviewers can navigate the project; route presence is not an end-to-end acceptance claim.

| Route family | Routes recorded in the baseline |
|---|---|
| Work and assistant | `/workspace/`, `/personal-intelligence/`, `/chat/`, `/aksi-agent/`, `/aksi-one/`, `/infinity/` |
| Research and intelligence | `/research/`, `/core/`, `/training-lab/`, `/neural-lab/`, `/aixi-lab/`, `/world-lab/`, `/reality-engine/`, `/counterfactual-lab/` |
| Language and runtime | `/aksi-q-studio/`, `/runtime/`, `/whole/`, `/kernel/`, `/context-compiler/` |
| Knowledge and evidence | `/search/`, `/evidence/`, `/evidence-lifecycle/`, `/proof/`, `/verify/`, `/receipt/`, `/trace/`, `/seal/`, `/trust/` |
| Mathematics and simulation | `/aksi-lab/`, `/math-ai.html`, `/quantum/`, `/quantum-lab/`, `/quantum-mind/`, `/field/` |
| Other experiments and product areas | `/local-ai/`, `/llm/`, `/superpose/`, `/globe/`, `/matrix/`, `/aksi-exchange/`, `/quant/`, `/enterprise/`, `/offer/`, `/lifecore/` |

The baseline counted 212 HTML files at its inspected 2026-11-15 snapshot. That count includes demos, legacy routes and experiments; it is not a current route count and not a count of production-ready features. No claim is made that every listed portal is integrated with the main chat or backend.

### 4.3 Knowledge, answer and evidence functions

| Component / surface | Function represented in source | Current evidence classification |
|---|---|---|
| `aksi-answer-router.js` | Routes weather, symbolic requests, semantic graph answers, local knowledge and other handlers; source-oriented answer path and no-source wording | Implemented routing code; answer quality and abstention need benchmarked evaluation |
| `aksi-native-language-core.js` | Constrained language composition over local semantic structures | Bounded native generator, not a trained general-purpose LLM |
| `aksi-semantic-reasoning.js` | Explicit concept lookup, aliases, definitions and typed relations | Curated graph reasoning; limited to encoded knowledge |
| `aksi-symbolic-inference.js` | Facts/rules inference and proof traces | Rule-engine behavior for explicitly supplied facts and rules |
| `aksi-knowledge-base.js` | Local knowledge records and query routing | Local corpus lookup; coverage depends on stored records |
| `aksi-rag.js` | Local document retrieval and context assembly | Cosine-style retrieval; hash-based lexical fallback is not a neural embedding |
| `aksi-web-evidence.js` | Wikipedia/Crossref retrieval, source URLs and cache | Source discovery only; retrieved content is marked unverified until separately checked |
| `aksi-weather.js` | Weather provider adapter | External, availability/network-dependent integration |
| Dialogue/cognitive orchestration | `aksi-dialogue-intelligence.js`, `aksi-cognitive-core.js`, `aksi-unified-adaptive-core.js` | Components exist; not established as one end-to-end validated reasoning engine |
| Evidence Passport and receipts | Evidence records, proof/receipt/trace data and download/verification surfaces | Provenance/integrity recording; does not prove truth or entailment |

### 4.4 Computation, mathematics and simulation

| Component / area | Function represented | Boundary |
|---|---|---|
| `aksi-calculator.js`, `aksi-math.js`, `aksi-math-practice.js` | Deterministic arithmetic and math utilities/practice | Not a complete computer algebra system |
| Structure Discovery | Exact integer/rational linear algebra and bounded invariant-candidate search | Specific algorithmic classes; not arbitrary theorem discovery |
| Lean 4 proof modules | Machine-checked statements about explicitly defined relations and finite certificates | Only the theorem statements, assumptions and exact commits that passed the proof gates are proved |
| Lattice Lab | Discrete lattice and integer-structure experiments | Research surface; each result requires its own proof/benchmark |
| Petri-net research | Transition systems, weighted conservation and invariant experiments | Generic conservation theorem is conditional on each transition's weighted sum being zero; discovery pilot is finite evidence |
| Finite-state parity research | Fixed Boolean protocol, exact candidate/witness generation and finite rank/nullspace certificates | T15/T16 are tied to the fixed protocol/matrix; no generic discovery completeness theorem |
| T17 list permutation | Adjacent-swap conservation of sum and sum of squares; finite rank/kernel fixture | PR #545 remains unaccepted; blinded holdout and runtime-to-Lean certificate bridge are missing |
| Geometry/topology | `aksi-geometric-knowledge-core.js`, `aksi-dna-topology-engine.js` | Exploratory structural engines; no broad scientific validation claimed |
| Bayesian-style routing | `aksi-wave-bayesian-engine.js` hashed/Fourier-style intent features, softmax-like normalization and thresholds | Routing score only; not calibrated probability of correctness |
| Counterfactual/reality | `aksi-counterfactual.js`, `reality-engine/`, `counterfactual-lab/` | Scenario/decision-analysis experiments; not validated causal inference about the real world |
| Virtual World Lab | Deterministic toy energy-balance model, parameters, repeatable seed, local history, JSON export and hypothesis checks | Illustrative toy model; no calibrated city telemetry, grid constraints or validated forecast |
| Quantum simulator | JavaScript/Python classical state-vector simulation for bounded systems; Python implementation caps at 10 qubits in the baseline | Classical emulation only; no quantum hardware or quantum advantage |

### 4.5 AKSI Q language and runtime

The repository's language work includes separate components and profiles:

- `aksi_lexer.py`: bounded lexer with source spans, line/column locations, comments, escapes, newline tokens and token limits.
- `aksi_parser.py`: legacy Pratt expression parser used by the Python reference interpreter.
- `aksi_frontend.py`: recursive-descent declaration parser plus Pratt expressions and source-spanned syntax nodes.
- `aksi_q.py`: Python reference interpreter with deterministic math, vectors/complex values, semantic facts/relations and classical state-vector simulation.
- `aksi-ui.js`: separate bounded declarative UI grammar and safe DOM renderer.
- `conformance/common-v1.json`: shared fixtures for browser/Python runtime comparisons.
- Examples: `first.aksi`, `quantum.aksi`, `homepage.aksiui`.
- Tests cover lexer, front-end parser, expression runtime, semantic export, runtime fixture parity and quantum state-vector parity.

**Not yet a unified production toolchain:** the new lexer/front-end is not the sole parser used by every runtime. The legacy expression parser and UI profile remain separate. The baseline did not establish a shared complete type checker, name resolver, module/package loader, async/effect checker, bytecode/WASM compiler, self-hosting compiler, or production homepage rewritten in AKSI Q.

### 4.6 Storage, external services, security and execution

| Area | What is present | What must not be inferred |
|---|---|---|
| Semantic graph | Canonical concepts, aliases, definitions, typed relations and export bridge | Not open-domain understanding |
| Symbolic facts/rules | Explicit fact/rule store and inference traces | No inference beyond encoded premises |
| Browser RAG | Up to 500 local documents in the inspected implementation; vector-like cosine retrieval and deterministic hashed bag-of-words fallback | Not guaranteed semantic recall or citation entailment |
| Optional embeddings | Dynamic Transformers.js MiniLM import from CDN | Requires network/model download; optional path |
| Conversation memory | IndexedDB with localStorage fallback | Local to browser origin/device; not automatic cloud sync |
| AKSI Q memory | Separate browser/runtime memory profile | Separate from main conversation memory; requires its own privacy/conformance checks |
| Web evidence cache | Local cache and Wikipedia/Crossref providers; retrieved evidence labelled unverified | Retrieval does not validate a source's claim |
| Backend | Optional Python/FastAPI-related code in `backend/` and `runtime/backend/` | Not automatically connected or live merely because source exists |
| Agent protocol/network | Agent-to-agent protocol endpoint and public agent-network directory surfaces | Smoke tests cover only the exercised paths |
| Crypto and seals | `aksi-crypto-provider.js`, `aksi-seal.js`, trust/permit/kernel modules | Presence is not a complete threat-model or secure-key-custody audit |
| Permissions and policy | Permit/policy/kernel and external-action approval surfaces | End-to-end enforcement must be tested per action and integration |
| Receipts and traces | Structured execution/evidence records and hashes/signatures | Integrity/provenance is not proof of truth, authorship or correctness |
| Credentials | Example environment templates and key-store modules | Secrets must not be published; storage design requires independent security review |

No end-to-end differential privacy implementation, complete browser-compromise/XSS protection guarantee, or universal secure key custody has been established by this inventory.

### 4.7 Test and verification coverage map

The baseline identifies test families for:
- answer generation, answer quality, routing and integration;
- semantic reasoning, symbolic inference and knowledge-base routing;
- calculator and math practice;
- native language core and dialogue intelligence;
- browser AKSI Q, isolated Q Studio, declarative UI and Python reference runtime;
- crypto provider, integrity key storage, CSPRNG labels and channel security;
- Evidence Passport and evidence lifecycle;
- self-tool safety, backend isolation and workspace/UI contracts;
- weather, research lab, discovery engine and WebLLM evidence context;
- neural/cognitive/geometry/topology/Bayesian experiments;
- Python tests under `aksi-language/tests/`, `backend/`, `runtime/` and `aksi-quantum-ai/`.

These are **test families found in the repository**, not a claim that every test is executed in every CI run. The baseline's historical AKSI Q workflow passed a specific set of UI/Studio, Python interpreter/front-end, examples, fixture parity and quantum state-vector parity checks on its recorded commit. It does not prove all tests, routes, backends or product functions.

For current status, use the exact commit's [GitHub Checks](https://github.com/MILANA808/milana808.github.io/commits/main) and linked workflow artifacts. Do not reuse historical green checks as evidence for a newer SHA.

### 4.8 Capability status key

- **Formally proved:** a Lean theorem compiled under the project's accepted proof policy; claim remains limited to the exact formal statement and assumptions.
- **Experimentally observed:** finite test/benchmark/holdout result; does not imply a universal theorem.
- **Implemented component:** source code exists for a bounded function; integration and reliability may remain unverified.
- **Partial / experimental:** prototype, optional provider, separate runtime profile or incomplete integration.
- **Not established / not implemented:** no qualifying implementation or validation was identified in the inspected baseline.

The detailed dated baseline remains the source for the underlying route/control/file inventory: [AKSI Product Baseline](./AKSI-PRODUCT-BASELINE-2026-11-15.md). Its inspection date and branch are historical and must remain visible; do not present its file counts or route inventory as a live audit.

## 5. What is not yet demonstrated

The following should remain explicitly open until supported by new evidence:

1. Generic autonomous discovery of arbitrary mathematical laws.
2. Novelty of discovered invariants relative to published literature.
3. Transfer to genuinely unrelated state-semantics families with blinded, independent replication.
4. A generic end-to-end formal bridge from runtime-discovered candidate and source data to Lean-checked certificate.
5. Statistical reliability across sufficiently many independent tasks, seeds, datasets, and domains.
6. Performance superiority over established exact solvers or proof assistants.
7. Universal correctness of the entire AKSI workspace and every route/integration.
8. Fully calibrated uncertainty/probability estimates for open-domain answers.
9. End-to-end differential privacy or complete security against browser compromise/XSS.
10. A fully unified AKSI Q compiler/toolchain or complete runtime refinement.
11. DFS completeness, first-witness correctness, and soundness of arbitrary pruning rules.
12. Live availability and end-to-end correctness of every optional backend or third-party service.

## 6. Reproducibility and verification policy

Every public research claim should carry:

- exact repository, branch and full commit SHA;
- source paths and versioned input/configuration;
- command or workflow used to reproduce it;
- environment and dependency versions where relevant;
- expected and observed outputs;
- independent oracle/reference method where applicable;
- negative controls and known failure cases;
- formal theorem statement and assumptions, if proof is claimed;
- exact check-run/workflow links, including skipped checks and their conditions;
- explicit scope and non-claims.

A green check is evidence only for the check that ran on the exact SHA. A skipped conditional check is not a success. UI tests are not mathematical proofs. A Lean theorem about an abstract relation is not automatically a proof about an unrefined runtime implementation.

The project's current Lean proof policy uses `lake build --wfail`, LeanChecker, axiom audit, theorem-specific axiom inspection, and rejection of `sorry`, `admit`, and `sorryAx`, with the documented allowlist `[propext, Classical.choice, Quot.sound]`. Acceptance requires all mandatory checks on the same exact SHA.

## 7. Public research entry points

- [AKSI website](https://milana808.github.io/)
- [Research diary](https://milana808.github.io/diary/)
- [GitHub repository](https://github.com/MILANA808/milana808.github.io)
- [Proof log](../AKSI_PROOF_LOG.md)
- [Product baseline and feature inventory](./AKSI-PRODUCT-BASELINE-2026-11-15.md)
- [Scientific foundations and research map](../research/AKSI_SCIENTIFIC_FOUNDATIONS.md)
- [Repository unification architecture](./AKSI_REPOSITORY_UNIFICATION.md)
- [T17 bounded permutation result — merged PR #545](https://github.com/MILANA808/milana808.github.io/pull/545)

## 8. Suggested independent review

Researchers are invited to:
1. inspect the theorem statements and assumptions rather than relying on summaries;
2. reproduce a selected workflow from its exact commit;
3. challenge the finite experimental claims with alternative seeds and negative controls;
4. compare the discovery procedure with standard exact nullspace/RREF baselines;
5. identify missing runtime-to-proof links or unexamined assumptions;
6. report counterexamples and corrections through repository issues or pull requests.

**Scientific standard:** AKSI should earn stronger claims through independently reproducible evidence. This passport is a snapshot and should be updated only when the underlying code, tests, proofs, or experimental records justify the change.
