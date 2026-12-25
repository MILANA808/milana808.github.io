# AKSI Architecture Map — Pass 1

**Baseline:** `e760d411ac00115c094f0b7da83a466aac78f217`  
**Status:** architecture map derived from repository structure and documented contracts; call-graph verification remains in progress.

## 1. Intended system boundaries

```text
                         USER / BROWSER
                               |
                               v
                  github.io PRODUCT / CONTROL PLANE
        +----------------------+----------------------+
        |                      |                      |
        v                      v                      v
   UI / ROUTES            CHAT / ANSWER            LOCAL STATE
   index.html             answer router            IndexedDB
   product pages          native generator         localStorage
   research pages         calculator               session state
        |                      |                      |
        +----------------------+----------------------+
                               |
                               v
                 POLICY / ORCHESTRATION / ADAPTERS
          core-v3 | unified runtime | agent planner
          agent runtime | cognitive modules | tools
                               |
                +--------------+---------------+
                |                              |
                v                              v
        KNOWLEDGE / EVIDENCE              OPTIONAL EXECUTION
        semantic graph                    Milana-backend
        symbolic rules                    APIs / workers
        RAG / web evidence                model gateway
        claim/evidence links              browser/web adapters
                |                              |
                +--------------+---------------+
                               |
                               v
                    VERIFY / RECEIPT / CRYPTO
             evidence assessor | passport | VAI
             receipt | SHA-256 | Ed25519 / ECDSA
                               |
                               v
                  USER-REVIEWABLE RESULT / LOG

    RESEARCH TRACKS (parallel, not automatically in product path)
    +----------------------+---------------------------+
    | Structure discovery  | Python DFS / trace        |
    | exact rational RREF  | independent trace checker  |
    | finite cert verifier | Lean formalization         |
    | blind experiments    | sealed T13 evaluator       |
    +----------------------+---------------------------+
```

## 2. Canonical ownership stated by project documentation

- **Control plane:** `MILANA808/milana808.github.io` — public UI, browser-local behavior, public contracts, evidence/proof protocols, tests and docs.
- **Execution plane:** `MILANA808/Milana-backend` — server API, agent workers, discovery/web/browser adapters, durable task state and model gateway.
- **Optional local runtimes:** WebLLM/WebGPU, browser-local computation and constrained native components.
- **Research-only components:** lattice lab, structure discovery, blind experiments, Lean projects and benchmark tooling.

These boundaries are documented in `AKSI-SYSTEM-MAP.md` and README. They are not yet a verified complete runtime call graph.

## 3. Evidence and proof lifecycle

Intended sequence:

```text
TASK
  -> INTENT / AUTHORIZATION
  -> PLAN
  -> TOOL OR MODEL EXECUTION
  -> RAW OBSERVATIONS
  -> SOURCE / DATA PROVENANCE
  -> CLAIMS AND EVIDENCE ASSESSMENT
  -> POLICY GATE
  -> DECISION / RECEIPT
  -> SIGNATURE AND HASH
  -> INDEPENDENT VERIFICATION
  -> USER REVIEW / MEMORY
```

Critical semantics:
- Search/retrieval provides candidate context, not support/refutation by itself.
- A claim is supported only when its cited source passage actually entails or supports it under a defined assessment procedure.
- Hashes establish content identity; signatures establish signer integrity only with an independently trusted key.
- A receipt is an audit artifact, not proof that the underlying decision is factually correct.
- Memory is state, not evidence of truth; each memory item needs provenance, scope and conflict handling.

## 4. Actual module families found

