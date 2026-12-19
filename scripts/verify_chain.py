#!/usr/bin/env python3
"""Read-only verifier for the append-only AKSI_PROOF_LOG.md hash chain.

The chain starts by hashing the complete journal prefix that predates the
first "## Hash chain v1" heading, normalizing terminal separator newlines
to one newline. Each Entry's prev_hash points to that
chain_start (for Entry 1) or to the SHA-256 of the complete preceding Entry
Markdown block (for later entries). content_hash is checked against the
Lean source blob at commit_sha using read-only `git show`.
"""
from __future__ import annotations

import argparse
import hashlib
import re
import subprocess
import sys
from pathlib import Path

CHAIN_HEADING = "## Hash chain v1"
ENTRY_RE = re.compile(r"(?m)^## Entry (\d+) \((\d{4}-\d{2}-\d{2})\)\r?\n")
HASH_RE = re.compile(r"(?m)^- (prev_hash|commit_sha|content_hash): ([0-9a-f]{40,64})\r?$")


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def fail(message: str) -> int:
    print(f"FAIL: {message}", file=sys.stderr)
    return 1


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--log", default="AKSI_PROOF_LOG.md", help="proof journal path")
    parser.add_argument("--repo-root", default=".", help="Git repository root")
    args = parser.parse_args()

    log_path = Path(args.log)
    try:
        raw = log_path.read_bytes()
        text = raw.decode("utf-8")
    except (OSError, UnicodeDecodeError) as exc:
        return fail(f"cannot read UTF-8 journal {log_path}: {exc}")

    marker = CHAIN_HEADING + "\n"
    if text.count(marker) != 1:
        return fail("expected exactly one Hash chain v1 heading")

    prefix, chain = text.split(marker, 1)
    chain_start_match = re.search(
        r"(?m)^- chain_start: ([0-9a-f]{64})\r?$", chain
    )
    if not chain_start_match:
        return fail("chain_start SHA-256 is missing or malformed")

    chain_start = chain_start_match.group(1)
    normalized_prefix = prefix.rstrip("\n") + "\n"
    prefix_hash = sha256(normalized_prefix.encode("utf-8"))
    if chain_start != prefix_hash:
        return fail(
            f"chain_start mismatch: journal prefix hashes to {prefix_hash}"
        )

    matches = list(ENTRY_RE.finditer(chain))
    if not matches:
        return fail("no hash-chain entries found")

    expected_prev = chain_start
    previous_number = 0
    for index, match in enumerate(matches):
        number = int(match.group(1))
        if number != previous_number + 1:
            return fail(f"entry numbering gap: expected {previous_number + 1}, got {number}")

        end = matches[index + 1].start() if index + 1 < len(matches) else len(chain)
        block = chain[match.start():end]
        fields = dict(HASH_RE.findall(block))
        required = {"prev_hash", "commit_sha", "content_hash"}
        if not required.issubset(fields):
            return fail(f"Entry {number} is missing one or more required hash fields")
        if fields["prev_hash"] != expected_prev:
            return fail(f"Entry {number} prev_hash does not match the previous record")

        commit_sha = fields["commit_sha"]
        try:
            lean_blob = subprocess.run(
                ["git", "-C", args.repo_root, "show",
                 f"{commit_sha}:research/lattice-lab/formal/AksiLatticeFormal.lean"],
                check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            ).stdout
        except subprocess.CalledProcessError as exc:
            detail = exc.stderr.decode("utf-8", errors="replace").strip()
            return fail(f"cannot read Lean blob for {commit_sha}: {detail}")

        actual_content_hash = sha256(lean_blob)
        if fields["content_hash"] != actual_content_hash:
            return fail(
                f"Entry {number} content_hash mismatch for commit {commit_sha}: "
                f"expected {actual_content_hash}"
            )

        expected_prev = sha256(block.encode("utf-8"))
        previous_number = number

    print(
        f"SUCCESS: {len(matches)} entry/entries; chain_start, prev_hash links, "
        "and Lean blob content hashes verified. Read-only; no files modified."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
