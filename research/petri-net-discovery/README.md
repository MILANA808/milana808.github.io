# AKSI T14 — semantic conservation pilot on Petri nets

**Status:** four-run finite post-discovery sealed-holdout pilot plus fixed-budget exact-solver parity benchmark; not an external replication, not a universal theorem, and not a novelty claim.

## Why this target

T13.3 successfully challenged candidate relations on signed-sum DFS traces, but the surviving relations were representation identities (path depth and stack-frame indexing). T14 moves to a different mathematical object: a Petri net, whose state is a marking (token count at each place) and whose transitions change those counts.

The target property is a weighted place-conservation law. For a weight vector (w), marking (m), and transition delta (Delta), the candidate is

[
  sum_i w_i Delta_i = 0,
]

which implies that a firing preserves the weighted marking total:

[
  sum_i w_i(m_i+Delta_i)=sum_i w_i m_i.
]

This is a standard Petri-net P-invariant concept. AKSI is testing its own discovery/validation pipeline on this semantic domain; it is not claiming to invent the concept.

## What the pilot does

- Reuses the existing exact-rational/BigInt linear nullspace engine; no duplicate discovery engine is introduced.
- Gives the discovery call only opaque place identifiers and transition-delta observations from Network A.
- Recovers the unique one-dimensional candidate from ten generated training transitions (four independent kernel-basis rows plus six random integer combinations).
- Checks the recovered candidate against a different transition set from Network B, which is withheld from candidate generation.
- Executes a concrete enabled firing sequence and checks that the weighted marking total is unchanged.
- Adds a mutation that violates conservation and requires the independent residual checker to reject it with an explicit counterexample.
- Includes a tempting unweighted token-count candidate and verifies that it is rejected.

Run:

```sh
node --test research/petri-net-discovery/*.test.cjs
```

## Evidence boundary

The test interprets each transition delta `Δ` as the canonical no-self-loop Petri transition with input marking `preᵢ = max(-Δᵢ, 0)` and output marking `postᵢ = max(Δᵢ, 0)`; it explicitly checks `marking ≥ pre` before every firing. The test is deterministic and its fixtures are visible in the repository. It is therefore a **cross-domain finite regression pilot**, not a sealed or independently authored blind benchmark. The target coefficients can be inferred from the test fixture by a reader; no secrecy is claimed.

The test establishes only that the existing candidate generator recovers the expected nullspace vector on these rows, that the candidate passes the listed second-network transitions, and that the supplied mutation is rejected. It does not prove all Petri-net executions preserve the quantity, and it does not prove that the Python/JavaScript implementation is equivalent to a formal Petri-net semantics.

## Formal result — verified on exact source SHA 8a26b4071ba7b22a0e08b300161896299bb4f02d

The module `research/lattice-lab/formal/PetriNetInvariant.lean` contains:

- `AksiPetriNet.one_step_conservation`: a generic one-step weighted-total preservation theorem.
- `AksiPetriNet.sequence_conservation`: preservation across an arbitrary finite list of integer transition deltas, assuming each delta has zero weighted total.

The proof is parameterized by arbitrary finite place count, integer weights, initial marking, and transition-delta list. It was compiled with the pinned Lean toolchain; the theorem-specific axiom report passed the repository allowlist. The exact source SHA passed all 19 check-runs, including `lake build --wfail`, LeanChecker, full axiom audit, theorem-specific axiom check, placeholder scan, Velvet and Python regression.

