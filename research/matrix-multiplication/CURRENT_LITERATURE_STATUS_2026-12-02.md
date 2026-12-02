# Matrix multiplication exponent — external status snapshot (2026-12-02)

This note corrects the research context for the AKSI Matrix Multiplication Lab. It distinguishes published/preprint claims from what the AKSI verifier itself establishes.

## Current primary-source picture

1. **OpenAI, 2026-10-02 — upper bound over the complex numbers.** The manuscript *An Upper Bound of 9/4 for the Matrix Multiplication Exponent* states that for every epsilon > 0, two n×n complex matrices can be multiplied in O_epsilon(n^(9/4+epsilon)) arithmetic operations, hence omega_C <= 9/4.
   - Source: https://github.com/openai/math/tree/main/preprints/Matrix-Multiplication-Nine-Fourths-October-2-2026
   - The manuscript gives an upper-bound argument, not a matching lower bound.

2. **Doğan, Lysikov, Sakabe, Walter, 2026-11-06 — upper bound over every field.** Their preprint *Tensor value and the 9/4 bound for matrix multiplication* gives an exposition and proof of the <= 9/4 upper bound valid over every field.
   - arXiv: https://arxiv.org/abs/2611.09716
   - This is an independent exposition of the upper-bound direction, not the new lower-bound direction.

3. **OpenAI, 2026-11-24 — exact-equality claim.** The preprint *The matrix multiplication exponent is nine fourths* claims omega = 9/4 over every field and gives a matching lower-bound argument for formal arithmetic circuits.
   - Source: https://github.com/openai/math/tree/main/preprints/The-matrix-multiplication-exponent-is-nine-fourths-November-24-2026
   - The repository's Lean scope note says the square exponent is formalized over every field for division-free programs computing formal polynomial identities; it also states the dual exponent alpha = 1/2 and a rectangular exponent formula.
   - Lean scope: https://github.com/openai/math/blob/main/lean/docs/107.md
   - Broader scope note: https://github.com/openai/math/blob/main/lean/docs/379.md

## Important qualification

The exact-equality manuscript and its Lean formalization are available primary sources, but this status snapshot is not a claim that the result has completed peer review or achieved universal expert consensus. A machine-checked Lean theorem is strong evidence about the formal statement proved by the checked code; an independent audit must still verify that the formal definitions and theorem statements faithfully encode the intended mathematical model.

The scope note lean/docs/379.md explicitly says that the paper's separate finite-size lower bound of at least ceil(n^(9/4)/2) nonscalar multiplication/division gates at each n >= 2 remains unformalized. Do not conflate that finite-size gate-count statement with the formalized asymptotic square-exponent statement.

## What AKSI's current verifier does — and does not — establish

The AKSI 0.1 verifier checks a finite bilinear decomposition exactly by testing every coefficient of the multiplication tensor on pairs of standard basis inputs. The Strassen 2×2 fixture passes 64 exact rational coefficient checks at rank 7.

This is a finite-dimensional upper-bound witness checker. It does **not** prove an asymptotic exponent lower bound, does not independently reproduce the November 24 proof, and does not establish omega = 9/4.

## Corrected AKSI research target

The open engineering/research task is no longer “discover whether omega is 9/4” as though no such claim exists. The responsible target is:

1. Pin an exact upstream revision of the November 24 source and Lean development.
2. Rebuild the relevant Lean targets with the upstream toolchain and record logs.
3. Independently audit the formal definitions, assumptions, axioms, theorem chain, and circuit model.
4. Compare the paper's prose claims with the exact formal statements, especially the lower-bound transfer and the role of division.
5. Produce a separate AKSI verifier/report that records what was reproduced, what was independently checked, and what remains unverified.

Any AKSI contribution must be described as a reproduction, audit, simplification, or genuinely new result — never as the discovery of an already published theorem.


## AKSI first-pass source audit (2026-12-02)

