# Anthropic lattice research — pinned source snapshot

This directory contains a **selected, verbatim source snapshot**, not a complete mirror or a fork of Anthropic's repository.

## Upstream

- Repository: https://github.com/anthropics/formal-math
- Project: `lattices/`
- Snapshot commit: `487d55985d80f85f6b749248c513ec43eae38336`
- Initial lattice import commit: `44431b0b294e191241f480adc840c811fda1f44e`
- Lean toolchain: `leanprover/lean4:v4.34.1`
- Mathlib revision: `d13f23b723b8a846827a245b89c10fc7d3f11612`
- License: Apache-2.0. The upstream root LICENSE is copied into this directory. No upstream NOTICE file was present at the checked path.

## Included upstream files

The files below were fetched from the upstream default branch and copied without intended edits. Upstream Git blob IDs are recorded for byte-level provenance; they are Git object IDs, **not SHA-256 digests**.

| Local path | Upstream path | Upstream blob |
|---|---|---|
| `UPSTREAM_README.md` | `lattices/README.md` | `e8eb3a60e7bb4a1e71517d966edc070c2b7daf72` |
| `PaperDefs/P01/Cases.lean` | `lattices/PaperDefs/P01/Cases.lean` | `82a445d60e7363b58cd7275dcdd2ba43dfdfd1e2` |
| `PaperDefs/P01/PartTwo.lean` | `lattices/PaperDefs/P01/PartTwo.lean` | `dbb8de2837b73d76ee990297a519784def8d32fc` |
| `proof/QL/Minimal/ModuleLWE.lean` | `lattices/proof/QL/Minimal/ModuleLWE.lean` | `ea8be22d084bc547a446d6c72ccf23b130bcf478` |
| `proof/QL/Named/MinimalLWE.lean` | `lattices/proof/QL/Named/MinimalLWE.lean` | `90961abbf930b6bdc548a4558a06b42cd211988d` |
| `Challenge/Paper1.lean` | `lattices/Challenge/Paper1.lean` | `e70fe3a40e16101e82cbac5ae4cd7d7886e99271` |
| `docs/departures.md` | `lattices/docs/departures.md` | `43a3b5c9d90554913edcd5c0b5d63a844a79898e` |
| `docs/INDEX.md` | `lattices/docs/INDEX.md` | `aaca0156fc35f4891a5731c0a5690fd57df6f628` |

For the complete source, papers, build configuration, proofs and scripts, use the upstream repository at the pinned commit. The selected files alone are not a buildable Lean project because their imports and supporting libraries are intentionally not all vendored here.

## Reproduce the upstream checkout

```sh
git clone https://github.com/anthropics/formal-math.git
cd formal-math
git checkout 487d55985d80f85f6b749248c513ec43eae38336
cd lattices
lake exe cache get
lake build
```

Anthropic's README says the fuller Comparator check is separate and substantially more expensive. Follow the upstream instructions; do not infer that a plain `lake build` alone replays every Comparator configuration.

## Attribution and scope

Copyright (c) 2026 Anthropic, PBC. Upstream code is released under Apache License 2.0. Original copyright and SPDX notices are retained in the source files. This AKSI research directory is an attributed reference snapshot for independent analysis; it does not claim authorship of Anthropic's work or endorsement by Anthropic.
