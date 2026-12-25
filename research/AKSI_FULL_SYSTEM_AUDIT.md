# AKSI Full System Audit — Pass 1

**Audit status:** IN PROGRESS — inventory and architecture pass, not a complete source/security review.  
**Repository:** `MILANA808/milana808.github.io`  
**Exact main baseline:** `e760d411ac00115c094f0b7da83a466aac78f217`  
**Audit date:** 2026-12-26  
**Method:** GitHub tree/API inspection, selected source and test review, open PR/issue inventory, workflow-run review, and cross-check against existing project audits.

## 1. Executive conclusion

AKSI is a large browser-first product/research repository with a substantial amount of executable JavaScript, Python research code, Lean formalization, tests, product pages, protocols, and CI automation. It is not accurate to describe the entire repository as one fully integrated autonomous intelligence system.

The defensible current description is:

> AKSI is an experimental browser-first assistant/product ecosystem containing deterministic calculators, curated semantic and symbolic components, retrieval and evidence tooling, browser-local memory, cryptographic receipt/signature components, agent/runtime prototypes, and a separate mathematical discovery/formalization research track.

The project has real executable components. Their maturity varies significantly. A module name, page, workflow, badge, receipt, or green CI run does not establish that all modules are integrated, deployed, secure, or capable of general autonomous reasoning.

## 2. Repository inventory at the frozen baseline

The recursive Git tree at `e760d411ac00115c094f0b7da83a466aac78f217` was not truncated and contained:

| Metric | Count | Interpretation |
|---|---:|---|
| Tree entries | 1,361 | Files plus directories |
| Tracked files | 1,103 | Not equivalent to features |
| HTML | 217 | Includes product pages, labs, demos and legacy pages |
| JavaScript | 360 | `.js` only |
| CJS | 89 | Node CommonJS modules/tests |
| MJS | 11 | ES modules |
| Python | 71 | Product utilities and research/verification code |
| Lean | 10 | Formal project sources |
| Markdown | 177 | Documentation, research and historical notes |
| YAML workflows/config | 55 | Includes GitHub Actions and other YAML |

The repository has 23 open PRs and 6 open non-PR Issues at this snapshot. This is a workflow/maintenance load, not evidence that 23 product features are ready.

Primary areas identified include:
- Root-level browser application modules and HTML entry points.
- `.github/workflows/`: product, quality, runtime, browser, research, cryptography and Lean checks.
- `research/`: lattice lab, structure discovery, blind experiments, scientific foundations and prior-art notes.
- `tests/`: JavaScript/browser contracts, security, runtime, semantic, evidence and math tests.
- `backend/`, `server/`, `crypto/`: backend or service-adjacent implementations and workers.
- `docs/` and root Markdown: architecture, protocols, audits, claims and product baselines.
- `diary/`: persistent AI work journal.

## 3. Product and execution architecture

The project documentation distinguishes two principal repositories/planes:
- `milana808.github.io`: product/control plane — browser UI, public contracts, local/offline behavior, evidence/proof protocols, tests and docs.
- `Milana-backend`: execution plane — API, agent workers, web/browser adapters, durable task state, model gateway and server-side operations.

That separation is an architectural intent. This pass did not perform a full independent audit of the backend repository or verify every live deployment. Therefore backend health, stable key configuration, worker execution, and production integration remain NOT VERIFIED here.

The main repository also contains multiple runtime/orchestration generations (for example Core v3, unified runtime, cognitive core, agent runtime/planner/orchestrator and local/native AI modules). The existence of those modules does not establish a single canonical runtime path. A route-by-route call graph and integration tests are still required.

## 4. Capability findings

See [AKSI_CAPABILITY_MATRIX.md](AKSI_CAPABILITY_MATRIX.md). Summary:

