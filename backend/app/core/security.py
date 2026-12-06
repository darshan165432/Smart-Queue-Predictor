
import os
import hmac
import hashlib
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv
from pwdlib import PasswordHash

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM", "HS256")

ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
)

PASSWORD_RESET_EXPIRE_MINUTES = 15

if not SECRET_KEY:
    raise RuntimeError("SECRET_KEY is missing from .env")

password_hash = PasswordHash.recommended()


# PASSWORD HASHING

def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str
) -> bool:
    return password_hash.verify(
        plain_password,
        hashed_password
    )


# NORMAL LOGIN ACCESS TOKEN

def create_access_token(data: dict):
    to_encode = data.copy()

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    to_encode.update({"exp": expire})

    return jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


def decode_access_token(token: str):
    try:
        return jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )
    except jwt.InvalidTokenError:
        return None


# PASSWORD RESET TOKEN

def password_fingerprint(hashed_password: str) -> str:
    return hmac.new(
        SECRET_KEY.encode(),
        hashed_password.encode(),
        hashlib.sha256
    ).hexdigest()


def create_password_reset_token(
    email: str,
    hashed_password: str
) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=PASSWORD_RESET_EXPIRE_MINUTES
    )

    payload = {
        "sub": email,
        "purpose": "password_reset",
        "pwd_fp": password_fingerprint(hashed_password),
        "exp": expire
    }

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


def verify_password_reset_token(
    token: str,
    current_hashed_password: str
):
    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        if payload.get("purpose") != "password_reset":
            return None

        token_fingerprint = payload.get("pwd_fp")
        current_fingerprint = password_fingerprint(
            current_hashed_password
        )

        if not isinstance(token_fingerprint, str):
            return None

        if not hmac.compare_digest(
            token_fingerprint,
            current_fingerprint
        ):
            return None

        return payload.get("sub")

    except jwt.InvalidTokenError:
        return None

def get_password_reset_email(token: str):
    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        if payload.get("purpose") != "password_reset":
            return None

        return payload.get("sub")

    except jwt.InvalidTokenError:
        return None
