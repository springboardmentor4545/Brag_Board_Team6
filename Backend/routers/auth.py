# Backend/routers/auth.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import models, schemas, security
from ..database import get_db

router = APIRouter(prefix="/auth", tags=["Authentication"])


# -----------------------------
# REGISTER
# -----------------------------
@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_user(
    user_in: schemas.UserCreate,
    db: Session = Depends(get_db),
):
    existing = (
        db.query(models.User)
        .filter(models.User.email == user_in.email)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    hashed_password = security.get_password_hash(user_in.password)

    db_user = models.User(
        name=user_in.name,
        email=user_in.email,
        department=user_in.department,
        role=user_in.role,
        hashed_password=hashed_password,
    )

    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    return {"message": f"User '{db_user.email}' registered successfully"}


# -----------------------------
# LOGIN
# -----------------------------
@router.post("/login", response_model=schemas.Token)
def login_user(
    creds: schemas.UserLogin,
    db: Session = Depends(get_db),
):
    user = (
        db.query(models.User)
        .filter(models.User.email == creds.email)
        .first()
    )

    if not user or not security.verify_password(
        creds.password, user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = security.create_access_token({"sub": user.email})
    refresh_token = security.create_refresh_token({"sub": user.email})

    return schemas.Token(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
    )


# -----------------------------
# CURRENT USER
# -----------------------------
@router.get("/me", response_model=schemas.User)
def read_current_user(
    current_user: models.User = Depends(security.get_current_user),
):
    return current_user


# -----------------------------
# REFRESH ACCESS TOKEN
# -----------------------------
@router.post("/refresh", response_model=schemas.Token)
def refresh_access_token(
    refresh_data: schemas.RefreshTokenRequest,
    db: Session = Depends(get_db),
):
    from jose import JWTError

    try:
        email = security._get_email_from_token(refresh_data.refresh_token)
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
        )

    user = (
        db.query(models.User)
        .filter(models.User.email == email)
        .first()
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )

    new_access_token = security.create_access_token({"sub": email})

    return schemas.Token(
        access_token=new_access_token,
        refresh_token=refresh_data.refresh_token,
        token_type="bearer",
    )


# ---------------------------------------------------
# ⭐ NEW: UPDATE PROFILE (Name, Department, Password)
# ---------------------------------------------------
@router.patch("/update-profile", response_model=schemas.User)
def update_profile(
    update_data: schemas.ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_user),
):
    user = (
        db.query(models.User)
        .filter(models.User.id == current_user.id)
        .first()
    )
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Update fields if provided
    if update_data.name:
        user.name = update_data.name

    if update_data.department:
        user.department = update_data.department

    if update_data.password:
        user.hashed_password = security.get_password_hash(update_data.password)

    db.commit()
    db.refresh(user)

    return user
