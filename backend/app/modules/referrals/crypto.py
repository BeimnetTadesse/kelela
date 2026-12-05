import json

from cryptography.fernet import Fernet

from app.core.config import settings


def _f() -> Fernet:
    if not settings.payload_key:
        raise RuntimeError("PAYLOAD_KEY is not configured")
    return Fernet(settings.payload_key.encode())


def encrypt(payload: dict) -> bytes:
    return _f().encrypt(json.dumps(payload, separators=(",", ":")).encode())


def decrypt(blob: bytes) -> dict:
    return json.loads(_f().decrypt(blob))


def encrypt_text(s: str) -> bytes:
    return _f().encrypt(s.encode())


def decrypt_text(b: bytes) -> str:
    return _f().decrypt(b).decode()