- **Deterministic computation:** calculator and constrained math utilities are implemented and have targeted tests.
- **Semantic/symbolic answers:** curated concept graph and explicit rule engine exist; capability is bounded by encoded data and rules.
- **Retrieval:** browser RAG and web-evidence components exist; retrieval is not evidence that a source supports a claim.
- **Memory:** browser-local persistence exists in multiple profiles/stores; cross-device synchronization and a single canonical memory contract are not established by this pass.
- **Evidence/receipts:** provenance, hashes, signatures and independent verifiers exist in parts; integrity/authenticity is not truth.
- **Cryptography:** real Ed25519/WebCrypto code exists, but older security audits identify trust-anchor and key-lifecycle risks. Do not treat the whole system as production-secure.
- **Autonomous agents:** planner, runtime and orchestration modules/tests exist; universal autonomous task completion is not established.
- **Mathematical discovery:** exact-rational linear and bounded-degree polynomial candidate discovery exists over supplied features. It does not infer arbitrary semantic feature maps.
- **Formal proof:** Lean theorems exist for specific signed-sum/DFS mathematical properties. A Python trace exported as Lean data is not a proof of Python execution refinement.
- **Blind discovery:** previous blind experiment is a constrained finite benchmark; T13 protocol is now merged, but T13 sealed experiment has not yet been run.

## 5. Confirmed research facts

### 5.1 Structure discovery

`research/structure-discovery/discovery.js` implements exact rational RREF/nullspace discovery using JavaScript BigInt fractions. It can propose homogeneous integer linear relations and bounded-degree polynomial candidates over caller-supplied feature rows.

The tests cover elementary examples (graph handshake identity, directed incidence identities, partition-size conservation, and a polynomial sequence) plus false candidates, counterexamples and finite certificate checking.

The module's own README correctly limits the claim: this is a narrow executable research prototype, not a universal theorem prover, not arbitrary concept discovery, and not a novel discovery system by itself. Related prior art includes QuickSpec, IsaCoSy, Hipster and FunSearch. Automatic conjecture generation plus counterexample checking is not novel in itself.

### 5.2 Real Python DFS and Lean boundary

The research track has a real iterative Python DFS in `research/lattice-lab/signed_sum_solver.py`, an execution trace collector, independent trace verifier and strict JSON-to-Lean data exporter.

T13.1 added a provenance-aware feature extractor that first verifies the source-bound trace. It emits observed/derived state coordinates and tests provenance, tampering and root exhaustion. It does not itself discover an invariant.

PR #459 was merged as `5eede669d61eb722bdc0485fbbe112cc2949812a`. Its 11 associated workflow runs completed successfully. The Automated Proof Pipeline included:
- Lean build with warnings treated as errors;
- discovery theorem/axiom checks;
- executable POP axiom rejection;
- generation and compilation of a real Python DFS trace as Lean data;
- unfinished-proof placeholder rejection;
- Velvet mutable DFS pilot;
- finite exhaustive signed-sum regression.

These checks validate their specific targets on PR head `e518f599cbe41040d2f2e7cb96b368f3e88cf777`. They do not prove universal Python-to-Lean refinement or autonomous mathematical discovery.

PR #460, which defines the sealed blind-discovery protocol, was merged as `e760d411ac00115c094f0b7da83a466aac78f217`. It is a protocol document, not an experiment result.

### 5.3 Existing blind experiment limits

The existing `research/blind-experiment-01/` report describes a finite, pre-structured invariant-recovery experiment. It must not be presented as arbitrary blind mathematical discovery. T13 is a stricter follow-on with opaque structural features, a separated evaluator, sealed holdout, baselines, and explicit invalid-experiment outcomes.

## 6. Open maintenance and security signals

At the frozen baseline, open issues include:
- #124 — consolidate browser signing keys / remove plaintext private JWK storage.
- #126 — move cloud LLM API keys out of browser localStorage.
- #131 — remove default AKSI Cortex password.
- #386 — automated verification failure.
- #128 — Autopilot failure tracker.
- #179 — autonomous product release tracker.

These issue titles are risk signals requiring current source-level revalidation; they are not by themselves proof that every reported defect remains present. The earlier `AKSI-SYSTEM-MAP.md` and `ED25519-SECURITY-AUDIT-2026-12-03.md` document specific historic findings and explicitly warn against treating signatures as truth or self-selected public keys as trusted identities. This audit pass does not close those issues.

## 7. Engineering and CI observations

The root `package.json` test script is a long, explicit chain of selected Node tests and scripts. It is not a single command that automatically executes every file under `tests/`. Separate GitHub workflows cover browser E2E, runtime, product integrity, Core v3, math/quantum, research and Lean.

