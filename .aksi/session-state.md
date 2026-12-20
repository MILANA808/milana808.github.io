# AKSI session handoff

**Snapshot date:** 2026-12-20  
**Canonical product repository:** `MILANA808/milana808.github.io`  
**Canonical backend:** `MILANA808/Milana-backend`  
**Protocol:** `AKSI-VAI/1`

## Current verified architecture references

- Product/control-plane map: `docs/AKSI_REPOSITORY_UNIFICATION.md`
- Product snapshot and limits: `docs/AKSI-PRODUCT-BASELINE-2026-11-15.md`
- Contributor/test instructions: `CONTRIBUTING.md`
- Backend API contract: `Milana-backend/docs/AKSI_UNIFIED_CORE_CONTRACT.md`
- Formal pipeline: `.github/workflows/aksi-automated-proof-pipeline.yml`

The repository's architecture document explicitly says its runtime flow is a target contract: every edge needs a passing integration test before it can be called connected.

## Active formal task

PR #429 is the A2 DFS invariant-preservation draft. The last inspected workflow run was #313 (run ID `50526312487`): Python regression passed, Velvet pilot passed, Lean build failed. LeanChecker and axiom audit were skipped. The exact diagnostics and constraints are in `.aksi/feature_list.json`.

**Do not** change the Python implementation, frozen Lean definitions, or start reachability work while this gate is blocked. Do not merge PR #429. The approved base SHA remains `0f376fb8f9c005e580725db95d6c67ceba505bb5`.

## Backend observations

- `app/core/llm.py` exposes an LLM gateway with explicit `AKSI_GENERATION_MODE`; default is `offline`. Local Ollama is opt-in. The `auto` mode can call configured paid API providers and must remain disabled; AKSI work must not depend on paid neural-network services.
- `app/api/chat.py` exposes `GET /api/chat/status`, chat streaming, and session backup endpoints.
- `main.py` assembles FastAPI routers and compatibility fallbacks. Import/route presence is not proof that every endpoint works.
- `render.yaml` contains generated secret settings and a configured `RESONANCE_SEED`; inspect its security semantics before changing it. Never print secret values or copy them into the frontend.
- Backend contract tests should use a local isolated test store; do not make deterministic CI depend on the live Render deployment.

## Next safe actions

1. Re-read PR #429's current head and latest CI run before touching A2.
2. Keep the failed A2 work isolated; repair one constructor branch per commit and rerun exact-head verification.
3. Separately inventory the Links Notation files and existing parser/serializer contracts before defining a unified grammar.
4. Add site-to-backend integration tests against the documented `AKSI-VAI/1` contract.
5. Only after a verified baseline exists, curate data for model post-training experiments.

This file is a handoff, not proof that the listed future tasks are implemented.
