import base64
import json

import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

from proof import build_proof_record, canonical_json, verify_proof


def _configured_signer(monkeypatch):
    private = Ed25519PrivateKey.generate()
    pem = private.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    )
    public = private.public_key().public_bytes(
        encoding=serialization.Encoding.Raw,
        format=serialization.PublicFormat.Raw,
    )
    monkeypatch.setenv("AKSI_SIGNING_PRIVATE_KEY", base64.b64encode(pem).decode("ascii"))
    return base64.b64encode(public).decode("ascii")


def test_hash_only_record_is_explicitly_unsigned(monkeypatch):
    monkeypatch.delenv("AKSI_SIGNING_PRIVATE_KEY", raising=False)
    proof = build_proof_record(
        question="Что такое AKSI?",
        answer="Проверяемый ИИ-интерфейс.",
        provider="test",
        model="test-model",
        claims=[{"text": "Это тест", "status": "unverified"}],
        evidence=[],
    )
    result = verify_proof(proof)
    assert result["hash_valid"] is True
    assert result["signature_valid"] is None
    assert result["signer_trusted"] is False
    assert result["integrity_status"] == "HASH_VALID_UNSIGNED"


def test_tamper_is_detected(monkeypatch):
    monkeypatch.delenv("AKSI_SIGNING_PRIVATE_KEY", raising=False)
    proof = build_proof_record(
        question="Q", answer="A", provider="test", model="test-model"
    )
    proof["record"]["answer"] = "tampered"
    result = verify_proof(proof)
    assert result["hash_valid"] is False
    assert result["integrity_status"] == "HASH_INVALID"


def test_valid_signature_without_trust_anchor_is_not_authenticated(monkeypatch):
    _configured_signer(monkeypatch)
    proof = build_proof_record(
        question="Q", answer="A", provider="test", model="test-model"
    )
    result = verify_proof(proof)
    assert result["hash_valid"] is True
    assert result["signature_valid"] is True
    assert result["signer_trusted"] is False
    assert result["integrity_status"] == "SIGNATURE_VALID_UNTRUSTED"


def test_signature_is_authenticated_only_by_out_of_band_trust_anchor(monkeypatch):
    public_key = _configured_signer(monkeypatch)
    proof = build_proof_record(
        question="Q", answer="A", provider="test", model="test-model"
    )
    result = verify_proof(proof, trusted_public_keys=[public_key])
    assert result["signature_valid"] is True
    assert result["signer_trusted"] is True
    assert result["integrity_status"] == "AUTHENTICATED_SIGNATURE_VALID"


def test_untrusted_key_does_not_authenticate_valid_signature(monkeypatch):
    _configured_signer(monkeypatch)
    proof = build_proof_record(
        question="Q", answer="A", provider="test", model="test-model"
    )
    other = base64.b64encode(
        Ed25519PrivateKey.generate().public_key().public_bytes(
            encoding=serialization.Encoding.Raw,
            format=serialization.PublicFormat.Raw,
        )
    ).decode("ascii")
    result = verify_proof(proof, trusted_public_keys=[other])
    assert result["signature_valid"] is True
    assert result["signer_trusted"] is False
    assert result["integrity_status"] == "SIGNATURE_VALID_UNTRUSTED"


def test_malformed_configured_private_key_fails_loudly(monkeypatch):
    monkeypatch.setenv("AKSI_SIGNING_PRIVATE_KEY", "not-base64")
    with pytest.raises(RuntimeError, match="configured but invalid"):
        build_proof_record(
            question="Q", answer="A", provider="test", model="test-model"
        )


def test_non_ed25519_private_key_is_rejected(monkeypatch):
    from cryptography.hazmat.primitives.asymmetric import rsa

    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    pem = key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    )
    monkeypatch.setenv("AKSI_SIGNING_PRIVATE_KEY", base64.b64encode(pem).decode("ascii"))
    with pytest.raises(RuntimeError, match="must contain an Ed25519"):
        build_proof_record(
            question="Q", answer="A", provider="test", model="test-model"
        )


def test_canonical_json_rejects_nan_and_infinity():
    with pytest.raises(ValueError):
        canonical_json({"x": float("nan")})
    with pytest.raises(ValueError):
        canonical_json({"x": float("inf")})


def test_invalid_record_shape_fails_closed():
    result = verify_proof({"record": [], "integrity": {"hash": "abc"}})
    assert result["integrity_status"] == "INVALID_RECORD"
    assert result["hash_valid"] is False


def test_invalid_signature_is_reported():
    proof = {
        "record": {"x": 1},
        "integrity": {"algorithm": "SHA-256", "hash": "5041bf1f713df204784353e82f6a4a535931cb64f1f4b4a5aeaffcb720918b22"},
        "signature": {"algorithm": "Ed25519", "public_key": "bad", "signature": "bad"},
    }
    result = verify_proof(proof)
    assert result["hash_valid"] is True
    assert result["signature_valid"] is False
    assert result["integrity_status"] == "SIGNATURE_INVALID"


def test_embedded_public_key_alone_never_establishes_trust(monkeypatch):
    _configured_signer(monkeypatch)
    proof = build_proof_record(
        question="Q", answer="A", provider="test", model="test-model"
    )
    # The receipt's own public key verifies the signature, but is not a trust anchor.
    result = verify_proof(proof, trusted_public_keys=[])
    assert result["signature_valid"] is True
    assert result["signer_trusted"] is False


def test_record_tampering_with_recomputed_hash_still_fails_signature(monkeypatch):
    _configured_signer(monkeypatch)
    proof = build_proof_record(
        question="Q", answer="A", provider="test", model="test-model"
    )
    proof["record"]["answer"] = "altered"
    from proof import sha256_hex
    proof["integrity"]["hash"] = sha256_hex(proof["record"])
    result = verify_proof(proof)
    assert result["hash_valid"] is True
    assert result["signature_valid"] is False
    assert result["integrity_status"] == "SIGNATURE_INVALID"


def test_malformed_signature_object_fails_closed():
    proof = {
        "record": {"x": 1},
        "integrity": {"hash": "5041bf1f713df204784353e82f6a4a535931cb64f1f4b4a5aeaffcb720918b22"},
        "signature": ["not", "an", "object"],
    }
    result = verify_proof(proof)
    assert result["integrity_status"] == "SIGNATURE_INVALID"


def test_invalid_trust_store_never_authenticates_valid_signature(monkeypatch):
    _configured_signer(monkeypatch)
    proof = build_proof_record(
        question="Q", answer="A", provider="test", model="test-model"
    )
    result = verify_proof(proof, trusted_public_keys=["malformed"])
    assert result["signature_valid"] is True
    assert result["signer_trusted"] is False
    assert result["integrity_status"] == "SIGNATURE_VALID_TRUST_STORE_INVALID"



def test_non_object_integrity_metadata_is_invalid_record():
    result = verify_proof({"record": {"x": 1}, "integrity": ["not", "an", "object"]})
    assert result["integrity_status"] == "INVALID_RECORD"
    assert result["hash_valid"] is False


def test_unsupported_signature_algorithm_is_not_misreported_as_unsigned():
    from proof import sha256_hex
    record = {"x": 1}
    proof = {
        "record": record,
        "integrity": {"algorithm": "SHA-256", "hash": sha256_hex(record)},
        "signature": {"algorithm": "RSA-PSS", "signature": "anything"},
    }
    result = verify_proof(proof)
    assert result["hash_valid"] is True
    assert result["signature_valid"] is False
    assert result["integrity_status"] == "SIGNATURE_INVALID"
