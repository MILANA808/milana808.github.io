#!/usr/bin/env python3
"""Run a tiny small-secret LWE recovery via q-ary Kannan embedding + LLL."""
from __future__ import annotations

import argparse
import json

from lwe_kannan_recovery import run_demo
from lwe_small_secret import generate_small_secret_instance
from lwe_toy import Parameters, exhaustive_recover


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, default=20261202)
    parser.add_argument("--q", type=int, default=17)
    parser.add_argument("--n", type=int, default=2)
    parser.add_argument("--m", type=int, default=4)
    parser.add_argument("--error-bound", type=int, default=1)
    parser.add_argument("--secret-bound", type=int, default=1)
    parser.add_argument("--scale", type=int, default=1)
    args = parser.parse_args()

    params = Parameters(args.q, args.n, args.m, args.error_bound)
    instance = generate_small_secret_instance(
        params, args.seed, args.secret_bound
    )
    result = run_demo(instance, args.scale)
    oracle = exhaustive_recover(instance)
    result["exhaustive_reference"] = {
        "candidate_space": oracle["candidate_space"],
        "match_count": oracle["match_count"],
        "unique": oracle["unique"],
        "agrees_with_lll_candidates":
            set(result["recovered_candidates"]) == {
                tuple(x) for x in oracle["matches"]
            },
    }
    result["secret_distribution"] = (
        f"uniform signed integers in [-{args.secret_bound},{args.secret_bound}]"
    )
    print(json.dumps(result, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
