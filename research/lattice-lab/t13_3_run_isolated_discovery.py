#!/usr/bin/env python3
"""Run T13.3 discovery in a minimal, network-isolated container.

The host launcher may read the checkout. The discovery process receives only
the existing exact-rational engine, its training adapter, the CLI, a tiny
isolation runner, and the training artifact. No solver, trace extractor,
evaluator, holdout generator, holdout cases, seed, workflow, proof notes, or
repository directory is mounted.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any

IMAGE = "node:22.16.0-bookworm-slim"
ROOT = Path(__file__).resolve().parents[2]
FILES = {
    "research/lattice-lab/t13_3_discover_cli.cjs": "research/lattice-lab/t13_3_discover_cli.cjs",
    "research/lattice-lab/t13_3_training_discovery.js": "research/lattice-lab/t13_3_training_discovery.js",
    "research/structure-discovery/discovery.js": "research/structure-discovery/discovery.js",
}
FORBIDDEN = [
    "/opt/aksi/research/lattice-lab/t13_3_independent_evaluator.js",
    "/opt/aksi/research/lattice-lab/t13_3_evaluate_cli.cjs",
    "/opt/aksi/research/lattice-lab/t13_3_generate_holdout_cases.py",
    "/opt/aksi/holdout-cases.json",
    "/opt/aksi/holdout-seed.txt",
    "/opt/aksi/research/lattice-lab/signed_sum_solver.py",
    "/opt/aksi/research/lattice-lab/python_execution_trace.py",
    "/opt/aksi/research/lattice-lab/verify_python_execution_trace.py",
    "/opt/aksi/research/lattice-lab/python_dfs_opaque_feature_extractor.py",
    "/opt/aksi/research/lattice-lab/T13_3_EXPERIMENT_RESULTS.json",
    "/opt/aksi/.github/workflows/aksi-t13-3-sealed-blind.yml",
]

RUNNER = r"""'use strict';
const fs = require('node:fs');
const path = require('node:path');
const forbidden = __FORBIDDEN__;
const present = forbidden.filter((file) => fs.existsSync(file));
if (present.length) throw new Error('forbidden discovery inputs are visible: ' + present.join(', '));
const visible = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else visible.push(full);
  }
}
walk('/opt/aksi');
const expected = [
  '/opt/aksi/research/lattice-lab/t13_3_discover_cli.cjs',
  '/opt/aksi/research/lattice-lab/t13_3_training_discovery.js',
  '/opt/aksi/research/structure-discovery/discovery.js',
  '/opt/aksi/runner.cjs',
  '/opt/aksi/training.json'
].sort();
visible.sort();
if (JSON.stringify(visible) !== JSON.stringify(expected)) {
  throw new Error('unexpected sandbox file set: ' + JSON.stringify(visible));
}
process.argv = ['node', '/opt/aksi/research/lattice-lab/t13_3_discover_cli.cjs',
  '/opt/aksi/training.json', '/tmp/report.json'];
require('/opt/aksi/research/lattice-lab/t13_3_discover_cli.cjs');
const mountInfo = fs.readFileSync('/proc/self/mountinfo', 'utf8')
  .split('\n')
  .filter((line) => line.includes('/opt/aksi') || line.includes('/input') ||
    line.includes('/output') || line.includes('/tmp'));