### Pinned upstream snapshot

The audit is pinned to OpenAI/math commit `92b516ef8e2abf66c3db7aa31438d3010bc7956f` (do not silently follow the moving default branch).

Relevant source files and Git blob SHA-1 values at that exact commit:

| File | Blob SHA-1 |
|---|---|
| `lean/ComparatorChallenges/MatrixExponent.lean` | `3dad39587df3a08b3904bf258eae27b863553e4b` |
| `lean/OAI/LinearAlgebra/MatrixExponent.lean` | `64cb92f8d36ab9b76c0c30d1cd373bb55e09e73a` |
| `lean/OAI/LinearAlgebra/MatrixExponent/FieldFormula.lean` | `0c58274aa1d0aa00a57628af9e87e0f39bc097c5` |
| `lean/OAI/LinearAlgebra/SpectralBooks/ExactExponent.lean` | `c0a1bc6519c86e87e9672b3cdf7b8e766acd3a37` |
| `lean/OAI/LinearAlgebra/SpectralBooks/SquareRankModel.lean` | `8dc111e7644c6a5c015091d1fb53332ee1762f05` |
| `lean/OAI/LinearAlgebra/SpectralBooks/RectangularCircuitModel.lean` | `b1b1b13a09aaa3d0bfce54a984b65d63a13b1f83` |
| `lean/OAI/LinearAlgebra/MatrixExponent/Realization.lean` | `92e7a7d713e59eabbf39d01f5ed5077c0f378330` |
| `lean/OAI/LinearAlgebra/MatrixExponent/BatchDescent/Hard.lean` | `745016a2a83accfb4a1ea5f8a0984c4488848c11` |
| `lean/OAI/LinearAlgebra/MatrixExponent/Rounds/Install.lean` | `6e537db6eec8017fdd39cac32a261b6b3bf2fd2c` |
| `lean/OAI/LinearAlgebra/MatrixExponent/Obstruction.lean` | `fd1ac07623df80ae1d7dc26cb2a4408cb17ba22e` |
| `lean/lean-toolchain` | `ba8ebf2dbaf6a668cd2a0e086186d6d569b69ff5` |
| `lean/lakefile.lean` | `8c6abf3b2d83b7f9240b97fa5c0354150d2896c5` |

The toolchain file specifies Lean 4.34.1. The Lake file pins Mathlib to `d13f23b723b8a846827a245b89c10fc7d3f11612` and contains custom dependency compatibility-patching logic. A clean-room build must therefore record the complete dependency checkout and patch state, not just the top-level Git commit.

### Formal theorem chain observed in source

The comparator-facing file `lean/ComparatorChallenges/MatrixExponent.lean` defines the formal arithmetic-program model and the target exponent, but its displayed theorem declarations are stubs with `sorry`. They are comparator statement interfaces, **not** the implementation proof.

The actual proof route visible in the pinned source is:

1. `SpectralBooks.ExactExponent.square_exponent` composes `formalOmega_square_eq_omega` with `MatrixExponent.omega_eq`.
2. `SpectralBooks.SquareRankModel.formalOmega_square_eq_omega` translates between the register-program model and the integral polynomial-circuit/tensor-rank model.
3. `MatrixExponent.FieldFormula.omega_eq` obtains `omega = 9/4` from `omega_eq_and_rigidity`.
4. `MatrixExponent.Realization.contact_of_installations` reduces the equality to two finite-prime-field ingredients: `BatchDescent.hard` and `Rounds.Installable`.
5. `Obstruction.contact_of_network_estimates` combines the tagged-hardness result with the installation/reduction result and transfers the conclusion from prime fields to every field.

This is a dependency map from reading source, not yet a line-by-line proof audit. In particular, the critical mathematical burden is concentrated in the finite-field tagged-hardness and network-installation/compression chain, together with the prime-field transfer. The top-level theorem alone is not an adequate audit target.

