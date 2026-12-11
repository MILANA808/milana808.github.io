import base64

import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

from proof import build_proof_record, canonical_json, verify_proof


def _private_key_env(monkeypatch, key=None):
    key = key or Ed25519PrivateKey.generate()
    pem = key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    )
    monkeypatch.setenv("AKSI_SIGNING_PRIVATE_KEY", base64.b64encode(pem).decode("ascii"))
    return key


def _public_bytes(key):
    return key.public_key().public_bytes(
        encoding=serialization.Encoding.Raw,
        format=serialization.PublicFormat.Raw,
    )


def _proof(monkeypatch, key=None):
    _private_key_env(monkeypatch, key)
    return build_proof_record(
        question="Q",
        answer="A",
        provider="test",
        model="test-model",
    )


def test_hash_only_record_is_not_reported_as_authenticated(monkeypatch):
    monkeypatch.delenv("AKSI_SIGNING_PRIVATE_KEY", raising=False)
    monkeypatch.delenv("AKSI_SIGNING_PUBLIC_KEY", raising=False)
    proof = build_proof_record(question="Q", answer="A", provider="test", model="test-model")
    result = verify_proof(proof)
    assert result["hash_valid"] is True
    assert result["signature_valid"] is None
    assert result["signer_trusted"] is False
    assert result["integrity_status"] == "HASH_VALID_UNSIGNED"


def test_tamper_is_detected(monkeypatch):
    monkeypatch.delenv("AKSI_SIGNING_PRIVATE_KEY", raising=False)
    proof = build_proof_record(question="Q", answer="A", provider="test", model="test-model")
    proof["record"]["answer"] = "tampered"
    result = verify_proof(proof)
    assert result["hash_valid"] is False
    assert result["integrity_status"] == "INVALID"


def test_self_signed_record_is_not_authenticated_without_trust_anchor(monkeypatch):
    monkeypatch.delenv("AKSI_SIGNING_PUBLIC_KEY", raising=False)
    proof = _proof(monkeypatch)
    result = verify_proof(proof)
    assert result["signature_valid"] is True
    assert result["signer_trusted"] is False
    assert result["integrity_status"] == "SIGNATURE_VALID_UNTRUSTED_KEY"


def test_signature_is_authenticated_only_with_matching_external_anchor(monkeypatch):
    key = Ed25519PrivateKey.generate()
    proof = _proof(monkeypatch, key)
    result = verify_proof(proof, trusted_public_key=_public_bytes(key))
    assert result["signature_valid"] is True
    assert result["signer_trusted"] is True
    assert result["integrity_status"] == "AUTHENTICATED_SIGNATURE_VALID"


def test_different_trust_anchor_rejects_signer(monkeypatch):
    proof = _proof(monkeypatch)
    other = Ed25519PrivateKey.generate()
    result = verify_proof(proof, trusted_public_key=_public_bytes(other))
    assert result["signature_valid"] is True
    assert result["signer_trusted"] is False
    assert result["integrity_status"] == "INVALID"
    assert result["signature_status"] == "SIGNER_NOT_TRUSTED"


def test_tampered_signature_is_rejected(monkeypatch):
    proof = _proof(monkeypatch)
    proof["signature"]["signature"] = base64.b64encode(b"x" * 64).decode("ascii")
    result = verify_proof(proof)
    assert result["signature_valid"] is False
    assert result["integrity_status"] == "INVALID"


def test_malformed_configured_private_key_fails_loudly(monkeypatch):
    monkeypatch.setenv("AKSI_SIGNING_PRIVATE_KEY", "not-base64!")
    with pytest.raises(ValueError, match="configured but invalid"):
        build_proof_record(question="Q", answer="A", provider="test", model="test-model")


def test_non_ed25519_private_key_is_rejected(monkeypatch):
    from cryptography.hazmat.primitives.asymmetric import rsa

    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    pem = key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    )
    monkeypatch.setenv("AKSI_SIGNING_PRIVATE_KEY", base64.b64encode(pem).decode("ascii"))
    with pytest.raises(ValueError, match="must contain an Ed25519"):
        build_proof_record(question="Q", answer="A", provider="test", model="test-model")


@pytest.mark.parametrize("value", [float("nan"), float("inf"), float("-inf")])
def test_canonical_json_rejects_non_finite_numbers(value):
    with pytest.raises(ValueError):
        canonical_json({"value": value})


def test_canonical_json_rejects_non_string_keys():
    with pytest.raises(ValueError, match="keys must be strings"):
        canonical_json({1: "not allowed"})


def test_canonical_json_rejects_unsupported_types():
    with pytest.raises(ValueError, match="unsupported proof JSON value"):
        canonical_json({"value": object()})


def test_canonical_json_rejects_excessive_nesting():
    value = {}
    cursor = value
    for _ in range(40):
        cursor["nested"] = {}
        cursor = cursor["nested"]
    with pytest.raises(ValueError, match="nesting depth"):
        canonical_json(value)


def test_build_rejects_oversized_fields():
    with pytest.raises(ValueError, match="question"):
        build_proof_record(question="x" * 20_001, answer="A", provider="test", model="m")


def test_build_rejects_non_object_verification():
    with pytest.raises(ValueError, match="verification"):
        build_proof_record(question="Q", answer="A", provider="test", model="m", verification=[])


def test_verify_rejects_non_object_record():
    assert verify_proof({"record": [], "integrity": {}})["integrity_status"] == "INVALID"


def test_embedded_public_key_is_not_a_trust_anchor(monkeypatch):
    proof = _proof(monkeypatch)
    result = verify_proof(proof, trusted_public_key=None)
    assert result["signature_valid"] is True
    assert result["signer_trusted"] is False



def test_unsupported_signature_algorithm_is_not_downgraded_to_unsigned(monkeypatch):
    monkeypatch.delenv("AKSI_SIGNING_PRIVATE_KEY", raising=False)
    proof = build_proof_record(question="Q", answer="A", provider="test", model="m")
    proof["signature"] = {"algorithm": "made-up", "signature": "abc"}
    result = verify_proof(proof)
    assert result["hash_valid"] is True
    assert result["integrity_status"] == "INVALID"
    assert result["signature_status"] == "UNSUPPORTED_SIGNATURE"


def test_malformed_signature_object_is_invalid(monkeypatch):
    monkeypatch.delenv("AKSI_SIGNING_PRIVATE_KEY", raising=False)
    proof = build_proof_record(question="Q", answer="A", provider="test", model="m")
    proof["signature"] = "not-an-object"
    result = verify_proof(proof)
    assert result["integrity_status"] == "INVALID"
    assert result["signature_status"] == "MALFORMED_SIGNATURE"