fs.writeFileSync('/tmp/container-isolation.json', JSON.stringify({
  schema: 'aksi.t13.3-container-isolation.v1',
  node_version: process.version,
  visible_files: visible,
  forbidden_paths_absent: forbidden,
  relevant_mountinfo: mountInfo
}, null, 2) + '\n');
"""

def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--training", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--manifest", required=True, type=Path)
    args = parser.parse_args()
    training_bytes = args.training.read_bytes()
    training = json.loads(training_bytes)
    if training.get("schema") != "aksi.python-dfs-opaque-feature-groups.v1":
        raise ValueError("unexpected T13.3 training artifact schema")

    subprocess.run(["docker", "pull", IMAGE], check=True, capture_output=True, text=True)
    image_id = subprocess.check_output(
        ["docker", "image", "inspect", "--format={{.Id}}", IMAGE], text=True
    ).strip()

    with tempfile.TemporaryDirectory(prefix="aksi-t13-3-isolated-") as temp:
        temp_root = Path(temp)
        sandbox = temp_root / "sandbox"
        output_dir = temp_root / "output"
        sandbox.mkdir()
        output_dir.mkdir()
        os.chmod(output_dir, 0o777)

        mounted_hashes: dict[str, str] = {}
        for source_rel, target_rel in FILES.items():
            source = ROOT / source_rel
            if not source.is_file():
                raise FileNotFoundError(source)
            target = sandbox / target_rel
            target.parent.mkdir(parents=True, exist_ok=True)
            data = source.read_bytes()
            target.write_bytes(data)
            os.chmod(target, 0o444)
            mounted_hashes[target_rel] = sha256(data)

        runner_path = sandbox / "runner.cjs"
        runner_path.write_text(
            RUNNER.replace("__FORBIDDEN__", json.dumps(FORBIDDEN)),
            encoding="utf-8",
        )
        os.chmod(runner_path, 0o444)
        mounted_hashes["runner.cjs"] = sha256(runner_path.read_bytes())

        training_path = sandbox / "training.json"
        training_path.write_bytes(training_bytes)
        os.chmod(training_path, 0o444)
        mounted_hashes["training.json"] = sha256(training_bytes)

        command = [
            "docker", "run", "--rm",
            "--network=none",
            "--cap-drop=ALL",
            "--security-opt=no-new-privileges",
            "--pids-limit=64",
            "--memory=512m",
            "--cpus=1",
            "--read-only",
            "--user", "65534:65534",
            "--workdir", "/opt/aksi/research/lattice-lab",
            "--mount", f"type=bind,src={sandbox.resolve()},dst=/opt/aksi,readonly",
            "--mount", f"type=bind,src={output_dir.resolve()},dst=/tmp",
            IMAGE,
            "node", "/opt/aksi/runner.cjs",
        ]
        completed = subprocess.run(command, capture_output=True, text=True, timeout=120)
        if completed.returncode != 0:
            raise RuntimeError(
                "isolated discovery failed; "
                f"exit={completed.returncode}; stderr={completed.stderr[-5000:]}"
            )

        report_path = output_dir / "report.json"
        container_manifest_path = output_dir / "container-isolation.json"
        if not report_path.is_file() or not container_manifest_path.is_file():
            raise RuntimeError("discovery did not produce both required artifacts")
        container_manifest: dict[str, Any] = json.loads(container_manifest_path.read_text())
        if container_manifest.get("visible_files") != sorted([
            "/opt/aksi/research/lattice-lab/t13_3_discover_cli.cjs",
            "/opt/aksi/research/lattice-lab/t13_3_training_discovery.js",
            "/opt/aksi/research/structure-discovery/discovery.js",
            "/opt/aksi/runner.cjs",
            "/opt/aksi/training.json",
        ]):
            raise RuntimeError("container-visible file set differs from the allowlist")
        report = json.loads(report_path.read_text(encoding="utf-8"))
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")

        manifest = {
            "schema": "aksi.t13.3-isolated-discovery-manifest.v1",
            "image": IMAGE,
            "image_id": image_id,
            "training_sha256": sha256(training_bytes),
            "mounted_source_sha256": mounted_hashes,
            "container": container_manifest,
            "security_configuration": {
                "network": "none",
                "root_filesystem": "read-only",
                "source_mount": "read-only",
                "training_mount": "read-only",
                "output_mount": "separate writable /tmp directory only",
                "user": "65534:65534",
                "capabilities": "all dropped",
                "no_new_privileges": True,
                "pids_limit": 64,
                "memory": "512m",
                "cpus": 1
            },
            "claim_boundary": "The discovery process was restricted to the exact allowlisted files and training artifact. The host launcher is trusted orchestration code; this is an internal isolated run, not independent external authorship."
        }
        args.manifest.parent.mkdir(parents=True, exist_ok=True)
        args.manifest.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main()
