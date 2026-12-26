#!/usr/bin/env python3
"""Dependency-free semantic checks for AKSI Deliberation Protocol 1.

This is not a full JSON Schema validator and cannot prove source truth,
participant independence, identity, authorization, or completeness.
"""
from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path
from typing import Any


def validate_record(record: Any) -> list[str]:
    issues: list[str] = []
    if not isinstance(record, dict):
        return ["ROOT_NOT_OBJECT"]

    if record.get("protocol") != "AKSI-DELIBERATION/1":
        issues.append("UNSUPPORTED_PROTOCOL")

    task = record.get("task")
    if not isinstance(task, dict) or not isinstance(task.get("text"), str):
        issues.append("TASK_MISSING")
        task_text = None
    else:
        task_text = task["text"]
        expected = hashlib.sha256(task_text.encode("utf-8")).hexdigest()
        if task.get("sha256") != expected:
            issues.append("TASK_DIGEST_MISMATCH")

    participants = record.get("participants")
    if not isinstance(participants, list) or not participants:
        issues.append("PARTICIPANTS_MISSING")
        participants = []
    participant_ids = [
        p.get("participant_id") for p in participants
        if isinstance(p, dict) and isinstance(p.get("participant_id"), str)
    ]
    if len(participant_ids) != len(set(participant_ids)):
        issues.append("DUPLICATE_PARTICIPANT_ID")
    participant_set = set(participant_ids)

    evidence = record.get("evidence")
    if not isinstance(evidence, list):
        issues.append("EVIDENCE_MISSING")
        evidence = []
    evidence_ids = [
        e.get("evidence_id") for e in evidence
        if isinstance(e, dict) and isinstance(e.get("evidence_id"), str)
    ]
    if len(evidence_ids) != len(set(evidence_ids)):
        issues.append("DUPLICATE_EVIDENCE_ID")
    evidence_set = set(evidence_ids)

    claims = record.get("claims")
    if not isinstance(claims, list):
        issues.append("CLAIMS_MISSING")
        claims = []
    claim_ids = [
        c.get("claim_id") for c in claims
        if isinstance(c, dict) and isinstance(c.get("claim_id"), str)
    ]
    if len(claim_ids) != len(set(claim_ids)):
        issues.append("DUPLICATE_CLAIM_ID")
    claim_set = set(claim_ids)
    claim_by_id = {
        c.get("claim_id"): c for c in claims
        if isinstance(c, dict) and isinstance(c.get("claim_id"), str)
    }

    def check_participant_refs(values: Any, code: str) -> None:
        if not isinstance(values, list):
            issues.append(code + "_NOT_ARRAY")
            return
        if any(value not in participant_set for value in values):
            issues.append(code + "_UNRESOLVED")

    def check_evidence_refs(values: Any, code: str) -> None:
        if not isinstance(values, list):
            issues.append(code + "_NOT_ARRAY")
            return
        if any(value not in evidence_set for value in values):
            issues.append(code + "_UNRESOLVED")

    independent = record.get("independent_round")
    if not isinstance(independent, dict):
        issues.append("INDEPENDENT_ROUND_MISSING")
        independent = {}
    round_ids = independent.get("participant_ids", [])
    check_participant_refs(round_ids, "ROUND_PARTICIPANTS")
    if independent.get("blinding_enforced") is True and independent.get("blinded_until_closed") is not True:
        issues.append("BLINDING_DECLARATION_CONFLICT")
    if independent.get("same_task_digest") is not True:
        issues.append("PARTICIPANTS_DID_NOT_SHARE_FROZEN_TASK")

    for claim in claims:
        if not isinstance(claim, dict):
            issues.append("CLAIM_NOT_OBJECT")
            continue
        check_participant_refs(claim.get("proposed_by"), "CLAIM_PROPOSERS")
        check_evidence_refs(claim.get("source_refs", []), "CLAIM_SOURCE_REFS")
        check_evidence_refs(claim.get("verification_refs", []), "CLAIM_VERIFICATION_REFS")

    challenges = record.get("challenges")
    if not isinstance(challenges, list):
        issues.append("CHALLENGES_MISSING")
        challenges = []
    challenge_ids = [
        c.get("challenge_id") for c in challenges
        if isinstance(c, dict) and isinstance(c.get("challenge_id"), str)
    ]
    if len(challenge_ids) != len(set(challenge_ids)):
        issues.append("DUPLICATE_CHALLENGE_ID")
    challenge_set = set(challenge_ids)
    for challenge in challenges:
        if not isinstance(challenge, dict):
            issues.append("CHALLENGE_NOT_OBJECT")
            continue
        if challenge.get("claim_id") not in claim_set:
            issues.append("CHALLENGE_CLAIM_UNRESOLVED")
        if challenge.get("raised_by") not in participant_set:
            issues.append("CHALLENGE_AUTHOR_UNRESOLVED")
        check_evidence_refs(challenge.get("evidence_refs", []), "CHALLENGE_EVIDENCE_REFS")

    adjudication = record.get("adjudication")
    if not isinstance(adjudication, dict):
        issues.append("ADJUDICATION_MISSING")
        adjudication = {}
    if adjudication.get("adjudicated_by") not in participant_set:
        issues.append("ADJUDICATOR_UNRESOLVED")
    results = adjudication.get("claim_results")
    if not isinstance(results, list):
        issues.append("CLAIM_RESULTS_MISSING")
        results = []
    result_ids = [
        r.get("claim_id") for r in results
        if isinstance(r, dict) and isinstance(r.get("claim_id"), str)
    ]
    if len(result_ids) != len(set(result_ids)):
        issues.append("DUPLICATE_ADJUDICATION_RESULT")
    if any(claim_id not in claim_set for claim_id in result_ids):
        issues.append("ADJUDICATION_CLAIM_UNRESOLVED")
    result_by_id = {
        r.get("claim_id"): r for r in results
        if isinstance(r, dict) and isinstance(r.get("claim_id"), str)
    }
    for result in results:
        if not isinstance(result, dict):
            issues.append("ADJUDICATION_RESULT_NOT_OBJECT")
            continue
        check_evidence_refs(result.get("supporting_refs", []), "RESULT_SUPPORTING_REFS")
        # Contradicting refs may point to explicit evidence or challenge IDs.
        refs = result.get("contradicting_refs", [])
        if not isinstance(refs, list):
            issues.append("RESULT_CONTRADICTING_REFS_NOT_ARRAY")
        elif any(ref not in evidence_set and ref not in challenge_set for ref in refs):
            issues.append("RESULT_CONTRADICTING_REFS_UNRESOLVED")

    outcome = record.get("run_outcome")
    independent_count = len(set(round_ids)) if isinstance(round_ids, list) else 0
    if independent_count < 2 and outcome != "single_agent_only" and outcome != "aborted":
        issues.append("SINGLE_AGENT_OUTCOME_MISLABELED")
    if outcome == "single_agent_only" and independent_count >= 2:
        issues.append("MULTI_AGENT_OUTCOME_MISLABELED")

    if outcome == "converged_with_evidence":
        if independent.get("same_task_digest") is not True:
            issues.append("CONVERGENCE_WITHOUT_SHARED_TASK")
        declared_groups = {
            p.get("independence_group") for p in participants
            if isinstance(p, dict) and p.get("participant_id") in set(round_ids)
        }
        if len(declared_groups) < 2:
            issues.append("CONVERGENCE_WITHOUT_DISTINCT_DECLARED_GROUPS")
        challenge_by_id = {
            c.get("challenge_id"): c for c in challenges
            if isinstance(c, dict) and isinstance(c.get("challenge_id"), str)
        }
        for claim_id, claim in claim_by_id.items():
            if claim.get("material") is True:
                result = result_by_id.get(claim_id)
                if not result:
                    issues.append("MATERIAL_CLAIM_NOT_ADJUDICATED")
                    continue
                if result.get("status") not in ("supported", "refuted"):
                    issues.append("CONVERGENCE_WITH_UNRESOLVED_CLAIM")
                supporting = result.get("supporting_refs", [])
                contradicting = result.get("contradicting_refs", [])
                has_support = bool(supporting)
                has_contradiction = any(
                    ref in evidence_set or
                    (ref in challenge_by_id and bool(challenge_by_id[ref].get("evidence_refs")))
                    for ref in contradicting
                )
                if result.get("status") == "supported" and not has_support:
                    issues.append("SUPPORTED_WITHOUT_SUPPORTING_EVIDENCE")
                if result.get("status") == "refuted" and not has_contradiction:
                    issues.append("REFUTED_WITHOUT_CONTRADICTING_EVIDENCE")
                if not (has_support or has_contradiction):
                    issues.append("CONVERGENCE_WITHOUT_EVIDENCE")
    return sorted(set(issues))


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print("Usage: python tools/aksi_deliberation_verify.py <record.json>", file=sys.stderr)
        return 2
    path = Path(argv[1])
    try:
        record = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError) as exc:
        print(json.dumps({"protocol": "AKSI-DELIBERATION-VERIFIER/1", "valid": False, "issues": ["INPUT_ERROR"], "detail": str(exc)}, ensure_ascii=False))
        return 2
    issues = validate_record(record)
    print(json.dumps({"protocol": "AKSI-DELIBERATION-VERIFIER/1", "valid": not issues, "issues": issues}, ensure_ascii=False, indent=2))
    return 0 if not issues else 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
