from datetime import datetime, timedelta
from typing import Optional, Dict, Any
import os

from dotenv import load_dotenv
from jose import jwt, JWTError
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from . import models
from .database import get_db


# -----------------------------
# Load environment variables
# -----------------------------
load_dotenv()

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "change-me-please")
ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7"))


# ---------------------------------------------------------
# PASSWORD HASHING — SUPER STABLE OPTION FOR WINDOWS
# Using pbkdf2_sha256 (NO bcrypt issues, strong + reliable)
# ---------------------------------------------------------
pwd_context = CryptContext(
    schemes=["pbkdf2_sha256"],
    deprecated="auto"
)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain password against a secure hash."""
    if not plain_password or not hashed_password:
        return False
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """Generate a secure, stable hash for a password."""
    if password is None:
        raise ValueError("Password cannot be None")
    return pwd_context.hash(password)


# -----------------------------
# OAuth2 Bearer Token
# -----------------------------
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


# -----------------------------
# Token creation utilities
# -----------------------------
def _create_token(data: Dict[str, Any], expires_delta: timedelta) -> str:
    """Internal helper to create JWT."""
    to_encode = data.copy()
    expire = datetime.utcnow() + expires_delta
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def create_access_token(data: Dict[str, Any]) -> str:
    """Short-lived access token."""
    return _create_token(
        data,
        timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )


def create_refresh_token(data: Dict[str, Any]) -> str:
    """Long-lived refresh token."""
    return _create_token(
        data,
        timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    )


# -----------------------------
# Current User Helpers
# -----------------------------
def _get_email_from_token(token: str) -> str:
    """Extract user email (sub) from JWT."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: Optional[str] = payload.get("sub")
        if email is None:
            raise JWTError("Token missing subject (email).")
        return email
    except JWTError:
        raise


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> models.User:
    """Return currently authenticated user or throw 401."""
    credentials_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate token",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        email = _get_email_from_token(token)
    except JWTError:
        raise credentials_error

    user = db.query(models.User).filter(models.User.email == email).first()

    if not user or user.is_blocked:
        raise credentials_error

    return user


def get_current_admin_user(
    current_user: models.User = Depends(get_current_user),
) -> models.User:
    """Ensure only admin users can access certain routes."""
    if current_user.role != models.UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admins only",
        )
    return current_user
