# Python / Lean suffix-residue correspondence

Status: implementation contract and bounded differential tests; not a formal verification of Python execution.

## Mathematical object

For integer weights w = (w_0, ..., w_(n-1)), radius r >= 0, modulus p >= 2, and suffix start i, define

R(p,r,w,i) = { (sum_{j=i}^{n-1} c_j w_j) mod p : each c_j in [-r,r] }.

The empty suffix has the exact reachable set {0}.

## Lean representation

In formal/AksiLatticeFormal.lean:

- centeredCoefficient r c = c.val - r maps Fin (2*r+1) onto the integer interval [-r,r].
- suffixResidueStep prepends one coefficient contribution to every residue reachable from the shorter suffix.
- suffixResiduesDP p r weights recursively applies that transition.
- exhaustiveSuffixResidues p r weights first enumerates complete bounded coefficient lists and then maps their weighted sums into ZMod p.
- suffix_residues_dp_eq_exhaustive proves equality of the recursive DP and the independent exhaustive oracle for every natural p, radius, and finite weight list.

The Lean theorem is a theorem about the mathematical finite-set models. It does not claim to execute or verify Python source code.

## Integer representation bridge (Lean declarations)

The formal file already contains the generalized theorem `centered_coefficient_bounds`: for every finite coefficient assignment and coordinate, its centered integer lies in `[-r,r]`. This direction is paired with `centered_coefficient_representation_complete`, which proves that every integer in `[-r,r]` is represented by a centered finite index.

- `zmod_intCast_canonical_representative`: for `[NeZero p]`, the integer
  view of `ZMod.val` after casting `x` into `ZMod p` equals
  `x % p`. This identifies the Lean canonical residue with Python's
  nonnegative integer remainder.

Together, these lemmas close the finite coefficient-alphabet representation gap and identify the canonical `ZMod` representative with Python's nonnegative integer remainder. They do not establish refinement of Python execution.
They count as compiled Lean results only after exact-head CI succeeds.

## Python representation

In bounded_coefficient_search.py, build_suffix_residue_tables(weights, coefficient_radius, moduli) returns tables[p][i].

Its base case is tables[p][n] = {0}. Its transition is exactly

tables[p][i] = { (s + c*weights[i]) % p : s in tables[p][i+1], c in [-r,r] }.

Therefore the intended representation relation is:

tables[p][i] = integer representatives of R(p,r,weights,i).

The conversion from Lean's ZMod p to Python's canonical integer representatives is reduction modulo the same positive integer p. The correspondence between Lean's Fin (2*r+1) and Python's integer range is c = Fin.val - r.

## Pruning contract

At a search node with prefix sum s, remaining suffix beginning at i, and target magnitude M, a positive completion must satisfy (M-s) mod p in tables[p][i] for every checked modulus. A negative completion must satisfy (-M-s) mod p in tables[p][i] for every checked modulus.

The implementation tracks the two signs independently across all moduli. It prunes only if both signs fail at least one modular test. This is a necessary-condition filter: passing the modular tests does not prove that an integer completion exists, but failing them proves that no such completion exists.

A modulus is skipped at a depth when its reachable set contains all p residues; that check cannot reject either sign and is redundant.

## Multi-modulus signed-pruning theorem

The Lean declaration
`multi_modular_signed_target_pruning_is_sound` in
`formal/AksiLatticeFormal.lean` lifts the single-modulus soundness result
to the implementation's actual sign-coherent rule. It allows the witness
modulus excluding +M to differ from the witness modulus excluding -M.
Thus, if each sign is absent in at least one checked modulus, no bounded
suffix assignment can complete the prefix to either signed target.

This theorem is about the exact finite residue reference sets
`boundedSuffixResidues`. The separate theorem
`suffix_residues_dp_eq_exhaustive` proves the recursive Lean DP equals its
exhaustive coefficient-list oracle. The Python helper is still connected
to these Lean models by representation reasoning and differential tests,
not by a formal source-code refinement theorem.

## Direct signed-pruning predicate tests

The production sign-coherent predicate is exposed as
`residue_can_reach_signed_target` so it can be tested independently of
the recursive enumerator. The new `tests/test_lattice_14.py` checks every
prefix in deterministic bounded instances against exhaustive enumeration
of all suffix coefficient assignments. Its assertion is one-way, as it
must be: whenever the modular filter rejects a prefix, the exact suffix
oracle must find no completion to either signed target. A surviving prefix
is not claimed to have a real completion.

## Evidence and remaining gap

- tests/test_lattice_13.py compares every Python suffix table against an independent Cartesian-product oracle on edge cases and 250 deterministic random cases.
- Existing tests/test_lattice_11.py compares the complete pruned enumerator against a flat exhaustive coefficient-box oracle, including randomized cases and signed-target coherence.
- These are bounded executable differential tests, not a proof for all inputs and not a proof that Python execution refines Lean.
- A formal source-to-model refinement still requires either a verified extraction route or a formal specification of the Python transition semantics together with a proof that the implementation follows it.
- No CI success is claimed for the latest changes until a workflow run for the current branch head is observed and its relevant steps are inspected.

