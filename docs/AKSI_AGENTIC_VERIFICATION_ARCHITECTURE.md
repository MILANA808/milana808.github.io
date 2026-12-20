# AKSI — agentic verification architecture

**Status:** integration design and implementation map; not a claim that every component is already connected.  
**Canonical product:** `MILANA808/milana808.github.io`  
**Canonical execution plane:** `MILANA808/Milana-backend`  
**Cross-repository contract:** `AKSI-VAI/1`

## 1. Design rule

AKSI should be a **verifier-first, model-independent system**. The language model proposes and explains; deterministic tools compute; Lean checks formal propositions; source verifiers assess evidence; permission gates control external actions; a receipt records what actually happened.

Do not collapse these different notions into one confidence score:

- syntactic validity;
- successful execution;
- mathematical proof acceptance;
- source retrieval;
- source support for a claim;
- user preference;
- factual truth.

A passing Lean build proves only the propositions represented by the checked Lean declarations under the audited axioms. A hash or signature protects an artifact's integrity/provenance, not the truth of its contents.

## 2. Target pipeline

```text
User request
   |
   v
Task contract + permission scope
   |
   v
Context assembler ----> project memory / source index / verified proof memory
   |
   v
Planner / task graph
   |
   +---- Research worker ------> source retrieval ------> evidence records
   |
   +---- Code worker ----------> patch candidate --------> tests / lint
   |
   +---- Math worker ----------> Lean candidate ---------> lake build / LeanChecker / axiom audit
   |
   +---- Data worker ----------> deterministic Python ---> regression / property tests
   |
   v
Independent verifier (must not be the same unchecked generator)
   |
   +---- fail ---> bounded repair loop ---> re-verify
   |
   +---- insufficient evidence ---> abstain / ask / report unknown
   |
   +---- external mutation ---> one-time scoped human approval
   |
   v
Decision + evidence + tool results + exact versions
   |
   v
Canonical receipt / append-only task journal
   |
   v
Memory update (only with provenance and verification status)
```

This is a target workflow. A path is considered connected only after an integration test exercises the actual edge.

## 3. Existing AKSI components and their intended roles

| Layer | Existing source | Current role / boundary |
|---|---|---|
| Product and UI | `index.html`, route folders, `aksi-unified-runtime.js` | Browser product and explicit backend gateway; a rendered screen is not proof of backend connectivity. |
| Provider boundary | `modules/engine-adapter.mjs` | Provider-neutral local generator interface: `init()`, `loadModel()`, `generate(prompt)`, `status()`. |
| Answer routing | `aksi-answer-router.js` | Routes to local knowledge, symbolic/semantic handlers and other response paths. |
| Native language composition | `aksi-native-language-core.js` | Constrained language composition over local structures; not an independently trained open-domain LLM. |
| Semantic graph | `aksi-semantic-reasoning.js` | Explicit concepts, aliases, definitions and typed relations. |
| Symbolic reasoning | `aksi-symbolic-inference.js` | Rule-based inference and proof traces over encoded facts/rules. |
| Local retrieval | `aksi-rag.js` | Browser corpus retrieval; hashed bag-of-words fallback is not a neural embedding. |
| Memory | `aksi-memory.js`, `aksi-q-site-memory.js` | Browser-local memory stores/profiles; not automatically cross-device synchronized. |
| Web evidence | `aksi-web-evidence.js` | Source lookup/cache; retrieved excerpts remain unverified until claim-support checking. |
| Evidence receipt | `modules/evidence-passport.js` | Canonical evidence/receipt artifact and integrity verification. |
| Optional browser model | `aksi-webllm.js` | Optional WebLLM experiment; must not become the core dependency. |
| AKSI Q language | `aksi-language/aksi_parser.py`, `aksi-language/aksi_q.py` | Native expression lexer/Pratt parser and classical state-vector simulator. The source explicitly says the simulator is not QPU execution. |
| Backend chat/model gateway | `app/api/chat.py`, `app/core/llm.py` in `MILANA808/Milana-backend` | Chat/SSE and model gateway. Current `AKSI_GENERATION_MODE` defaults to `offline`; `ollama` is local opt-in; `auto` can call paid providers and is excluded from the AKSI operating policy. |
| Backend bootstrap | `main.py` in `Milana-backend` | FastAPI router assembly and service bootstrap. Import success does not prove endpoint behavior. |
| Task execution and approvals | Backend API documented in `docs/AKSI_UNIFIED_CORE_CONTRACT.md` | Task creation/read/events and explicit one-time action approval. Verify each route with integration tests. |
| Formal solver | `research/lattice-lab/formal/AksiLatticeFormal.lean` | Lean 4 / Mathlib formal specifications and proofs. This is separate from the Python implementation and runtime heuristics. |
| Formal CI | `.github/workflows/aksi-automated-proof-pipeline.yml` | Python regression, Lean build with `--wfail`, LeanChecker, and axiom audit. Exact commit SHA is part of the proof record. |

### Important non-equivalences

- `aksi-language/aksi_parser.py` parses AKSI Q expressions. It is not, by itself, a canonical parser for a separate graph-link notation.
- `aksi-unified-adaptive-core.js` stores graph links/associations in `state.links`; this does not establish that it shares a formal grammar or serializer with AKSI Q.
- Current default-branch code search did not identify one authoritative artifact named “Links Notation”. Treat that notation as an open conformance task until all parsers, serializers, schemas and examples have been located.
- The backend contract describes intended API behavior; it explicitly does not certify that the live deployment is reachable.
- `generation_status()` reports model configuration from the selected mode. It does not itself prove that an Ollama process/model is reachable. Runtime readiness needs a real capability probe.