### Scope boundary confirmed from upstream documentation

The formal scope note says the asymptotic square exponent is 9/4 and that allowing division preserves that square exponent. It separately says the manuscript's per-size lower bound `ceil(n^(9/4)/2)` on nonscalar multiplication/division gates for every `n >= 2` remains unformalized. We must keep these two claims separate.

The upstream formalization catalogue at the pinned revision says `review.status: unchecked` and `automation.method: agent`. An external machine-checking report exists, but it explicitly distinguishes successful checking of the formal statement from human mathematical peer review. Therefore neither “the mathematics is peer-reviewed” nor “every headline finite-size claim is machine-checked” is supported.

### AKSI verification status

- Source revision and the theorem chain above: inspected through GitHub source retrieval.
- Clean-room build of the full upstream Lean project by AKSI: **not yet performed**.
- Independent proof-kernel replay by AKSI: **not yet performed**.
- Human mathematical audit of the critical lower-bound argument: **not yet completed**.
- AKSI verifier CI: no workflow run or status check was returned for current PR head `a59b9e4531979f5233b2b5011307698c08f52402`; the workflow's tests must not be described as CI-passing yet.

Next work should follow the critical proof route in dependency order, beginning with `Rounds.Installable` and `BatchDescent.hard`, then trace the reduction into `omega_eq`. Record every theorem statement, imported axiom, field/characteristic assumption, and any unformalized bridge. Do not edit or merge `main` as part of this audit.


## Critical-node audit: tagged hardness and processor resistance (2026-12-02)

Pinned to the same upstream revision `92b516ef8e2abf66c3db7aa31438d3010bc7956f`.

Additional exact source files inspected:

| File | Blob SHA-1 |
|---|---|
| `lean/OAI/LinearAlgebra/MatrixExponent/Tagged/Hard.lean` | `ad98f152c5b239ef71f5c4eecb42ab1c9b720048` |
| `lean/OAI/LinearAlgebra/MatrixExponent/Tagged/Tags.lean` | `215a345a1a192a5d7223898bcfcaea68bb1b6fb2` |
| `lean/OAI/LinearAlgebra/MatrixExponent/Tagged/Reduction.lean` | `a669b05dd3d2429014e5f7e407edf946fffd8137` |
| `lean/OAI/LinearAlgebra/MatrixExponent/Processor/Resistance.lean` | `f52a2f5ef223a721bc357260fcd4b65bd9377950` |
| `lean/OAI/LinearAlgebra/MatrixExponent/Processor/Handle.lean` | `9dc0d0d3c06ea6e34dca3b92bafd11659dcc069a` |
| `lean/OAI/LinearAlgebra/MatrixExponent/Processor/WindowSize.lean` | `ff3e50f514926598b66ebdb8d16a13401a6ee193` |
| `lean/OAI/LinearAlgebra/MatrixExponent/Processor/LocalBank.lean` | `580364b7ccada19b67d20a2476a8c3df9af04aa7` |
| `lean/OAI/LinearAlgebra/MatrixExponent/Diagonal/Replay.lean` | `099625c9588c4821645e1a4ce735d94ce7c30f6` |

### What the hard lemma actually says