## Reverse-filled table invariant (additional formal model)

The production helper allocates `n+1` entries, sets entry `n` to `{0}`, then
fills entries from `n-1` down to `0` using the next entry. The Lean declaration
`suffixResidueTable` now models that exact **table layout**: entry `i` is the
reachable-residue set for the suffix beginning at `i`, and the final entry is
the empty suffix. Its formal lemmas state:

- the table has exactly `n+1` entries;
- entry `i` equals the recursive `suffixResiduesDP` state for `weights.drop i`;
- therefore the head/full-suffix entry is the same state whose equality with
  the exhaustive coefficient-list oracle is proved by
  `suffix_residues_dp_eq_exhaustive`.

This narrows the representation gap between Python's reverse-filled array and
the Lean recurrence. It is still **not a proof of Python source execution**:
Python type checks, integer/list/set operations, loop execution, and the
conversion of Lean `ZMod` values to Python's canonical integer residues have
not been verified by a verified compiler or proof-producing extraction.
The direct differential tests remain necessary evidence for the concrete
Python implementation. The new Lean lemmas count as proved only after the
exact-head Lean CI job succeeds.


## Reverse-order operational fold model

The Lean declaration `suffixResidueTableReverseFold` starts with the
empty-suffix table `[{0}]`, visits the weights in reverse order, and
prepends one newly computed suffix state at each iteration. The theorem
`suffix_residue_table_reverse_fold_eq` proves that this right-to-left fold
produces exactly the same ordered table as `suffixResidueTable`.

This is a formal proof of the reverse iteration and list-state recurrence.
It is closer to the Python loop than the recursive DP alone, but it does not
model Python's mutable list assignment, dictionary/set implementation,
runtime type checks, or exception behavior. In particular, prepending in Lean
is a representation of the descending table construction, not a proof that
Python's `table[index] = ...` instruction executes correctly. The existing
differential tests remain the concrete implementation evidence.


## Complete per-index table theorem (2026-12-03)

The Lean file now contains:

- `suffix_residue_table_get_eq_exhaustive_drop`: for every valid index `i`, the recursive suffix-table entry equals the independent exhaustive coefficient-list residue set for `weights.drop i`.
- `suffix_residue_reverse_fold_get_eq_exhaustive_drop`: the same statement for the right-to-left fold model of the descending table construction.
- `suffix_residue_reverse_fold_mem_iff_exists_coefficients`: membership in a reverse-fold table entry is equivalent to existence of a bounded coefficient list for that suffix producing the residue.

These compose the already-proved reverse-fold/table invariant and DP/exhaustive-oracle equality. Together with the one-step canonical-remainder bridge, they establish the complete **mathematical table specification** for every suffix index.

They still do not constitute a formal proof of Python interpreter execution, mutable list/set operations, type checks, or exception behavior. The concrete Python helper remains supported by bounded differential tests against an independent Cartesian-product oracle. Exact-head Lean CI must pass before these new declarations are treated as verified.


## Merge-commit verification record (2026-12-03)

The completed reverse-fold / per-index Python-remainder bridge was merged into the research branch and then checked on the exact squash merge commit:

