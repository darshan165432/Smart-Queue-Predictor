
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models import User
from app.schemas.auth import (
    UserRegister,
    UserLogin,
    UserResponse,
    TokenResponse,
    ForgotPasswordRequest,
    ResetPasswordRequest
)
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_password_reset_token,
    verify_password_reset_token,
    get_password_reset_email
)
from app.core.email import send_password_reset_email
from app.core.dependencies import (
    get_current_user as get_authenticated_user,
    require_admin
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


# 1. CUSTOMER REGISTRATION
@router.post("/register", response_model=UserResponse)
def register_user(
    user_data: UserRegister,
    db: Session = Depends(get_db)
):
    email = user_data.email.strip().lower()

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    new_user = User(
        full_name=user_data.full_name,
        email=email,
        hashed_password=hash_password(user_data.password),
        role="customer"
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


# 2. USER LOGIN
@router.post("/login", response_model=TokenResponse)
def login_user(
    login_data: UserLogin,
    db: Session = Depends(get_db)
):
    email = login_data.email.strip().lower()

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user or not verify_password(
        login_data.password,
        user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive"
        )

    access_token = create_access_token({
        "sub": str(user.id),
        "role": user.role
    })

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }


# 3. FORGOT PASSWORD
@router.post("/forgot-password")
def forgot_password(
    request: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):
    email = request.email.strip().lower()

    user = db.query(User).filter(
        User.email == email,
        User.role == "customer",
        User.is_active.is_(True)
    ).first()

    logger.info("Password reset requested for: %s", email)
    logger.info("Customer account found: %s", bool(user))
    if user:
        reset_token = create_password_reset_token(
            user.email,
            user.hashed_password
        )

        try:
            send_password_reset_email(
                user.email,
                reset_token
            )
            logger.info(
                "Password reset email sent successfully to %s",
                user.email
            )
        except Exception:
            logger.exception(
                "Failed to send password reset email to %s",
                user.email
            )

    return {
        "message": (
            "If an active customer account exists with that email, "
            "a password reset link will be sent."
        )
    }


# 4. RESET PASSWORD
@router.post("/reset-password")
def reset_password(
    request: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    # Read the email from the reset token.
    email = get_password_reset_email(request.token)

    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset link"
        )

    # Find the active customer account.
    user = db.query(User).filter(
        User.email == email,
        User.role == "customer",
        User.is_active.is_(True)
    ).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset link"
        )

    # Verify the token against the customer's current password hash.
    verified_email = verify_password_reset_token(
        request.token,
        user.hashed_password
    )

    if verified_email != user.email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset link"
        )

    # Save the customer's new password.
    user.hashed_password = hash_password(
        request.new_password
    )

    db.commit()

    return {
        "message": "Password reset successful. You can now log in."
    }


# 5. GET CURRENT LOGGED-IN USER
@router.get("/me", response_model=UserResponse)
def get_me(
    current_user: User = Depends(get_authenticated_user)
):
    return current_user


# 6. ADMIN CREATES STAFF ACCOUNT
@router.post("/staff", response_model=UserResponse)
def create_staff_user(
    user_data: UserRegister,
    db: Session = Depends(get_db),
    current_admin: User = Depends(require_admin)
):
    email = user_data.email.strip().lower()

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    new_staff = User(
        full_name=user_data.full_name,
        email=email,
        hashed_password=hash_password(user_data.password),
        role="staff"
    )

    db.add(new_staff)
    db.commit()
    db.refresh(new_staff)

    return new_staff