Evidence: [Automated proof pipeline](https://github.com/MILANA808/milana808.github.io/actions/runs/52882091733), [T14 pilot tests](https://github.com/MILANA808/milana808.github.io/actions/runs/52882091745), [exact source commit](https://github.com/MILANA808/milana808.github.io/commit/8a26b4071ba7b22a0e08b300161896299bb4f02d).

**Scope:** the theorem proves preservation conditional on the zero-weighted-delta premise. It does not prove that arbitrary observed networks satisfy that premise, that a real implementation refines this model, or that the candidate is universally valid beyond the transitions checked.

## Post-discovery sealed holdout — run 52883571903

The evaluator ran only after the isolated discovery job completed. The training artifact did not include the weight vector; it contained opaque coordinate names, ten transition deltas, and a SHA-256 commitment. The vector is mathematically recoverable from the training matrix, so no claim is made that it was cryptographically hidden from a solver.

- Discovery container visible-file set: exactly the CLI, existing `discovery.js`, runner, and `training.json`. The evaluator, generator, workflow, tests, seed, and holdout files were absent.
- Container restrictions: network disabled, read-only source/root filesystem, separate writable output mount, UID 65534, all capabilities dropped, no-new-privileges, 512 MB memory, one CPU, 64 process limit.
- Discovered candidate: `[14, 23, 21, 9, 22]`; independent Python Fraction-RREF found the same unique primitive nullspace vector and verified the training commitment.
- Network A: 32/32 fresh post-discovery transitions passed with zero residual.
- Network B: 32/32 fresh transitions passed after coordinate permutation `[1, 4, 2, 0, 3]`.
- Both networks had no training-transition overlap (up to sign); both canonical Petri firing sequences were enabled and preserved the weighted total.
- Mutation control rejected a changed transition with residual `14`; the unweighted all-ones candidate was rejected.
- Holdout seed SHA-256: `d91900f27966679b620487cb3c03ecc90a9abec4ff8aaf62302bad2e7f529408`.
- Evaluation SHA-256: `1f6348ef7055e4c5736565b0ce4f66291b92a4646ed36bf236d59de9625a74ff`.
- The raw holdout rows were not uploaded. The reproduction seed and metadata were released only after evaluation.

Evidence: [sealed workflow run](https://github.com/MILANA808/milana808.github.io/actions/runs/52883571903), [exact source commit](https://github.com/MILANA808/milana808.github.io/commit/499149bf3fd66ae00cfb636a8bb661cd2b790a58).

## Second run — fresh random training and holdout, run 52884111593

A second run used a new CSPRNG-generated training network and a new post-discovery holdout; it did not reuse the first run's data.

- Discovered candidate: `[11, 22, 12, 14, 15]`; independent Fraction-RREF recovered the same unique nullspace vector and verified the commitment (rank 4, nullity 1).
- Network A: 32/32 new transitions passed with zero residual.
- Network B: 32/32 passed after coordinate permutation `[3, 4, 1, 0, 2]`.
- Both firing sequences were enabled; no training-transition overlap; mutation rejected with residual `11`; all-ones candidate rejected.
- Holdout seed SHA-256: `4eb3e70655c614d277c0fe56d54af13eab5ef08902c4645a96565b39bac94adf`.
- Evaluation SHA-256: `cfaf3914a8770ce9741eac25120e090e360d361f09d54ac739a3da07e5fb3f39`.
- Exact source SHA `0a86c7e71409d1012e7cc29cc8bda495deecfc1d`: 25 SUCCESS, one expected SKIPPED, zero failures; every check-run head SHA matched.
- Evidence: [second sealed workflow run](https://github.com/MILANA808/milana808.github.io/actions/runs/52884111593), [source commit](https://github.com/MILANA808/milana808.github.io/commit/0a86c7e71409d1012e7cc29cc8bda495deecfc1d).

Three runs now cover 192 fresh post-discovery transitions in total. This remains a small finite pilot, not a statistically adequate reliability estimate.

## Third run — fresh random training and holdout, run 52884720731

The third workflow run used a new CSPRNG-generated training network and fresh post-discovery holdout. It completed successfully on exact source SHA `3bc7a437f9b6cf72f491196c44e44ab232a2b31a`.

- Discovered candidate: `[12, 8, 13, 21, 3]`; independent evaluator accepted the candidate against its independently reconstructed nullspace.
- Network A: 32/32 fresh transitions passed.
- Network B: 32/32 passed after coordinate permutation `[3, 4, 1, 0, 2]`.
- Mutated transition rejected; unweighted all-ones candidate rejected.
- Holdout seed SHA-256: `5155e042e490f013f799b49a235d8120594c2d558fc4cb283f93d5d1f9082c55`.
- Evaluation SHA-256: `365889aa268ba6f76c4cca4d479ebafc2de5725cda9f2ef0e0ee92862312db38`.
- Exact source SHA checks: 26 total, 25 SUCCESS, one expected SKIPPED, zero failures; every check-run head SHA matched.
- Evidence: [third sealed workflow run](https://github.com/MILANA808/milana808.github.io/actions/runs/52884720731), [exact source commit](https://github.com/MILANA808/milana808.github.io/commit/3bc7a437f9b6cf72f491196c44e44ab232a2b31a).

Four runs now cover 256 fresh post-discovery transitions. The four seeds and holdouts are finite generated samples from one Petri-net invariant family; this does not establish a robust success-rate estimate or unrelated-domain transfer.

## Acceptance gates before calling this a discovery result

1. **COMPLETED on four source SHAs**: `499149bf3fd66ae00cfb636a8bb661cd2b790a58`, `0a86c7e71409d1012e7cc29cc8bda495deecfc1d`, `3bc7a437f9b6cf72f491196c44e44ab232a2b31a`, and `f21f4dcd65cd697d5e225391f0a87ab2050cd99a` each passed 25 SUCCESS, one expected SKIPPED, zero failures; every check-run head SHA matched its exact source SHA.
2. **COMPLETED for four finite runs**: a CSPRNG holdout was generated after discovery; generator/evaluator/seed/holdout were absent from the discovery container; raw holdout rows were not uploaded.
3. **COMPLETED for four finite runs**: an independent Fraction-RREF evaluator derived the expected candidate, verified each commitment, and checked 256 fresh transitions across four distinct training/holdout seeds with recorded hashes/provenance.
4. **COMPLETED**: generic one-step and finite-sequence conservation theorems compile in Lean; theorem-specific axiom check, full Lean build/checker/axiom audit and placeholder scan pass on exact source SHA `f21f4dcd65cd697d5e225391f0a87ab2050cd99a`.
5. **COMPLETED for four same-family transfers**: each separately generated Network B, with its own coordinate permutation, passed 32/32 fresh transitions and mutation controls (128/128 Network B transitions combined). This is not transfer to an unrelated domain.
6. **COMPLETED — parity only**: fixed-budget benchmark compared the existing JavaScript BigInt RREF engine and independent Python Fraction-RREF oracle on 25 identical matrices (560 rows total), with 25/25 exact matches and zero all-ones false acceptances. Both are exact RREF implementations; this is not an algorithmic superiority comparison.
7. **PENDING**: broaden fresh-seed trials with a justified sample size and transfer the certificate pipeline to a genuinely different state-semantics family; connect emitted certificates to actual Lean transition premises.
8. Do not claim novelty: P-invariants and nullspace-based Petri-net conservation analysis are established prior art. Any contribution must be a measured improvement in the end-to-end discovery/proof/transfer workflow.

## Explicit non-claims

- Four post-discovery finite holdouts have been run; they are not external replications or universal results.
- The generic conditional Lean preservation theorems are included; they do not establish that an arbitrary network satisfies the zero-weighted-delta premise.
- No arbitrary semantic feature extraction is claimed: place token counts are the declared domain coordinates.
- No universal Petri-net analysis, completeness of the candidate search, or transfer to an unrelated domain is claimed. Four runs are insufficient for a robust statistical success-rate claim.
- No new mathematical result or novelty is claimed; the benchmark exercises established P-invariant theory.

## Fixed-budget solver parity benchmark

Run:

```sh
python research/petri-net-discovery/t14_baseline_benchmark.py --output /tmp/t14-baseline-benchmark.json
```

The benchmark creates 25 deterministic full-rank integer matrices across widths 5, 8, 12, 16 and 20, with the same fixed row budget for each width. It gives identical matrices and feature ordering to the existing JavaScript BigInt discovery engine and the independent Python `Fraction` RREF oracle, repeats each exact solve three times, compares primitive nullspace candidates, and checks that the all-ones trivial candidate is not accepted. The input manifest and report are SHA-256 bound.

**Interpretation boundary:** both implementations solve the same exact RREF/nullspace problem. This is a cross-implementation correctness/parity and engineering-timing check, not an independent algorithmic competitor, a search-quality test, or evidence that AKSI outperforms established linear algebra. Runtime figures depend on the CI runner and language runtime. The deterministic fixtures are public and are not a sealed holdout.


## Fourth sealed run and exact-source verification

- Exact source SHA: `f21f4dcd65cd697d5e225391f0a87ab2050cd99a`; full CI: 25 SUCCESS, one expected SKIPPED, zero failures. All 26 check-run head SHAs matched this exact SHA.
- Sealed run [52893454023](https://github.com/MILANA808/milana808.github.io/actions/runs/52893454023): candidate `[16,14,19,12,17]`; Network A 32/32 and Network B 32/32 passed; Network B permutation `[1,3,4,2,0]); both firing sequences enabled; mutation residual `16` rejected; unweighted candidate rejected.
- Seed SHA-256: `abdb7dc1e9996bca6f970fd7aff17efa81002c2df7f34a7234f7340e0d1a8397`; evaluation SHA-256: `3ac5c10f4f38689a4aa1078ee4c7d1fb0419513c7c97ae17641ef9afb6b6925a`.
- Exact proof run [52893454071](https://github.com/MILANA808/milana808.github.io/actions/runs/52893454071): `lake build --wfail` completed 8,926 jobs; LeanChecker passed; full axiom audit covered 1,528 declarations within the allowlist; all six PetriNet theorem axiom checks passed; no `sorry`, `admit`, or `sorryAx` found.
- The expected skipped job is `register_from_owner_issue`, gated on an `issues.opened` event from the owner with a matching request title; it is not applicable to pull requests.

## Fixed-budget benchmark result

- Run [52893453862](https://github.com/MILANA808/milana808.github.io/actions/runs/52893453862) passed 25/25 deterministic matrices across widths 5, 8, 12, 16 and 20 (560 rows total), three repeats each, exact JS/Python candidate parity, and zero all-ones false acceptances.
- JS BigInt RREF mean: 7.866638 ms; Python Fraction RREF mean: 7.77233 ms on the same runner. No general performance ranking is claimed.
- Report SHA-256: `d9a0488bc5e7cc2fd6d22607053f0f62565e03acc164290663f671faa8c9a319`.


## Cross-family transfer pilot — integer-pair reversible rewrites

**Exact source SHA:** `92485275f7fcf51c4ab2fbcd1404857fee43d17d`. This is a finite, deterministic transfer pilot from Petri-net markings to a different state semantics: integer pairs acted on by three reversible moves (`flip-x`, `flip-y`, `swap`).

- The existing exact discovery engine received transition-delta rows over the explicit feature basis `[x, y, x^2, x*y, y^2]`.
- Training observations had rank 4 and nullity 1; the unique recovered coefficient vector was `[0, 0, 1, 0, 1]`, i.e. the quadratic energy (x^2+y^2).
- A disjoint public deterministic state list supplied 48 held-out move transitions; all 48 had zero residual.
- A translation mutation was rejected (residual 23), and the linear `x+y` control was rejected.
- Certificate SHA-256: `2882573d5d5103a27abea8b57f6e788b96061c197331e485c8e916984fa89a64`.
- The certificate was checked for its canonical SHA-256, converted to Lean, and compiled with `-DwarningAsError=true`. Four generated theorems — `discovered_certificate_eq_energy`, `step_preserves_energy`, `sequence_preserves_energy`, and `discovered_certificate_preserves_sequence` — each reported only `[propext]`.
- Exact-SHA workflow run [52896482430](https://github.com/MILANA808/milana808.github.io/actions/runs/52896482430) passed the generated-certificate compile and theorem-specific axiom gate.

**Limitations:** this is a public deterministic finite fixture, not a sealed holdout or external replication. The JS move definitions and Lean move definitions are currently duplicated rather than derived from one mechanically checked shared semantics; therefore the runtime-to-Lean refinement gap remains. The experiment demonstrates a narrow cross-family pipeline smoke test, not a new mathematical invariant or broad transfer capability. The energy (x^2+y^2) and its invariance under sign flips and coordinate swap are elementary established mathematics.

## Exact-SHA verification — 92485275f7fcf51c4ab2fbcd1404857fee43d17d

- All 26 check-runs completed on this exact SHA: 25 SUCCESS, one expected SKIPPED (`register_from_owner_issue`), zero failures; every check-run `head_sha` matched.
- Automated proof pipeline: `lake build --wfail` completed 8,926 jobs; LeanChecker passed; full axiom audit covered 1,528 declarations within `[propext, Classical.choice, Quot.sound]`; all six PetriNet theorem-specific axiom reports passed.
- The generated state-rewrite certificate compiled; all four generated theorem axiom reports were `[propext]`. POP recognizer audit rejected no allowed-list violations; Python DFS trace compiled as Lean data; placeholder scans found no `sorry`, `admit`, or `sorryAx`.
- Velvet mutable DFS pilot build completed 8,964 jobs. Structure Discovery Lean build completed 8,926 jobs and its placeholder scan passed.
- T14 Petri sealed run [52896482415](https://github.com/MILANA808/milana808.github.io/actions/runs/52896482415) passed prepare-training, isolated discovery, and independent evaluation. Evaluation SHA-256: `8885f81c6af26c16f25509c82d030243830cc38b520b6ea6d56de40334802694`; seed SHA-256: `9113e14d3368ba56a3653320cccd1f245fdbbd9937aa0e737b616b33f945d27b`. Network A and B passed; mutation and unweighted controls were rejected.
- Fixed-budget parity benchmark [52896482380](https://github.com/MILANA808/milana808.github.io/actions/runs/52896482380): 25/25 matrices, 560 input rows, zero mismatches, zero all-ones false acceptances. JS BigInt RREF mean 7.373328 ms; Python Fraction RREF mean 6.970662 ms on that runner only. Report SHA-256: `3828898ba336dd2700f2beb6fbae7664efb88173567638f7c6305892e014cc7b`.

**Acceptance boundary:** the Petri-net theorem remains conditional on balanced weighted deltas and enabled transitions. The new state-rewrite proof is for exactly the three Lean-defined moves. No novelty, universal completeness, external replication, or runtime-to-Lean refinement is claimed.


## Shared state-rewrite semantics and certificate hardening

The integer-pair pilot now uses `t14_state_rewrite_spec.json` as its single declarative move source. The JavaScript transition interpreter reads this manifest, includes its raw SHA-256 in the discovery certificate, and the Python Lean generator requires the same manifest hash before emitting Lean constructors and transition equations. This removes the separately hand-maintained JS and Lean move lists.

The generator also checks the certificate digest, manifest digest, semantic family, exact feature ordering, bounded canonical integer coefficients, unique training nullspace, full zero-residual holdout count, and negative-control flags before emitting Lean. Adversarial unit tests cover payload tampering, a rehashed wrong candidate, post-certificate spec changes, feature-order changes, invalid move indices, and failed holdout gates.

**Remaining boundary:** the shared manifest reduces semantic drift but does not by itself constitute a formal proof of the JavaScript interpreter's parser/runtime behavior. That requires a separate refinement proof or an independently verified interpreter. No broader scientific transfer claim follows from this engineering hardening.
