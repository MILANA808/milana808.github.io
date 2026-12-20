#!/usr/bin/env bash
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
cd "$ROOT"

echo "AKSI harness preflight"
echo "repo_root=$ROOT"
echo "branch=$(git branch --show-current 2>/dev/null || echo unknown)"
echo "head=$(git rev-parse HEAD 2>/dev/null || echo unknown)"

if [[ -n "$(git status --porcelain 2>/dev/null)" ]]; then
  echo "working_tree=dirty"
  git status --short
else
  echo "working_tree=clean"
fi

check_command() {
  local name="$1"
  if command -v "$name" >/dev/null 2>&1; then
    printf '%s=available (%s)\n' "$name" "$(command -v "$name")"
  else
    printf '%s=missing\n' "$name"
  fi
}

check_command git
check_command node
check_command npm
check_command python3
check_command lake

for path in AGENTS.md .aksi/feature_list.json .aksi/session-state.md README.md CONTRIBUTING.md docs/AKSI_REPOSITORY_UNIFICATION.md research/lattice-lab/formal; do
  if [[ -e "$path" ]]; then
    echo "path_ok=$path"
  else
    echo "path_missing=$path"
  fi
done

echo
echo "No dependencies are installed, no files are modified, and no secrets are printed by this script."
echo "Read AGENTS.md, .aksi/session-state.md, and .aksi/feature_list.json before editing."