| Family | Representative paths | Current status |
|---|---|---|
| Main browser product | `index.html`, `aksi-app.js`, `aksi-client-boot.js`, product route pages | Implemented; route integration audit open |
| Answer and language | `aksi-answer-router.js`, `aksi-native-language-core.js`, `aksi-rag.js`, `aksi-web-evidence.js` | Constrained components; not a general LLM |
| Core/runtime generations | `aksi-core.js`, `aksi-core-v3.js`, `aksi-unified-runtime.js`, `aksi-cognitive-runtime.js`, `aksi-agent-runtime.js` | Multiple generations; canonical active path not yet fully traced |
| Agents | `aksi-agent-planner.yml`, `aksi-agent-orchestrator.yml`, `aksi-agent-runtime.js`, `tests/aksi-agent-*.test.cjs` | Partial executable orchestration and CI; autonomy boundary needs E2E validation |
| Knowledge/reasoning | `aksi-semantic-reasoning.js`, `aksi-symbolic-inference.js`, knowledge base and concept graph | Curated/explicit knowledge |
| Memory | `aksi-memory.js`, `aksi-q-site-memory.js`, secure memory/vault modules | Multiple stores; consolidation and privacy audit needed |
| Evidence/receipts | `modules/evidence-passport.js`, `aksi-evidence-kernel.js`, `aksi-receipt.js`, `aksi-vai-receipts.js` | Several overlapping receipt/evidence formats |
| Cryptography | `aksi-crypto-provider.js`, `tools/aksi-seal.mjs`, browser Seal/Trust/PQ modules | Real primitives in parts; trust/key lifecycle still needs audit |
| Research discovery | `research/structure-discovery/` | Exact finite candidate discovery |
| Python/Lean research | `research/lattice-lab/` | Solver, trace pipeline and formal model; refinement gap remains |
| CI / quality | `.github/workflows/` | 55 YAML files in tree; check overlap, stale checks and workflow ownership |

## 5. Known integration risks

1. **Runtime multiplicity:** several core/runtime/orchestrator generations exist. Avoid adding another until canonical call paths are mapped.
2. **Memory multiplicity:** browser-local stores and profiles may diverge in schema, retention, encryption and export/delete behavior.
3. **Evidence/receipt multiplicity:** VAI, decision receipt, passport, proof and seal paths need one canonical verification contract and migration adapters.
4. **Crypto trust anchors:** current `aksi-receipt.js` falls back to an embedded receipt key and can return `ok: true` with `signer_trusted: false`; callers must check both and pin a fingerprint for trusted identity.
5. **Control vs execution:** frontend code and workflow green status do not prove backend deployment health or durable task completion.
6. **Research/product separation:** mathematical experiments do not automatically become production product capabilities.


## 6.1 Verified homepage/chat path (source inspection)

`index.html` loads both `aksi-unified-runtime.js` and `aksi-unified-adaptive-core.js`, but these are not the same layer:

- `system/aksi-boot.js` builds `AKSISystemKernel`, registers the evidence/router/agent modules and exposes `AKSIAgent`.
- The inline `index.html` chat handler first tries the local system-kernel/agent plan and routes the first action through `AKSIAnswerRouter.answer`.
- A handled router result is returned directly to the chat UI.
- Otherwise, the handler falls through to `AKSI_UNIFIED_CORE.answer`, with a local DNA/topology generator fallback on core error.
- Explicitly loaded WebLLM is an optional browser model path.
- The static page's backend helper intentionally throws and the remote backend branch is guarded by `if(false)`. The configurable `AKSI_UNIFIED` API gateway is loaded, but no call from this main chat handler to `AKSI_UNIFIED.runTask` was found in the inspected source.

This establishes that the default homepage is a local multi-path application. It does not establish that the separate backend execution plane is active in the public chat.

## 7.1 Consequence

The next integration audit must compare outputs and behavior across the agent/router and unified-core branches, identify when each is selected, and test abstention/error behavior. A canonical single path should be chosen only after these paths are fully characterized. Do not add a third orchestration layer.

## 8. Next mapping step

Build a source-level call graph for one canonical user journey:

`index.html -> boot -> chat submit -> intent route -> answer source -> evidence assessment -> receipt -> verifier -> memory`.

For each edge, record exact import/call site, runtime condition, tests, and failure/abstention behavior. Then map secondary routes and legacy adapters. Do not claim end-to-end integration until browser E2E exercises this exact chain.
