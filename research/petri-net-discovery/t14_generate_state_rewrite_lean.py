#!/usr/bin/env python3
"""Turn the discovered state-rewrite certificate into a Lean proof obligation."""
from __future__ import annotations
import argparse
import hashlib
import json
import re
from pathlib import Path

TEMPLATE = '''import Mathlib

namespace AksiStateRewriteTransfer

abbrev State := Int × Int

inductive Move
  | flipX
  | flipY
  | swap
  deriving DecidableEq, Repr

def applyMove : Move → State → State
  | .flipX, (x, y) => (-x, y)
  | .flipY, (x, y) => (x, -y)
  | .swap, (x, y) => (y, x)

def energy (state : State) : Int := state.1 ^ 2 + state.2 ^ 2

def applySequence (state : State) : List Move → State
  | [] => state
  | move :: rest => applySequence (applyMove move state) rest

def discoveredCertificate (state : State) : Int :=
  ({c0} : Int) * state.1 +
  ({c1} : Int) * state.2 +
  ({c2} : Int) * state.1 ^ 2 +
  ({c3} : Int) * (state.1 * state.2) +
  ({c4} : Int) * state.2 ^ 2

theorem discovered_certificate_eq_energy (state : State) :
    discoveredCertificate state = energy state := by
  cases state with
  | mk x y => simp [discoveredCertificate, energy]

theorem step_preserves_energy (move : Move) (state : State) :
    energy (applyMove move state) = energy state := by
  cases move <;> cases state <;> simp [applyMove, energy] <;> ring

theorem sequence_preserves_energy (state : State) (moves : List Move) :
    energy (applySequence state moves) = energy state := by
  induction moves generalizing state with
  | nil => rfl
  | cons move rest ih =>
      calc
        energy (applySequence state (move :: rest)) =
            energy (applySequence (applyMove move state) rest) := rfl
        _ = energy (applyMove move state) := ih _
        _ = energy state := step_preserves_energy move state

theorem discovered_certificate_preserves_sequence (state : State) (moves : List Move) :
    discoveredCertificate (applySequence state moves) = discoveredCertificate state := by
  calc
    discoveredCertificate (applySequence state moves) =
        energy (applySequence state moves) := discovered_certificate_eq_energy _
    _ = energy state := sequence_preserves_energy state moves
    _ = discoveredCertificate state := (discovered_certificate_eq_energy state).symm

#print axioms discovered_certificate_eq_energy
#print axioms step_preserves_energy
#print axioms sequence_preserves_energy
#print axioms discovered_certificate_preserves_sequence

end AksiStateRewriteTransfer
'''


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--certificate', required=True, type=Path)
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    certificate = json.loads(args.certificate.read_text(encoding='utf-8'))
    if certificate.get('schema') != 'aksi.t14-state-rewrite-certificate.v1':
        raise ValueError('unexpected state-rewrite certificate schema')
    recorded_hash = certificate.get('certificate_sha256')
    hash_payload = {key: value for key, value in certificate.items() if key != 'certificate_sha256'}
    canonical = json.dumps(hash_payload, sort_keys=True, separators=(',', ':')).encode('utf-8')
    if not isinstance(recorded_hash, str) or hashlib.sha256(canonical).hexdigest() != recorded_hash:
        raise ValueError('certificate SHA-256 does not match its canonical payload')
    values = certificate.get('coefficients')
    if not isinstance(values, list) or len(values) != 5:
        raise ValueError('certificate must contain exactly five coefficients')
    for value in values:
        if not isinstance(value, str) or not re.fullmatch(r'(?:0|-[1-9][0-9]*|[1-9][0-9]*)', value):
            raise ValueError('coefficient must be a canonical decimal integer string')
        if abs(int(value)).bit_length() > 4096:
            raise ValueError('coefficient exceeds the bounded Lean code-generation limit')
    rendered = TEMPLATE.format(**{f'c{i}': value for i, value in enumerate(values)})
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(rendered, encoding='utf-8')
    print(json.dumps({
        'schema': 'aksi.t14-state-rewrite-lean-generation.v1',
        'certificate_sha256': certificate.get('certificate_sha256'),
        'coefficients': values,
        'output': str(args.output),
    }, sort_keys=True))


if __name__ == '__main__':
    main()
