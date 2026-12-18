import copy
import json
import random
import unittest
from pathlib import Path

from knapsack_certificate import (
    KnapsackInstance,
    solve_knapsack,
    verify_certificate,
    serialize_certificate,
    verify_serialized_certificate,
    _canonical_json_value,
    MAX_PAYLOAD_BYTES,
)


def exhaustive_value(instance):
    best = 0
    n = len(instance.weights)
    for mask in range(1 << n):
        weight = value = 0
        for i in range(n):
            if mask & (1 << i):
                weight += instance.weights[i]
                value += instance.values[i]
        if weight <= instance.capacity:
            best = max(best, value)
    return best


def canonical_payload(document):
    return json.dumps(
        _canonical_json_value(document),
        ensure_ascii=False,
        separators=(",", ":"),
    )


class KnapsackCertificateTests(unittest.TestCase):
    def test_shared_cross_language_golden_fixtures(self):
        fixture_dir = (
            Path(__file__).resolve().parents[2]
            / "formal/ed25519/AKSI/DPCertificate/fixtures"
        )
        cases = [
            ("knapsack-v0-valid.json", KnapsackInstance((2, 3), (4, 5), 5)),
            ("knapsack-v0-empty.json", KnapsackInstance((), (), 0)),
            ("knapsack-v0-overweight.json", KnapsackInstance((2,), (7,), 1)),
        ]
        for filename, instance in cases:
            with self.subTest(fixture=filename):
                fixture = (fixture_dir / filename).read_text(encoding="utf-8")
                certificate = solve_knapsack(instance)
                self.assertEqual(serialize_certificate(instance, certificate), fixture)
                self.assertTrue(verify_serialized_certificate(fixture))

    def test_shared_cross_language_rejection_fixtures(self):
        fixture_dir = (
            Path(__file__).resolve().parents[2]
            / "formal/ed25519/AKSI/DPCertificate/fixtures"
        )
        names = [
            "knapsack-v0-duplicate-key.payload",
            "knapsack-v0-unknown-field.payload",
            "knapsack-v0-boolean-capacity.payload",
            "knapsack-v0-leading-space.payload",
        ]
        for filename in names:
            with self.subTest(fixture=filename):
                payload = (fixture_dir / filename).read_text(encoding="utf-8")
                self.assertFalse(verify_serialized_certificate(payload))

    def test_generated_differential_corpus_shared_with_lean(self):
        fixture_dir = (
            Path(__file__).resolve().parents[2]
            / "formal/ed25519/AKSI/DPCertificate/fixtures"
        )
        accepted = (fixture_dir / "differential-accepted.jsonl").read_text(
            encoding="utf-8"
        ).splitlines()
        rejected = (fixture_dir / "differential-rejected.jsonl").read_text(
            encoding="utf-8"
        ).splitlines()
        self.assertEqual(len(accepted), 40)
        self.assertEqual(len(rejected), 43)
        from generate_differential_corpus import generate_payloads
        regenerated_accepted, regenerated_rejected = generate_payloads()
        self.assertEqual(accepted, regenerated_accepted)
        self.assertEqual(rejected, regenerated_rejected)
        for index, payload in enumerate(accepted):
            with self.subTest(kind="accepted", index=index):
                self.assertTrue(verify_serialized_certificate(payload))
        for index, payload in enumerate(rejected):
            with self.subTest(kind="rejected", index=index):
                self.assertFalse(verify_serialized_certificate(payload))

    def test_serialized_v0_resource_limits(self):
        self.assertFalse(verify_serialized_certificate(" " * (MAX_PAYLOAD_BYTES + 1)))
        oversized = '{"table":[],"selected_indices":[],"schema":"aksi.knapsack.dp-certificate.v0","instance":{"weights":[],"values":[],"capacity":4097},"claimed_value":0}'
        self.assertFalse(verify_serialized_certificate(oversized))

    def test_rejects_oversized_selected_witness(self):
        instance = KnapsackInstance((2, 3), (4, 5), 5)
        certificate = solve_knapsack(instance)
        certificate["selected_indices"] = [0, 1, 2]
        self.assertFalse(verify_certificate(instance, certificate))
        fixture = (
            Path(__file__).resolve().parents[2]
            / "formal/ed25519/AKSI/DPCertificate/fixtures/knapsack-v0-too-many-indices.payload"
        ).read_text(encoding="utf-8")
        self.assertFalse(verify_serialized_certificate(fixture))

    def test_rejects_non_object_certificate(self):
        instance = KnapsackInstance((1,), (2,), 1)
        for malformed in (None, [], "not a certificate", 7):
            with self.subTest(certificate=malformed):
                self.assertFalse(verify_certificate(instance, malformed))

    def test_fixed_instance(self):
        instance = KnapsackInstance((2, 3, 4), (4, 5, 7), 5)
        certificate = solve_knapsack(instance)
        self.assertTrue(verify_certificate(instance, certificate))
        self.assertEqual(certificate["claimed_value"], 9)

    def test_seeded_small_instances_against_exhaustive_oracle(self):
        rng = random.Random(20261204)
        for _ in range(1000):
            n = rng.randrange(0, 9)
            weights = tuple(rng.randrange(1, 8) for _ in range(n))
            values = tuple(rng.randrange(0, 12) for _ in range(n))
            capacity = rng.randrange(0, 16)
            instance = KnapsackInstance(weights, values, capacity)
            certificate = solve_knapsack(instance)
            self.assertTrue(verify_certificate(instance, certificate))
            self.assertEqual(certificate["claimed_value"], exhaustive_value(instance))

    def test_rejects_tampered_dp_cell(self):
        instance = KnapsackInstance((1, 2), (3, 4), 3)
        certificate = solve_knapsack(instance)
        broken = copy.deepcopy(certificate)
        broken["table"][2][3] += 1
        self.assertFalse(verify_certificate(instance, broken))

    def test_rejects_tampered_witness(self):
        instance = KnapsackInstance((1, 2), (3, 4), 3)
        certificate = solve_knapsack(instance)
        broken = copy.deepcopy(certificate)
        broken["selected_indices"] = [0]
        self.assertFalse(verify_certificate(instance, broken))

    def test_rejects_infeasible_witness(self):
        instance = KnapsackInstance((2, 2), (5, 6), 2)
        certificate = solve_knapsack(instance)
        broken = copy.deepcopy(certificate)
        broken["selected_indices"] = [0, 1]
        self.assertFalse(verify_certificate(instance, broken))

    def test_serialized_v0_round_trip(self):
        instance = KnapsackInstance((2, 3, 4), (4, 5, 7), 5)
        certificate = solve_knapsack(instance)
        payload = serialize_certificate(instance, certificate)
        document = json.loads(payload)
        self.assertEqual(document["schema"], "aksi.knapsack.dp-certificate.v0")
        self.assertEqual(document["instance"]["capacity"], 5)
        self.assertTrue(payload.startswith('{"table":'))
        self.assertTrue(verify_serialized_certificate(payload))

    def test_serialized_v0_rejects_tampering_and_boolean_integer(self):
        instance = KnapsackInstance((1, 2), (3, 4), 3)
        payload = json.loads(serialize_certificate(instance, solve_knapsack(instance)))
        payload["claimed_value"] += 1
        self.assertFalse(verify_serialized_certificate(canonical_payload(payload)))
        payload["claimed_value"] -= 1
        payload["instance"]["capacity"] = True
        self.assertFalse(verify_serialized_certificate(canonical_payload(payload)))

    def test_serialized_v0_rejects_boolean_claim(self):
        instance = KnapsackInstance((1,), (1,), 1)
        payload = json.loads(serialize_certificate(instance, solve_knapsack(instance)))
        payload["claimed_value"] = True
        self.assertFalse(verify_serialized_certificate(canonical_payload(payload)))

    def test_serialized_v0_rejects_unknown_fields(self):
        instance = KnapsackInstance((1,), (2,), 1)
        payload = json.loads(serialize_certificate(instance, solve_knapsack(instance)))
        payload["untrusted_extra"] = "ignored?"
        self.assertFalse(verify_serialized_certificate(canonical_payload(payload)))

    def test_serialized_v0_rejects_duplicate_keys_at_every_depth(self):
        instance = KnapsackInstance((2, 3), (4, 5), 5)
        payload = serialize_certificate(instance, solve_knapsack(instance))
        duplicate_top_level = payload.replace(
            '"schema":"aksi.knapsack.dp-certificate.v0",',
            '"schema":"aksi.knapsack.dp-certificate.v0",'
            '"schema":"aksi.knapsack.dp-certificate.v0",',
            1,
        )
        self.assertFalse(verify_serialized_certificate(duplicate_top_level))

        duplicate_nested = payload.replace(
            '"capacity":5', '"capacity":5,"capacity":5', 1
        )
        self.assertFalse(verify_serialized_certificate(duplicate_nested))

    def test_serialized_v0_rejects_noncanonical_whitespace(self):
        instance = KnapsackInstance((1,), (2,), 1)
        payload = serialize_certificate(instance, solve_knapsack(instance))
        self.assertFalse(verify_serialized_certificate(" " + payload))

    def test_rejects_bad_instance(self):
        with self.assertRaises(ValueError):
            KnapsackInstance((0,), (3,), 2).validate()


if __name__ == "__main__":
    unittest.main()
