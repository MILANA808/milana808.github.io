"""Regression checks for the pinned Lean/Lake dependency lockfiles."""

import json
import re
import unittest
from pathlib import Path

LAB_ROOT = Path(__file__).resolve().parents[1]
FORMAL_MANIFEST = LAB_ROOT / "formal" / "lake-manifest.json"
VELVET_MANIFEST = LAB_ROOT / "velvet-pilot" / "lake-manifest.json"
GIT_REV = re.compile(r"^[0-9a-f]{40}$")


def read_manifest(path: Path) -> dict:
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def packages_by_name(manifest: dict) -> dict:
    return {package["name"]: package for package in manifest["packages"]}


class LakeManifestLockfileTests(unittest.TestCase):
    def assert_all_git_revisions_are_pinned(self, manifest: dict) -> None:
        self.assertTrue(manifest["packages"])
        for package in manifest["packages"]:
            self.assertEqual(package["type"], "git", package["name"])
            self.assertRegex(package["rev"], GIT_REV, package["name"])

    def test_formal_manifest_pins_mathlib_and_all_transitive_packages(self) -> None:
        manifest = read_manifest(FORMAL_MANIFEST)
        self.assertEqual(manifest["name"], "AksiLatticeFormal")
        self.assert_all_git_revisions_are_pinned(manifest)
        mathlib = packages_by_name(manifest)["mathlib"]
        self.assertEqual(mathlib["inputRev"], "v4.34.1")
        self.assertEqual(
            mathlib["rev"],
            "d13f23b723b8a846827a245b89c10fc7d3f11612",
        )

    def test_velvet_manifest_pins_velvet_and_all_transitive_packages(self) -> None:
        manifest = read_manifest(VELVET_MANIFEST)
        self.assertEqual(manifest["name"], "aksiVelvetPilot")
        self.assert_all_git_revisions_are_pinned(manifest)
        packages = packages_by_name(manifest)
        self.assertEqual(
            packages["velvet"]["rev"],
            "099babae725f61d81c659aec7ef3d865e409a15e",
        )
        self.assertEqual(
            packages["velvet"]["inputRev"],
            "099babae725f61d81c659aec7ef3d865e409a15e",
        )

    def test_formal_and_velvet_use_the_same_mathlib_commit(self) -> None:
        formal = packages_by_name(read_manifest(FORMAL_MANIFEST))
        velvet = packages_by_name(read_manifest(VELVET_MANIFEST))
        self.assertEqual(formal["mathlib"]["rev"], velvet["mathlib"]["rev"])


if __name__ == "__main__":
    unittest.main()