## 4. Agent harness: adopt the useful parts of Walking Labs

Reference course: [walkinglabs/learn-harness-engineering](https://github.com/walkinglabs/learn-harness-engineering).

Adopt its five practical controls:

1. **Instructions:** root `AGENTS.md` gives the map and invariants; subsystem instructions should be added only when a folder needs different rules.
2. **State:** `.aksi/feature_list.json` is the machine-readable scope ledger; `.aksi/session-state.md` is the durable handoff.
3. **Verification:** each task has explicit executable checks; no “done” claim without their result.
4. **Scope:** explicit allowed paths, one bounded task at a time, no silent expansion.
5. **Lifecycle:** preflight, work, verification, journal, clean handoff.

The read-only preflight is `bash scripts/aksi-harness-init.sh`. It must not install dependencies, mutate files or print environment secrets.

## 5. External research patterns worth borrowing

These projects are design references, not dependencies to copy wholesale:

- [OpenProver](https://github.com/kripner/OpenProver): Planner + focused Workers + persistent whiteboard/repository; with a Lean project it exposes verification, storage and search tools. Useful for decomposing proof work and retaining intermediate lemmas.
- [OProver](https://github.com/multimodal-art-projection/OProver): retrieval of compiler-verified proofs, iterative Lean compiler feedback and repair, with a longer-term loop that feeds verified trajectories into training. Useful as a research blueprint; its released training stack is not a requirement for AKSI MVP.
- [Transformer Explainer](https://github.com/poloclub/transformer-explainer): interactive GPT-2-small (124M) browser visualization of tokenization, embeddings, attention, MLP and next-token probabilities. Use it as a learning instrument, not as AKSI's production model or a source of general intelligence.
- [DPO paper](https://arxiv.org/abs/2305.18290), [KTO paper](https://proceedings.mlr.press/v235/ethayarajh24a.html), [ORPO paper](https://aclanthology.org/2024.emnlp-main.626/), [DeepSeekMath](https://arxiv.org/abs/2402.03300): primary references for preference and verifiable-reward post-training.

## 6. Training strategy — defer until verified traces exist

Do not start by training a model. First produce a reproducible dataset from the pipeline above.

| Method | Potential AKSI use | Gate before use |
|---|---|---|
| SFT | Teach a local model the AKSI task schema, concise Russian responses, tool-call format and honest abstention behavior. | Curated demonstrations, provenance/licence review, held-out evaluation. |
| Rejection Sampling Fine-Tuning (RFT, in the DeepSeekMath sense) | Generate multiple local candidates; keep only candidates passing deterministic tests, Lean or source-support checks; train on accepted traces. | A reliable external verifier and leakage-resistant dataset. |
| DPO | Learn from explicit chosen/rejected answer pairs. | Real preference pairs; do not use preference as a substitute for correctness. |
| KTO | Learn from individual good/bad feedback labels. | Calibrated feedback policy and separate correctness labels. |
| ORPO | Joint instruction/preference optimization when paired preference data is available. | Stable SFT baseline and quality-controlled preference pairs. |
| GRPO | Later experiment with groups of candidate solutions and verifiable rewards, without a separate value critic. | Local training stack, enough compute, robust reward checks and anti-reward-hacking tests. |
| PPO/RLHF | Later only if a reward model and RL training infrastructure are justified. | More expensive and complex; not MVP. |
| Knowledge distillation | Compress a proven teacher into a smaller local model. | A teacher with measured quality and a representative evaluation suite. |

**Terminology warning:** “RFT” is overloaded. In DeepSeekMath it means *Rejection Sampling Fine-Tuning*; in OpenAI's current product documentation it means *Reinforcement Fine-Tuning*. AKSI documentation must spell out the full method name every time.

A verifier score is not automatically a valid training reward. For mathematical correctness, use compiler/checker results. For factual claims, use claim-to-source support and contradiction checks. For style, use user preferences. Keep these labels separate.

## 7. MVP v1.0: five implementation tasks

1. **Make the harness the operating contract.** Review and land PR #430 only after its instructions and task ledger are reviewed; use it for all subsequent bounded work.
2. **Restore the formal gate.** Keep PR #429 isolated. Fix one failed constructor branch at a time; do not proceed to reachability or claim proof completion until the exact-head Lean build, LeanChecker and axiom audit pass.
3. **Prove the site/backend seam.** Add deterministic local contract tests for `AKSI-VAI/1`: health vs readiness, chat mode, task lifecycle/journal, scoped approvals, and receipt verification. Add a real model-capability probe rather than reporting mode as availability.
4. **Consolidate Links Notation.** Inventory every implementation first; define one versioned grammar and canonical serializer only after the actual variants and backward-compatibility needs are known.
5. **Create verified learning traces.** Store prompt/task contract, context IDs, candidate, tool outputs, verifier results, accepted result, model/version and receipt. After a clean held-out benchmark exists, run a small local SFT/RFT experiment; only then evaluate DPO/KTO/ORPO. Keep GRPO/PPO and distillation as later research.

## 8. Acceptance criteria

MVP is not complete until:

- a user request becomes a bounded task with explicit permissions;
- the UI can distinguish offline, ready, degraded and failed capabilities;
- a backend task can be created, observed and independently retrieved with its journal;
- source claims carry retrievable evidence and explicit support/contradiction/unknown status;
- mathematical results carry exact Lean commit and verification run references;
- receipts can be re-verified independently;
- failures are retained as failures, not silently converted to success;
- every session leaves a clean, reproducible handoff.

No AGI, consciousness, scientific novelty or universal truth claims are part of this acceptance definition.
