#!/usr/bin/env python3
"""Run T15 discovery in a network-disabled allowlisted Node container."""
from __future__ import annotations
import argparse, hashlib, json, os, subprocess, tempfile
from pathlib import Path
IMAGE = "node:22.16.0-bookworm-slim"
ROOT = Path(__file__).resolve().parents[2]
FILES = {
    "research/finite-state-parity/t15_discover_cli.cjs": "research/finite-state-parity/t15_discover_cli.cjs",
    "research/structure-discovery/discovery.js": "research/structure-discovery/discovery.js",
}
FORBIDDEN = [
    "/opt/aksi/research/finite-state-parity/t15_finite_state_protocol.py",
    "/opt/aksi/research/finite-state-parity/t15_generate_lean.py",
    "/opt/aksi/research/finite-state-parity/t15_run_isolated_discovery.py",
    "/opt/aksi/research/finite-state-parity/tests",
    "/opt/aksi/holdout-seed.txt", "/opt/aksi/holdout.json",
    "/opt/aksi/.github/workflows/aksi-automated-proof-pipeline.yml",
]
RUNNER = r"""'use strict';
const fs = require('node:fs');
const path = require('node:path');
const forbidden = __FORBIDDEN__;
const present = forbidden.filter(file => fs.existsSync(file));
if (present.length) throw new Error('forbidden T15 inputs are visible: ' + present.join(', '));
const visible = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full); else visible.push(full);
  }
}
walk('/opt/aksi');
const expected = [
  '/opt/aksi/research/finite-state-parity/t15_discover_cli.cjs',
  '/opt/aksi/research/structure-discovery/discovery.js',
  '/opt/aksi/runner.cjs', '/opt/aksi/training.json'
].sort();
visible.sort();
if (JSON.stringify(visible) !== JSON.stringify(expected)) throw new Error('unexpected T15 sandbox file set: ' + JSON.stringify(visible));
process.argv = ['node', '/opt/aksi/research/finite-state-parity/t15_discover_cli.cjs',
  '/opt/aksi/training.json', '/tmp/candidate.json'];
require('/opt/aksi/research/finite-state-parity/t15_discover_cli.cjs');
const mountInfo = fs.readFileSync('/proc/self/mountinfo', 'utf8').split('\n')
  .filter(line => line.includes('/opt/aksi') || line.includes('/tmp'));
fs.writeFileSync('/tmp/container-isolation.json', JSON.stringify({
  schema: 'aksi.t15-container-isolation.v1', node_version: process.version,
  visible_files: visible, forbidden_paths_absent: forbidden, relevant_mountinfo: mountInfo
}, null, 2) + '\n');
"""
def sha256(data: bytes) -> str: return hashlib.sha256(data).hexdigest()
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--training", required=True, type=Path)
    parser.add_argument("--candidate", required=True, type=Path)
    parser.add_argument("--manifest", required=True, type=Path)
    args = parser.parse_args()
    training_bytes = args.training.read_bytes()
    if json.loads(training_bytes).get("schema") != "aksi.t15-finite-state-training.v1":
        raise ValueError("unexpected T15 training schema")
    subprocess.run(["docker", "pull", IMAGE], check=True, capture_output=True, text=True)
    image_id = subprocess.check_output(["docker", "image", "inspect", "--format={{.Id}}", IMAGE], text=True).strip()
    with tempfile.TemporaryDirectory(prefix="aksi-t15-isolated-") as temp:
        root = Path(temp); sandbox = root / "sandbox"; output = root / "output"
        sandbox.mkdir(); output.mkdir(); os.chmod(output, 0o777)
        hashes = {}
        for source_rel, target_rel in FILES.items():
            source = ROOT / source_rel
            if not source.is_file(): raise FileNotFoundError(source)
            target = sandbox / target_rel; target.parent.mkdir(parents=True, exist_ok=True)
            data = source.read_bytes(); target.write_bytes(data); os.chmod(target, 0o444)
            hashes[target_rel] = sha256(data)
        runner_path = sandbox / "runner.cjs"
        runner_path.write_text(RUNNER.replace("__FORBIDDEN__", json.dumps(FORBIDDEN)), encoding="utf-8")
        os.chmod(runner_path, 0o444); hashes["runner.cjs"] = sha256(runner_path.read_bytes())
        training_path = sandbox / "training.json"
        training_path.write_bytes(training_bytes); os.chmod(training_path, 0o444)
        hashes["training.json"] = sha256(training_bytes)
        command = [
            "docker", "run", "--rm", "--network=none", "--cap-drop=ALL",
            "--security-opt=no-new-privileges", "--pids-limit=64", "--memory=512m",
            "--cpus=1", "--read-only", "--user", "65534:65534",
            "--workdir", "/opt/aksi/research/finite-state-parity",
            "--mount", f"type=bind,src={sandbox.resolve()},dst=/opt/aksi,readonly",
            "--mount", f"type=bind,src={output.resolve()},dst=/tmp",
            IMAGE, "node", "/opt/aksi/runner.cjs"
        ]
        completed = subprocess.run(command, capture_output=True, text=True, timeout=180)
        if completed.returncode: raise RuntimeError(f"isolated T15 discovery failed: {completed.stderr[-5000:]}")
        report_path, isolation_path = output / "candidate.json", output / "container-isolation.json"
        if not report_path.is_file() or not isolation_path.is_file(): raise RuntimeError("missing T15 sandbox artifacts")
        container = json.loads(isolation_path.read_text(encoding="utf-8"))
        expected = sorted([
            "/opt/aksi/research/finite-state-parity/t15_discover_cli.cjs",
            "/opt/aksi/research/structure-discovery/discovery.js",
            "/opt/aksi/runner.cjs", "/opt/aksi/training.json"
        ])
        if container.get("visible_files") != expected: raise RuntimeError("T15 sandbox file set differs from allowlist")
        candidate = json.loads(report_path.read_text(encoding="utf-8"))
        args.candidate.parent.mkdir(parents=True, exist_ok=True)
        args.candidate.write_text(json.dumps(candidate, indent=2, sort_keys=True) + "\n", encoding="utf-8")
        manifest = {
            "schema": "aksi.t15-isolated-discovery-manifest.v1", "image": IMAGE, "image_id": image_id,
            "training_sha256": sha256(training_bytes), "mounted_source_sha256": hashes,
            "container": container,
            "security_configuration": {
                "network": "none", "root_filesystem": "read-only", "source_mount": "read-only",
                "training_mount": "read-only", "output_mount": "separate writable /tmp",
                "user": "65534:65534", "capabilities": "all dropped",
                "no_new_privileges": True, "pids_limit": 64, "memory": "512m", "cpus": 1
            },
            "claim_boundary": "The discovery process received only the allowlisted engine, CLI and training artifact; repository administrators and the host runner remain trusted."
        }
        args.manifest.parent.mkdir(parents=True, exist_ok=True)
        args.manifest.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")
if __name__ == "__main__": main()
