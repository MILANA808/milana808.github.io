"""Independent bounded audit of the signed-flag permutation identity.

This is an exhaustive finite sanity check of the combinatorial identity used
by the upstream Lean proof. It is not a proof for arbitrary list lengths,
fields, or network models, and it does not validate the full matrix exponent
argument.

Model:
- E(flag, row) is represented by the tagged pair (flag, row), hence injective.
- The tested concatenation is E(false, B) followed by E(flag_i, A_i).
- Its indicator is 1 exactly when that concatenation has no duplicate.
- The signed weight is the product of +1 for True and -1 for False.
"""

from itertools import permutations, product
import unittest


def signed_flag_permutation_sum(first, second, prime):
    """Evaluate the signed sum in F_prime for a finite tagged-row instance."""
    total = 0
    for flags in product((False, True), repeat=len(first)):
        fixed_rows = [(False, row) for row in second]
        flagged_rows = [
            (flag, row) for flag, row in zip(flags, first)
        ]
        tested_rows = fixed_rows + flagged_rows

        # Exact analogue of Nodup on the concatenated tagged rows.
        if len(set(tested_rows)) != len(tested_rows):
            continue

        weight = 1
        for flag in flags:
            weight *= 1 if flag else -1
        total = (total + weight) % prime

    return total


def is_same_multiset(first, second):
    return len(first) == len(second) and sorted(first) == sorted(second)


class SignedPermutationAuditTests(unittest.TestCase):
    def test_signed_sum_matches_permutation_over_small_prime_fields(self):
        # Exhaust all first lists without repetition and all second lists,
        # for lengths 1..4 over a four-symbol alphabet.
        # This includes characteristic two, where +1 == -1.
        checked = 0
        alphabet = range(4)
        for prime in (2, 3, 5, 7):
            for length in range(1, 5):
                for first in permutations(alphabet, length):
                    for second in product(alphabet, repeat=length):
                        actual = signed_flag_permutation_sum(
                            first, second, prime
                        )
                        expected = int(is_same_multiset(first, second)) % prime
                        self.assertEqual(
                            actual,
                            expected,
                            msg=(prime, first, second, actual, expected),
                        )
                        checked += 1
        self.assertEqual(checked, 31552)

    def test_characteristic_two_cancellation_is_not_assumed_from_signs(self):
        # For a missing element, the two flag choices contribute 1 + 1 = 0
        # in F_2. This catches the common mistaken intuition that cancellation
        # requires distinct real numbers +1 and -1.
        self.assertEqual(signed_flag_permutation_sum((0,), (1,), 2), 0)
        self.assertEqual(signed_flag_permutation_sum((0,), (0,), 2), 1)


if __name__ == "__main__":
    unittest.main()
