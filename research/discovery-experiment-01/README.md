# Experiment 01: finite linear invariant discovery

Run: `python3 research/discovery-experiment-01/experiment.py` (standard library).

The oracle is a synthetic three-counter transition. The discovery routine receives transition differences on 27 states, and computes a rational nullspace; it is not given the invariant coefficients. The oracle itself is visible in the same file: this is not a blinded evaluation against an independent task author.

Observed locally: basis (2,1,1); 125 held-out states pass; ordinary sum fails at (1,0,0) -> (0,2,0); a deliberately altered transition is rejected. Coordinate permutation transfers coefficients to (1,2,1). The holdout has all coordinates >=3, so it does not cover the second branch; training includes that branch. Transfer is only a coordinate relabeling, not a new problem domain.

Scope: exact rational linear candidates only; finite checks, not a Lean proof or a claim of novelty. The mutation is a fixed negative control, not an automatically generated adversary. No independent proof checker or autonomous hypothesis selection beyond nullspace computation is claimed.

Next: independently authored hidden tasks, branch-stratified holdout, automatically generated counterexamples, and formal proof of the candidate for all nonnegative states. For this oracle the candidate is 2a+b+c; each nonidentity transition has zero weighted difference, and identity preserves it. This informal argument is not a machine-checked proof.