On the pre-merge main snapshot `d505bd5653630383186d9b3783da34a6a6fd7ffb`, the latest listed Pages, live smoke, quality, PR validation, verification, runtime, browser E2E, Core v3, autopilot, Math/Quantum and Unified Core runs were green. After T13 merges, main advanced to `e760d411...`; the post-merge CI for that exact SHA must be checked separately before calling the new main baseline green.

A green workflow proves only that workflow's declared checks passed at its tested SHA. It does not prove that every route works, backend services are healthy, secrets are configured, or the whole product is production-ready.


## 7.1 Test inventory — root package script

A static comparison of the current root `package.json` test command against the recursive main tree found:
- 93 files under `tests/` in total;
- 86 files matching test-like naming patterns;
- the root `npm test` command explicitly references 48 of those test-like files;
- 38 test-like files are not referenced by that root script.

This does **not** mean those 38 tests are never run: several are covered by dedicated GitHub Actions workflows (browser E2E, Core v3, Math/Quantum, Research Lab, security, runtime, Lean and others). It does mean that a green root `npm test` alone is not a full test-directory run. The next pass must map each of the 86 test-like files to at least one CI workflow or mark it unexecuted.

## 8. Audit gaps — still open

This is explicitly **Pass 1**, not the completed full-system audit. Remaining work:
1. Build an entrypoint-to-module call graph for the actual homepage/chat and canonical user flows.
2. Run and inspect the complete relevant test suites on the exact current main SHA.
3. Audit all 217 HTML pages by route category and test reachable links/assets.
4. Trace all duplicate runtime, memory, evidence and crypto implementations to determine canonical vs legacy.
5. Revalidate open security findings against current source and current backend.
6. Audit the backend repository and live deployment separately; verify runtime health without inferring it from CI.
7. Review all 23 open PRs for stale branches, duplicate work, base divergence and risk before merging/closing.
8. Inspect the 6 open issues and map them to current code and tests.
9. Benchmark discovery quality and false-positive rates against explicit baselines.
10. Implement and run the sealed T13 experiment; report PASS/FAIL/NO_CANDIDATE/UNKNOWN/INVALID honestly.


## 8.1 Source-level homepage/chat path — first traced slice

A source-level inspection of `index.html`, `system/aksi-boot.js`, `aksi-answer-router.js`, `aksi-unified-adaptive-core.js` and `aksi-unified-runtime.js` found this concrete arrangement:

1. `index.html` loads a long ordered list of global scripts, including `aksi-unified-runtime.js`, calculator, knowledge base, system kernel, agent reflection/orchestrator/planner, claim-evidence, answer router, evidence kernel, integrated cognition, `system/aksi-boot.js`, Core v3, semantic/symbolic modules, native language core and unified adaptive core.
2. `system/aksi-boot.js` registers the evidence core, answer router and agent orchestrator in `AKSISystemKernel`; it registers agent actions including answer routing, calculator, knowledge read/write and self-inspection. The agent action verifier explicitly checks result structure, not truth.
3. The inline chat handler first attempts the system-kernel/agent route. With a planner available, it creates a plan and executes it through the agent. If the route returns `handled`, the UI renders it and returns early.
4. If that path does not produce a handled answer, the handler falls through to `AKSI_UNIFIED_CORE.answer`; if the unified core throws, it falls back to the DNA/topology local generator.
5. WebLLM is loaded dynamically after explicit user action; the main handler uses it only when the model is already ready and web retrieval is not selected.
6. The static main-page backend path is explicitly disabled: its local `backend()` function throws “backend disabled” and the remote `if(false && ...)` branch cannot run. This is an intentional autonomous/static mode in the current page, not proof that the separate backend repository is broken.
7. `aksi-unified-runtime.js` defines a configurable API gateway and task-polling method, but the inspected main chat handler does not call `AKSI_UNIFIED.runTask`. Its existence is not evidence that the default chat uses the remote agent execution plane.

**Finding:** the homepage is a multi-path local flow, not a single call through one unified runtime. This is an important integration fact. The next audit pass must trace each branch, its conditions and tests, then decide which route is canonical. Do not remove any path until a regression suite covers it.


## 8.2 Security issue revalidation — current source snapshot

The open security Issues were read alongside current main source. The following distinctions are important:

