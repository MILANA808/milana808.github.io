import copy
import json
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from tools.aksi_deliberation_verify import validate_record


class DeliberationVerifierTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fixture = json.loads((ROOT / "schemas/fixtures/aksi-deliberation-v1.example.json").read_text(encoding="utf-8"))

    def test_example_record_passes_semantic_checks(self):
        self.assertEqual(validate_record(copy.deepcopy(self.fixture)), [])

    def test_task_mutation_is_detected(self):
        record = copy.deepcopy(self.fixture)
        record["task"]["text"] += " altered"
        self.assertIn("TASK_DIGEST_MISMATCH", validate_record(record))

    def test_unresolved_agent_reference_is_detected(self):
        record = copy.deepcopy(self.fixture)
        record["challenges"][0]["raised_by"] = "missing-agent"
        self.assertIn("CHALLENGE_AUTHOR_UNRESOLVED", validate_record(record))

    def test_unresolved_evidence_reference_is_detected(self):
        record = copy.deepcopy(self.fixture)
        record["claims"][0]["source_refs"] = ["missing-evidence"]
        self.assertIn("CLAIM_SOURCE_REFS_UNRESOLVED", validate_record(record))

    def test_duplicate_participant_is_detected(self):
        record = copy.deepcopy(self.fixture)
        record["participants"].append(copy.deepcopy(record["participants"][0]))
        self.assertIn("DUPLICATE_PARTICIPANT_ID", validate_record(record))

    def test_single_agent_cannot_claim_multi_agent_convergence(self):
        record = copy.deepcopy(self.fixture)
        record["independent_round"]["participant_ids"] = ["agent-a"]
        record["run_outcome"] = "converged_with_evidence"
        self.assertIn("SINGLE_AGENT_OUTCOME_MISLABELED", validate_record(record))

    def test_unresolved_claim_cannot_be_called_converged(self):
        record = copy.deepcopy(self.fixture)
        record["adjudication"]["claim_results"][0]["status"] = "contested"
        record["run_outcome"] = "converged_with_evidence"
        self.assertIn("CONVERGENCE_WITH_UNRESOLVED_CLAIM", validate_record(record))

    def test_blinding_conflict_is_detected(self):
        record = copy.deepcopy(self.fixture)
        record["independent_round"]["blinding_enforced"] = True
        record["independent_round"]["blinded_until_closed"] = False
        self.assertIn("BLINDING_DECLARATION_CONFLICT", validate_record(record))

    def test_cli_accepts_fixture(self):
        result = subprocess.run(
            [sys.executable, str(ROOT / "tools/aksi_deliberation_verify.py"),
             str(ROOT / "schemas/fixtures/aksi-deliberation-v1.example.json")],
            capture_output=True, text=True, check=False
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)


if __name__ == "__main__":
    unittest.main()
