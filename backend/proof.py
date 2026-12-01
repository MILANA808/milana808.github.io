"""AKSI Proof — canonical records with explicit integrity and trust states.

A matching hash proves byte-level integrity only. A signature verified with a key
embedded in the same record is cryptographically self-consistent, not authenticated.
Signer authentication requires an independently configured trust anchor.
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey, Ed25519PublicKey

MAX_CANONICAL_BYTES = 1_000_000
MAX_JSON_DEPTH = 32
MAX_JSON_ITEMS = 20_000


def _validate_json(value: Any) -> None:
    """Reject non-JSON values, non-string object keys, excessive depth and size."""
    stack = [(value, 0)]
    count = 0
    while stack:
        item, depth = stack.pop()
        count += 1
        if count > MAX_JSON_ITEMS:
            raise ValueError("proof JSON exceeds maximum item count")
        if depth > MAX_JSON_DEPTH:
            raise ValueError("proof JSON exceeds maximum nesting depth")
        if item is None or isinstance(item, (str, bool, int)):
            continue
        if isinstance(item, float):
            # json.dumps(allow_nan=False) also rejects NaN and infinities.
            continue
        if isinstance(item, list):
            stack.extend((child, depth + 1) for child in item)
            continue
        if isinstance(item, dict):
            if any(not isinstance(key, str) for key in item):
                raise ValueError("proof JSON object keys must be strings")
            stack.extend((child, depth + 1) for child in item.values())
            continue
        raise ValueError(f"unsupported proof JSON value: {type(item).__name__}")


def canonical_json(value: Any) -> bytes:
    _validate_json(value)
    try:
        encoded = json.dumps(
            value, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False
        ).encode("utf-8")
    except (TypeError, ValueError, UnicodeEncodeError) as exc:
        raise ValueError(f"proof cannot be canonically serialized: {exc}") from exc
    if len(encoded) > MAX_CANONICAL_BYTES:
        raise ValueError("proof JSON exceeds maximum encoded size")
    return encoded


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
        raise ValueError("AKSI_SIGNING_PRIVATE_KEY is configured but invalid") from exc
    if not isinstance(key, Ed25519PrivateKey):
        raise ValueError("AKSI_SIGNING_PRIVATE_KEY must contain an Ed25519 private key")
    return key


def _trusted_public_key() -> Optional[bytes]:
    raw = os.getenv("AKSI_SIGNING_PUBLIC_KEY", "").strip()
    if not raw:
        return None
    try:
        key = base64.b64decode(raw, validate=True)
        Ed25519PublicKey.from_public_bytes(key)
    except Exception as exc:
        raise ValueError("AKSI_SIGNING_PUBLIC_KEY must be base64-encoded raw Ed25519 public key bytes") from exc
    return key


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
    for name, value, limit in (
        ("question", question, 20_000),
        ("answer", answer, 50_000),
        ("provider", provider, 128),
        ("model", model, 256),
        ("record_id", record_id or "", 256),
    ):
        if not isinstance(value, str) or len(value) > limit:
            raise ValueError(f"{name} must be a string of at most {limit} characters")
    claims = [] if claims is None else claims
    evidence = [] if evidence is None else evidence
    verification = {"status": "not_run"} if verification is None else verification
    if not isinstance(claims, list) or len(claims) > 500:
        raise ValueError("claims must be a list with at most 500 entries")
    if not isinstance(evidence, list) or len(evidence) > 500:
        raise ValueError("evidence must be a list with at most 500 entries")
    if not isinstance(verification, dict):
        raise ValueError("verification must be a JSON object")

    body: Dict[str, Any] = {
        "schema": "aksi-proof/v1",
        "record_id": record_id or "",
        "created_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "provider": provider,
        "model": model,
        "question": question,
        "answer": answer,
        "claims": claims,
        "evidence": evidence,
        "verification": verification,
    }
    canonical = canonical_json(body)
    result: Dict[str, Any] = {
        "record": body,
        "integrity": {"algorithm": "SHA-256", "hash": hashlib.sha256(canonical).hexdigest()},
    }

    key = _private_key()
    if key:
        public = key.public_key().public_bytes(
            encoding=serialization.Encoding.Raw,
            format=serialization.PublicFormat.Raw,
        )
        result["signature"] = {
            "algorithm": "Ed25519",
            "encoding": "base64",
            "signature": base64.b64encode(key.sign(canonical)).decode("ascii"),
            "public_key": base64.b64encode(public).decode("ascii"),
        }
    else:
        result["signature"] = {
            "status": "not_configured",
            "note": "Hash is available; no server private key was configured.",
        }
    return result


def verify_proof(proof: Dict[str, Any], trusted_public_key: Optional[bytes] = None) -> Dict[str, Any]:
    """Verify integrity and distinguish self-consistent signatures from trusted signers.

    trusted_public_key is raw 32-byte Ed25519 public key material. If omitted,
    AKSI_SIGNING_PUBLIC_KEY (base64 raw bytes) is used as the trust anchor.
    """
    result: Dict[str, Any] = {
        "hash_valid": False,
        "signature_valid": None,
        "signer_trusted": False,
        "signature_status": "NOT_PRESENT",
        "integrity_status": "INVALID",
    }
    if not isinstance(proof, dict):
        result["error"] = "proof must be a JSON object"
        return result
    record = proof.get("record")
    if not isinstance(record, dict):
        result["error"] = "record must be a JSON object"
        return result

    try:
        canonical = canonical_json(record)
    except (TypeError, ValueError) as exc:
        result["error"] = str(exc)
        return result

    integrity = proof.get("integrity")
    expected = integrity.get("hash") if isinstance(integrity, dict) else None
    if isinstance(expected, str) and len(expected) == 64:
        try:
            int(expected, 16)
            actual = hashlib.sha256(canonical).hexdigest()
            result["hash_valid"] = hmac.compare_digest(expected.lower(), actual)
        except ValueError:
            pass

    sig = proof.get("signature")
    if sig is None or (isinstance(sig, dict) and sig.get("status") == "not_configured"):
        result["integrity_status"] = "HASH_VALID_UNSIGNED" if result["hash_valid"] else "INVALID"
        return result
    if not isinstance(sig, dict):
        result["signature_status"] = "MALFORMED_SIGNATURE"
        result["integrity_status"] = "INVALID"
        return result
    if sig.get("algorithm") != "Ed25519":
        result["signature_status"] = "UNSUPPORTED_SIGNATURE"
        result["integrity_status"] = "INVALID"
        return result

    try:
        if sig.get("encoding") != "base64":
            raise ValueError("unsupported signature encoding")
        public_bytes = base64.b64decode(sig["public_key"], validate=True)
        signature = base64.b64decode(sig["signature"], validate=True)
        public = Ed25519PublicKey.from_public_bytes(public_bytes)
        public.verify(signature, canonical)
        result["signature_valid"] = True
    except Exception:
        result["signature_valid"] = False
        result["signature_status"] = "INVALID_SIGNATURE"
        result["integrity_status"] = "INVALID"
        return result

    try:
        anchor = trusted_public_key if trusted_public_key is not None else _trusted_public_key()
    except ValueError as exc:
        result["signature_status"] = "TRUST_ANCHOR_INVALID"
        result["integrity_status"] = "INVALID"
        result["error"] = str(exc)
        return result

    if anchor is None:
        result["signature_status"] = "VALID_UNTRUSTED_KEY"
        result["integrity_status"] = "SIGNATURE_VALID_UNTRUSTED_KEY" if result["hash_valid"] else "INVALID"
        return result
    if not isinstance(anchor, bytes) or len(anchor) != 32:
        result["signature_status"] = "TRUST_ANCHOR_INVALID"
        result["integrity_status"] = "INVALID"
        result["error"] = "trusted Ed25519 public key must be exactly 32 raw bytes"
        return result
    if not hmac.compare_digest(public_bytes, anchor):
        result["signature_status"] = "SIGNER_NOT_TRUSTED"
        result["integrity_status"] = "INVALID"
        return result

    result["signer_trusted"] = True
    result["signature_status"] = "AUTHENTICATED"
    result["integrity_status"] = (
        "AUTHENTICATED_SIGNATURE_VALID" if result["hash_valid"] else "INVALID"
    )
    return result