`Tagged.Hard F` is an eventual lower bound: there exists `σ > 0) such that, for all sufficiently large widths `w`, every network computing the tagged permutation predicate needs at least

`2^w * w * w^σ`

network cost. The tag is a permutation predicate: the proposed rows must be a permutation of the input rows after the inputs are labeled by their binary positions.

`Tagged.tag_of_distinct` reduces a network for independent-list distinctness to a batch of independent tagged-permutation checks, with an explicit additive overhead `3 * t * listBits (w + 1)`. The signed dummy-flag identity is proved algebraically over an arbitrary field in the source; it is not restricted to characteristic zero.

### Processor-resistance route

The source theorem chain is explicit:

- `Processor.control` constructs a controller for a finite field.
- `Processor.resists` obtains `Diagonal.Resists F (Cheap F K q)` from that controller.
- `Processor.hard_of_descent` converts any assumed cheap diagonal descent into a contradiction with resistance, yielding `Tagged.Hard F`.
- `BatchDescent.Hard.hard` supplies the descent assumption by contradiction from `compilation_of_encoded (encoded bad)`.

This makes the lower-bound mechanism more concrete: an assumed cheaper network is transformed into a structured processor implementation; the controller/resistance theorem says such implementations cannot exist at the required cost; hence tagged permutation networks must be expensive. The reduction from list-distinctness then supplies the combinatorial hardness used by the matrix-exponent obstruction.

### Installability route and remaining audit boundary

`Rounds.Installable F` is a uniform quantified construction, not a single numerical estimate. It ranges over small positive parameters `δ, β`, chooses a design and a finite field extension, and requires installations uniformly over all permitted working fields, diagrams, label budgets, arities, and sufficiently large input sizes. `Installable.reduction` turns it into `ArityReduction F`; `Obstruction.contact_of_network_estimates` combines this with tagged hardness to exclude a smaller exponent.

This inspection confirms the formal dependency architecture, but it does **not** independently validate every combinatorial and asymptotic lemma inside the processor controller, batch compiler, sphere/spectral pricing, assembly, shaving, and network installation. Those are the remaining mathematical audit surface. No counterexample or proof gap has been found in this pass; absence of a found gap is not a proof of correctness.

### Evidence and scope clarification

A public independent audit report by Carlos Toledo describes a sealed-rule machine-checking result for the formal claim and explicitly says that it certifies the formal statement, not human mathematical peer review. Its report says the critical lower-bound argument was read but not fully human-verified, and points to the list-distinctness lower bound as the first mathematical place to challenge. This is a separate external audit, not an AKSI-run verification.

Primary source: https://carlostoledo.co/omega/

The official upstream README says the per-size lower bound `ceil(n^(9/4)/2)` on multiplication/division gates is in the manuscript, while the Lean scope is the asymptotic square exponent for division-free formal polynomial circuits (with a separate theorem that division does not change the square exponent). Do not report the per-size bound as Lean-formalized.

### Current AKSI status after this pass

- Exact upstream source revision pinned.
- The two main branches of the lower-bound proof mapped down to `Tagged.Hard` and `Rounds.Installable`.
- The tagged-permutation reduction and processor-resistance chain inspected at source level.
- No independent clean-room Lean build or kernel replay by AKSI yet.
- No independent full mathematical proof audit yet.
- No new theorem or counterexample discovered in this pass.


## Installability theorem producer (2026-12-02)

Further source inspection at pinned upstream revision:

- `lean/OAI/LinearAlgebra/MatrixExponent/Rounds/Installation.lean`
- Git blob SHA-1: `0e8e5b5bb9743626f2c83e3dcb3cf98a28d39ec5`

The theorem `Rounds.installable` is not an unproved axiom or a supplied hypothesis at the top level. It is constructed from:
1. `Rounds.installable_of_controller F h`, using a shared-price hypothesis over the algebraic closure;
2. `Rounds.SphereScale.controlled K s hs p l b`, supplying the finite-field controller estimate.

The companion `compression_of_square_saving` shows the contrapositive role: assuming `omega F < 9/4` yields a compression result via `shared_of_saving`; the network/processor hardness then excludes the simultaneous compression. This makes the proof's central contradiction architecture explicit:
- cheap matrix multiplication would imply a shared spectral price;
- shared price yields sorting and a uniform installable compression;
- compression conflicts with the independently derived tagged-permutation/list-distinctness hardness.

This is still a source-level dependency audit. The controller and sphere-scale estimates have not yet been independently reconstructed outside Lean or clean-room rebuilt by AKSI.


## Third-pass audit: the combinatorial lower-bound interface (2026-12-02)

Pinned source files inspected at upstream commit `92b516ef8e2abf66c3db7aa31438d3010bc7956f`:

- `Tagged/Tags.lean` (blob `215a345a1a192a5d7223898bcfcaea68bb1b6fb2`)
- `Tagged/Hard.lean` (blob `ad98f152c5b239ef71f5c4eecb42ab1c9b720048`)
- `Tagged/Reduction.lean` (blob `a669b05dd3d2429014e5f7e407edf946fffd8137`)
- `Diagonal/Bounds.lean` (blob `c87323a9c2e733ccc2df831edc3a381ca6274cb5`)
- `Diagonal/Broadcast.lean` (blob `d861e326f33b29e4b2ed28b0877f37072f8e76e8`)

### What the formal definitions say

`Tagged.Hard F` asserts that for some positive exponent σ and all sufficiently large w, every network computing the tagged permutation predicate on (2^w) records has cost at least (2^w · w · w^σ). This is a superlinear-in-(w) factor over the (2^w w) input-size scale.

The tagged predicate encodes a permutation test by attaching each proposed row to its binary address. The proof uses independent Boolean flags with signs (+1) and (-1), then sums over all flag assignments. The `sum_term` and `cancel` lemmas show that this signed sum tests inclusion/distinctness and, under the first-list nodup invariant, permutation. The construction is stated over an arbitrary field; in characteristic two the signs coincide, so cancellation must be checked through the field identities, not by informal real-number intuition.

`Tagged.Reduction` transfers a many-list element-distinctness realization into a batch of tagged permutation verifiers, with an explicit additive cost for preparing the tags. It then lifts and truncates batches to obtain the asymptotic `ManyList` lower bound from `Tagged.Hard`.

`Diagonal.Resists` states that a cheap family of tensors can resist simultaneous small implementations. `Diagonal.Descent` says that failure of tagged hardness would yield a uniform descent step. The contradiction between these two properties is what produces `Tagged.Hard`. The finite-field processor controller supplies the resistance estimate.

### Audit priority

The first high-value human-audit target is now precise: verify that the signed-flag cancellation in `Tagged/Reduction.lean` correctly characterizes permutation in every characteristic, including characteristic two, and that all reductions preserve the exact network cost model and batch quantifiers. Next audit the combinatorial many-list lower bound and the transfer from network cost to the exponent obstruction.

No defect is asserted. This is a prioritization based on proof dependency and the mathematical leverage of these lemmas, not evidence that a flaw exists. The source inspection alone cannot certify the proof.

### Current result

This pass has narrowed the audit to concrete theorem statements and a checkable finite-field edge case. It has not produced a counterexample, a formal replay, a peer-reviewed conclusion, or a new theorem.


## Fourth-pass result: independent finite-field regression audit

Added `research/matrix-multiplication/tests/test_signed_permutation_audit.py` to this AKSI branch. It is an independently written, bounded exhaustive model of the signed-flag permutation identity used in the upstream `Tagged/Reduction.lean` argument.

The local independent run checked 31,552 cases:
- prime fields of characteristics 2, 3, 5, and 7;
- list lengths 1 through 4;
- every first list without repetition over a four-symbol alphabet;
- every second list of the same length over that alphabet;
- all (2^n) flag assignments for each pair.

All cases matched the exact permutation/multiset predicate. In particular, the characteristic-two negative control behaved as expected: a missing element gives (1+1=0) in (mathbb F_2), while a matching singleton gives (1).

This is useful evidence for the finite signed-cancellation identity in small instances. It does **not** prove the general Lean lemma, verify all possible fields or list lengths, or validate the surrounding network reductions. The Python test is included in the existing unittest discovery path, but GitHub Actions has not returned a run for the current PR head; this is a local check, not a CI pass.

Current PR remains open, draft, and unmerged. No change was made to `main`.
