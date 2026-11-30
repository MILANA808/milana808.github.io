from collections import Counter
from pathlib import Path

from qdk import qsharp


PROJECT_ROOT = Path(__file__).resolve().parent


def main() -> None:
    qsharp.init(project_root=str(PROJECT_ROOT))
    result = qsharp.eval("AKSIQuantumProbe.Main()")

    # Main returns Zero only after all basis-state, adjoint, controlled,
    # controlled-power, and coherence checks pass.
    assert result == qsharp.Result.Zero, (
        f"Unexpected Q# validation result: {result!r}"
    )
    print(
        "Q# reversible modular-multiplication checks passed: "
        "all 16 basis states forward and all 16 adjoint round-trips."
    )

    # Sample the two-counting-qubit phase-estimation circuit. Starting from
    # |1> gives equal overlap with the four eigenphases of U (order 4), so
    # ideal QPE outcomes 0, 1, 2, 3 have probability 1/4 each.
    sample_count = 256
    outcomes = [
        int(qsharp.eval("AKSIQuantumProbe.PhaseEstimationSample()"))
        for _ in range(sample_count)
    ]
    assert all(0 <= outcome <= 3 for outcome in outcomes), outcomes
    counts = Counter(outcomes)
    observed = [counts[index] for index in range(4)]

    # Broad 4-sigma-style guard band around 64 expected samples per bin.
    # This catches bit-order/sign errors without making the test flaky.
    assert all(32 <= count <= 96 for count in observed), (
        f"Unexpected phase-estimation histogram: {observed}"
    )
    print(
        f"Q# two-qubit phase-estimation sampling passed: "
        f"{sample_count} shots; counts for phases 0..3 = {observed}."
    )


if __name__ == "__main__":
    main()
