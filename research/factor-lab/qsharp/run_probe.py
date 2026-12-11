from collections import Counter
from fractions import Fraction
from pathlib import Path

from qdk import qsharp
from qdk.test_utils import dump_operation_on_state


PROJECT_ROOT = Path(__file__).resolve().parent


def recover_order_from_phase(measured_phase: int, modulus: int, base: int) -> int | None:
    """Recover an order candidate from a t=2 phase sample, then verify it."""
    phase = Fraction(measured_phase, 4)
    if phase == 0:
        return None

    denominator = phase.limit_denominator(modulus).denominator
    # A continued-fraction denominator can be a divisor of the true order.
    # Try its multiples and accept only a directly verified modular order.
    for multiplier in range(1, modulus + 1):
        candidate = denominator * multiplier
        if pow(base, candidate, modulus) == 1:
            return candidate
    return None


def recover_nontrivial_factors(modulus: int, base: int, order: int) -> tuple[int, int] | None:
    if order <= 0 or order % 2 != 0:
        return None
    half_power = pow(base, order // 2, modulus)
    if half_power in (1, modulus - 1):
        return None

    from math import gcd

    left = gcd(half_power - 1, modulus)
    right = gcd(half_power + 1, modulus)
    if left in (1, modulus) or right in (1, modulus):
        return None
    if left * right != modulus:
        return None
    return tuple(sorted((left, right)))


def reverse_bits(value: int, width: int) -> int:
    result = 0
    for bit in range(width):
        if value & (1 << bit):
            result |= 1 << (width - 1 - bit)
    return result


def validate_modular_unitary_statevector() -> None:
    """Cross-check all 16 columns and one coherent eigenstate by amplitudes."""
    width = 4
    dimension = 1 << width
    operation = "AKSIQuantumProbe.MultiplyByTwoMod15"

    # QDK's dump helper represents its input/output state vectors in
    # big-endian order, while this project interprets register[0] as LSB.
    for value in range(dimension):
        initial_state = [0.0] * dimension
        initial_state[reverse_bits(value, width)] = 1.0
        actual = dump_operation_on_state(
            operation, width, initial_state=initial_state
        )

        expected_value = (2 * value) % 15 if value < 15 else 15
        expected_index = reverse_bits(expected_value, width)
        assert len(actual) == dimension
        for index, amplitude in enumerate(actual):
            expected_amplitude = 1.0 + 0.0j if index == expected_index else 0.0j
            assert abs(amplitude - expected_amplitude) < 1e-9, (
                f"State-vector basis check failed for x={value}, "
                f"index={index}: {amplitude!r}"
            )

    # Check relative signs on a coherent state, not just classical basis
    # probabilities. U maps this -1 eigenstate to its global negative.
    eigenstate = [0.0] * dimension
    for value, amplitude in ((1, 0.5), (2, -0.5), (4, 0.5), (8, -0.5)):
        eigenstate[reverse_bits(value, width)] = amplitude
    actual = dump_operation_on_state(
        operation, width, initial_state=eigenstate
    )
    expected = [-amplitude for amplitude in eigenstate]
    assert all(
        abs(actual_value - expected_value) < 1e-9
        for actual_value, expected_value in zip(actual, expected)
    ), "State-vector coherent eigenstate/relative-phase check failed."

    print(
        "QDK state-vector cross-check passed: all 16 basis-state columns "
        "and the coherent -1 eigenstate, including relative signs."
    )


def main() -> None:
    qsharp.init(project_root=str(PROJECT_ROOT))
    result = qsharp.eval("AKSIQuantumProbe.Main()")
    assert result == qsharp.Result.Zero, (
        f"Unexpected Q# validation result: {result!r}"
    )
    print(
        "Q# reversible modular-multiplication checks passed: "
        "16 forward states, 16 adjoint round-trips, controlled maps/powers, "
        "coherence check, and 16 deterministic known-phase shots."
    )

    validate_modular_unitary_statevector()

    sample_count = 256
    outcomes = [
        int(qsharp.eval("AKSIQuantumProbe.PhaseEstimationSample()"))
        for _ in range(sample_count)
    ]
    assert all(0 <= outcome <= 3 for outcome in outcomes), outcomes
    counts = Counter(outcomes)
    observed = [counts[index] for index in range(4)]
    assert all(32 <= count <= 96 for count in observed), (
        f"Unexpected phase-estimation histogram: {observed}"
    )
    print(
        f"Q# two-qubit phase-estimation sampling passed: "
        f"{sample_count} shots; phase-label counts 0..3 = {observed}."
    )

    recovered = []
    skipped = 0
    for phase in outcomes:
        order = recover_order_from_phase(phase, modulus=15, base=2)
        if order is None:
            skipped += 1
            continue
        factors = recover_nontrivial_factors(15, 2, order)
        if factors == (3, 5):
            recovered.append((phase, order, factors))

    assert recovered, "No phase sample produced the verified factorization 15=3*5."
    assert all(order == 4 and factors == (3, 5) for _, order, factors in recovered)
    print(
        f"Classical post-processing passed: {len(recovered)} of "
        f"{sample_count} shots recovered order 4 and factors 3*5; "
        f"{skipped} shots were unhelpful and correctly skipped."
    )


if __name__ == "__main__":
    main()
