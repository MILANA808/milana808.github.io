"""AKSI Proof — canonical records with explicit integrity and signer trust states.

A digest checks byte-level integrity. A signature checks possession of a signing key.
Signer identity is authenticated only when that key matches an out-of-band trust anchor.
None of these checks proves that the claims in the record are true.
"""
from __future__ import annotations

import base64
import hashlib
import json
import os
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Sequence

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import (
    Ed25519PrivateKey,
    Ed25519PublicKey,
)


def canonical_json(value: Any) -> bytes:
    """Serialize strict JSON deterministically; reject NaN and Infinity."""
    return json.dumps(
        value,
        ensure_ascii=False,
        sort_keys=True,
        separators=(",", ":"),
        allow_nan=False,
    ).encode("utf-8")


def sha256_hex(value: Any) -> str:
    return hashlib.sha256(canonical_json(value)).hexdigest()


def _private_key() -> Optional[Ed25519PrivateKey]:
    raw = os.getenv("AKSI_SIGNING_PRIVATE_KEY", "").strip()
    if not raw:
        return None
    try:
        data = base64.b64decode(raw, validate=True)
        key = serialization.load_pem_private_key(data, password=None)
    except Exception as exc:
        raise RuntimeError("AKSI_SIGNING_PRIVATE_KEY is configured but invalid") from exc
    if not isinstance(key, Ed25519PrivateKey):
        raise RuntimeError("AKSI_SIGNING_PRIVATE_KEY must contain an Ed25519 private key")
    return key


def _trusted_public_keys(values: Optional[Sequence[str]] = None) -> set[bytes]:
    """Load out-of-band Ed25519 public keys as base64-encoded raw 32-byte values."""
    configured = values
    if configured is None:
        env_value = os.getenv("AKSI_TRUSTED_SIGNING_PUBLIC_KEYS", "")
        configured = [part.strip() for part in env_value.split(",") if part.strip()]
    trusted: set[bytes] = set()
    for value in configured:
        try:
            raw = base64.b64decode(value, validate=True)
        except Exception as exc:
            raise ValueError("Trusted Ed25519 public key is not valid base64") from exc
        if len(raw) != 32:
            raise ValueError("Trusted Ed25519 public key must decode to exactly 32 bytes")
        trusted.add(raw)
    return trusted


def build_proof_record(
    *,
    question: str,
    answer: str,
    provider: str,
    model: str,
    claims: Optional[List[Dict[str, Any]]] = None,
    evidence: Optional[List[Dict[str, Any]]] = None,
    verification: Optional[Dict[str, Any]] = None,
    record_id: Optional[str] = None,
) -> Dict[str, Any]:
    created = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    body: Dict[str, Any] = {
        "schema": "aksi-proof/v1",
        "record_id": record_id or "",
        "created_at": created,
        "provider": provider,
        "model": model,
        "question": question,
        "answer": answer,
        "claims": claims or [],
        "evidence": evidence or [],
        "verification": verification or {"status": "not_run"},
    }
    digest = sha256_hex(body)
    result: Dict[str, Any] = {
        "record": body,
        "integrity": {"algorithm": "SHA-256", "hash": digest},
    }

    key = _private_key()
    if key is not None:
        signature = key.sign(canonical_json(body))
        public = key.public_key().public_bytes(
            encoding=serialization.Encoding.Raw,
            format=serialization.PublicFormat.Raw,
        )
        result["signature"] = {
            "algorithm": "Ed25519",
            "encoding": "base64",
            "signature": base64.b64encode(signature).decode("ascii"),
            "public_key": base64.b64encode(public).decode("ascii"),
        }
    else:
        result["signature"] = {
            "status": "not_configured",
            "note": "Hash is available; no server private key was configured.",
        }
    return result


def verify_proof(
    proof: Dict[str, Any],
    trusted_public_keys: Optional[Sequence[str]] = None,
) -> Dict[str, Any]:
    """Verify digest and signature separately; authenticate signer only via trust anchor."""
    if not isinstance(proof, dict) or not isinstance(proof.get("record"), dict):
        return {
            "hash_valid": False,
            "signature_valid": None,
            "signer_trusted": False,
            "integrity_status": "INVALID_RECORD",
        }

    record = proof["record"]
    integrity = proof.get("integrity")
    if not isinstance(integrity, dict):
        return {
            "hash_valid": False,
            "signature_valid": None,
            "signer_trusted": False,
            "integrity_status": "INVALID_RECORD",
        }
    expected = integrity.get("hash") or ""
    try:
        actual = sha256_hex(record)
    except (TypeError, ValueError, UnicodeError):
        return {
            "hash_valid": False,
            "signature_valid": None,
            "signer_trusted": False,
            "integrity_status": "INVALID_RECORD",
        }

    hash_valid = isinstance(expected, str) and bool(expected) and expected.lower() == actual
    if not hash_valid:
        return {
            "hash_valid": False,
            "signature_valid": None,
            "signer_trusted": False,
            "integrity_status": "HASH_INVALID",
        }

    signature = proof.get("signature")
    if signature is None or signature == {"status": "not_configured"}:
        return {
            "hash_valid": True,
            "signature_valid": None,
            "signer_trusted": False,
            "integrity_status": "HASH_VALID_UNSIGNED",
        }
    if not isinstance(signature, dict):
        return {
            "hash_valid": True,
            "signature_valid": False,
            "signer_trusted": False,
            "integrity_status": "SIGNATURE_INVALID",
        }
    if signature.get("algorithm") != "Ed25519":
        return {
            "hash_valid": True,
            "signature_valid": False,
            "signer_trusted": False,
            "integrity_status": "SIGNATURE_INVALID",
        }

    try:
        public_raw = base64.b64decode(signature["public_key"], validate=True)
        signature_raw = base64.b64decode(signature["signature"], validate=True)
        if len(public_raw) != 32 or len(signature_raw) != 64:
            raise ValueError("Invalid Ed25519 key or signature length")
        Ed25519PublicKey.from_public_bytes(public_raw).verify(
            signature_raw, canonical_json(record)
        )
    except (KeyError, TypeError, ValueError, InvalidSignature):
        return {
            "hash_valid": True,
            "signature_valid": False,
            "signer_trusted": False,
            "integrity_status": "SIGNATURE_INVALID",
        }

    try:
        trusted = _trusted_public_keys(trusted_public_keys)
    except ValueError:
        return {
            "hash_valid": True,
            "signature_valid": True,
            "signer_trusted": False,
            "integrity_status": "SIGNATURE_VALID_TRUST_STORE_INVALID",
        }
    signer_trusted = public_raw in trusted
    return {
        "hash_valid": True,
        "signature_valid": True,
        "signer_trusted": signer_trusted,
        "integrity_status": (
            "AUTHENTICATED_SIGNATURE_VALID"
            if signer_trusted
            else "SIGNATURE_VALID_UNTRUSTED"
        ),
    }