- Research branch: `aksi/python-suffix-table-operational-model`
- Merge commit: `4d5fa94fd750d24af71842a56a9aa9a4d98cffcc`
- GitHub Actions run: [AKSI Lattice Lab #510](https://github.com/MILANA808/milana808.github.io/actions/runs/47150399819)
- Lean toolchain: Lean 4.34.1
- Lake build: success, 8,925 build jobs; workflow invoked `--wfail`
- `leanchecker`: success
- `axiom-audit`: success; 162 declarations audited under `AksiLatticeFormal`, with all axioms within `propext`, `Classical.choice`, and `Quot.sound`
- `toy-lwe` job: success, including unit tests, deterministic experiments, LWE/Kannan tests, parameter sweeps, ML-DSA-65 smoke test, provenance attestation, and evidence upload
- Uploaded evidence artifact digest: `sha256:b868306423102d104cf50b353a36bbb717f91b273a905b0ddbf993bf4ad7cdf0`

This upgrades the reverse-fold/table and canonical-remainder declarations from "awaiting exact-head CI" to **compiled and checked on the recorded merge commit**. It still proves the Lean mathematical model, not Python interpreter execution or a source-to-source refinement theorem. The branch is a research branch, not `main`.

## Additional operational regression matrix (2026-12-04)

The follow-up branch `aksi/python-dp-operational-regression` adds two
regression tests to `tests/test_lattice_13.py`:

- Exhaustive small coefficient spaces: all 156 weight vectors of dimensions
  0 through 3 with coordinates in [-2,2], all radii 0, 1, and 2, ten moduli
  (2, 3, 4, 5, 6, 8, 9, 10, 12, 25), and every suffix index. Each table entry
  is compared with the independent Cartesian-product oracle.
- Explicit reverse-update checks on empty, zero, negative, and mixed-sign
  weights. These check the base state, table length, exact one-step recurrence,
  and canonical output range [0,p).

These tests deliberately include composite moduli; the Python recurrence
requires only modular integer arithmetic, not primality. They are additional
finite executable evidence. They do not prove Python interpreter semantics
inside Lean, and they must not be reported as passing until the exact-head
GitHub Actions run completes successfully.

## Input-contract hardening (2026-12-04)

A review of the concrete Python boundary found that invalid modulus *types*
(bool, float, string) were grouped with out-of-range integer values and all
reported as `ValueError`. This was inconsistent with the helper's radius
validator, which distinguishes type errors from value errors. The helper now
raises:

- `TypeError` when a modulus is not an integer or is a boolean;
- `ValueError` when an integer modulus is less than 2.

Regression tests cover those distinctions, boolean/non-integer radii,
negative radii, an empty modulus collection, and generator-backed weights.
This is a concrete API-contract correction, not a mathematical theorem.
Exact-head CI remains pending.

## Direct interval/GCD pruning audit (2026-12-04)

The production interval and suffix-GCD predicates have been factored into
small pure functions so they can be tested independently:

- `_interval_can_reach_signed_target(partial, capacity, scale)`
- `_gcd_can_reach_signed_target(partial, suffix_gcd, scale)`

The new `tests/test_lattice_15.py` compares each predicate against a separate
Cartesian-product suffix oracle. It checks all 156 weight vectors in
dimensions 0–3 with entries in [-2,2], radii 0–2, every prefix assignment,
and signed target magnitudes 1–5. It separately covers the zero-GCD case and
an example where the interval test passes but the GCD test rejects.

The property being tested is one-way and exact: if either necessary-condition
predicate rejects, no bounded suffix completion to either signed target may
exist. If an exact completion exists, both predicates must pass.

This is finite executable evidence for the concrete Python predicates.
It is not a universal proof of the Python implementation, and the GCD
divisibility argument has not yet been added as a Lean theorem. The Lean file
currently formalizes interval and modular-residue pruning; it must not be
described as formally proving the GCD filter until that gap is closed.

### Lean theorem added: common-divisor signed pruning

The Lean development now includes two propositions:

- `common_divisor_dvd_bounded_suffix_sum`: if an integer `g` divides every suffix weight, it divides every integer weighted sum over that suffix.
- `common_divisor_signed_target_pruning_is_sound`: if `g` divides neither signed target difference (`scale - partialSum` and `-scale - partialSum`), no integer coefficient assignment on the suffix can reach either signed target.

This is a universal algebraic theorem over arbitrary finite suffixes and integer coefficients; it does not depend on a finite coefficient radius. It formally establishes the core common-divisor argument behind GCD pruning.

**Remaining bridge:** the Lean theorem accepts the common-divisor property as a hypothesis. A further theorem must connect the exact computed suffix GCD to divisibility of every suffix weight, and the Python implementation still needs an independently checked correspondence to that formal model. No CI run for the new theorem has yet been observed.

## Computed suffix GCD bridge (2026-12-04)

The Lean model now defines `listWeightGcd` as the right-recursive GCD
of the natural absolute values of a suffix list. A proved divisor lemma
shows that its cast to integers divides every weight in that suffix.
The theorem `computed_list_gcd_signed_target_pruning_is_sound` supplies
this derived common-divisor fact to the signed bounded-list pruning
theorem, so the common-divisor premise is no longer an external
assumption at the list-model level.

The Python implementation now uses the named production helper
`_build_suffix_gcd_table`. A separate exhaustive regression test checks
every suffix entry against an independent `math.gcd` oracle across
small signed weight vectors, and checks the divisor invariant directly.
This establishes correspondence between the Python recurrence and the
Lean list-GCD definition at the algorithm/specification level once the
new Lean build and Python test job pass. It still does not prove execution
of the Python interpreter inside Lean or verify arbitrary runtime behavior.

## List-shaped GCD pruning theorem (2026-12-04)

The Lean file now also states the common-divisor argument directly over `List ℤ` weights and the recursive DP's bounded coefficient-list representation:

- `common_divisor_dvd_list_weighted_sum` proves by induction that a divisor shared by every weight divides the corresponding `listWeightedSum`.
- `common_divisor_signed_target_pruning_is_sound_for_dp` lifts this fact to the signed-target search over bounded coefficient lists.

This closes the earlier shape mismatch between the finite-index common-divisor lemma and the list-based mathematical DP model. It still takes the common-divisor property as an explicit hypothesis. It does **not** yet prove that the particular reverse `gcd(abs(weight))` fold computed by Python supplies that hypothesis, nor does it verify Python runtime execution. The declarations must be treated as formal results only after a successful Lean build on this exact commit.