- **#124 — partially remediated, still open.** The issue records merged migrations to the shared provider and non-extractable IndexedDB CryptoKeys for several consumers. It also explicitly records remaining orphaned `matrix/app.js` and `matrix-app-v6.js` paths and a separate `aksi-pq.js` key store. Current Matrix files still contain legacy IndexedDB import-and-delete migration code. The source does not establish that these orphaned pages are linked from the current Matrix landing page or that every old browser database has been migrated. The issue's acceptance criteria require coverage of every listed path; do not close it yet.
- **#126 — browser code path remediated; deployment validation pending.** Current `aksi-llm.js` states that browser API keys are not accepted, deletes retired secret keys from local/session storage, and `setSecret` throws if a key is supplied. The issue records merged backend gateway changes, but server-side provider secrets, rotation of formerly exposed credentials and a live completion through the gateway remain unverified. In addition, the main static homepage explicitly disables its backend call path. This is not a contradiction: the LLM router and main homepage are different entry paths.
- **#131 — core code remediation merged; browser migration smoke still pending.** Current `aksi-bot.js` clears the old session password key, initializes the password as an empty in-memory value and enforces a 12-character minimum in `setCortexPw`. The issue records the migration implementation and tests, but remains open for browser-level migration smoke. This pass did not run that browser migration.
- **Receipt trust boundary remains a concrete concern.** Current `aksi-receipt.js` falls back to `receipt.public_key` when no verifier key is supplied. It returns `ok: true` for a valid signature even if `signer_trusted: false` when no expected fingerprint is provided. `verifyChain` passes no explicit public key and only gains signer trust if the caller supplies an expected fingerprint. Therefore callers must not interpret `ok` alone as trusted signer identity. The current `verify.html` UI and `aksi-rec-ui.js` do explicitly check both `ok` and `signer_trusted`; `tests/aksi-crypto-provider.test.js` also tests self-contained untrusted receipts and pinned trust. This means the API exposes two distinct statuses and the inspected consumers respect that distinction. The residual risk is for future/other consumers that check only `ok`; a safer API could make trust requirements explicit in its function name or return shape, but changing semantics requires broader consumer review.
- **#386 and #128 are historical trackers.** #386 refers to a 2026-12-24 commit; #128's latest recorded run is from 2026-11-14. Current successful workflows do not close those records automatically, but neither issue proves a current main failure.

These are source/issue-level findings, not a penetration test. No evidence of actual key theft or compromise was found in this pass.

## 9. Decision

Do not expand the number of named “intelligence” modules yet. The highest-value work is integration and verifiability: establish one tested user-facing execution path, one explicit evidence/receipt contract, clear memory boundaries, and a reproducible discovery pipeline with a hidden evaluator.

The immediate research priority is T13 generic feature extraction and sealed evaluation, while security issues #124/#126/#131 and the main product integration remain parallel audit tracks.

## 10. Primary source references

- [Repository baseline](https://github.com/MILANA808/milana808.github.io/tree/e760d411ac00115c094f0b7da83a466aac78f217)
- [README](../README.md)
- [System map](../AKSI-SYSTEM-MAP.md)
- [Product baseline](../docs/AKSI-PRODUCT-BASELINE-2026-11-15.md)
- [Structure discovery README](structure-discovery/README.md)
- [Discovery implementation](structure-discovery/discovery.js)
- [Python DFS](lattice-lab/signed_sum_solver.py)
- [T13 source audit](lattice-lab/T13_REAL_PYTHON_DFS_DISCOVERY_AUDIT.md)
- [T13 blind protocol](lattice-lab/T13_BLIND_DFS_DISCOVERY_PROTOCOL.md)
- [Ed25519 audit](../docs/ED25519-SECURITY-AUDIT-2026-12-03.md)
- [Open security issue #124](https://github.com/MILANA808/milana808.github.io/issues/124)
- [Open security issue #126](https://github.com/MILANA808/milana808.github.io/issues/126)
- [Open security issue #131](https://github.com/MILANA808/milana808.github.io/issues/131)\n- [Current receipt verifier](https://github.com/MILANA808/milana808.github.io/blob/main/aksi-receipt.js)\n- [Current LLM router](https://github.com/MILANA808/milana808.github.io/blob/main/aksi-llm.js)\n- [Current Bot Cortex password flow](https://github.com/MILANA808/milana808.github.io/blob/main/aksi-bot.js)
