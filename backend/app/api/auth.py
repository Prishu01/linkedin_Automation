from datetime import datetime, timedelta, UTC
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from jose import jwt, JWTError

from app.core.database import get_db
from app.schemas.user import UserCreate, UserLogin, ProfileUpdate, ForgotPasswordRequest, ResetPasswordRequest
from app.services.auth_service import AuthService
from app.core.security import get_current_user, hash_password
from app.core.config import settings
from app.core.logger import logger
from app.models.user import User

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


@router.post("/register")
def register(
    user: UserCreate,
    db: Session = Depends(get_db)
):
    service = AuthService(db)

    try:
        created_user = service.register_user(user)

        return {
            "message": "User registered successfully",
            "user_id": created_user.id,
            "email": created_user.email
        }

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(e)
        )


@router.post("/login")
def login(
    user: UserLogin,
    db: Session = Depends(get_db)
):
    service = AuthService(db)

    try:
        return service.login_user(user)

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e)
        )


@router.get("/profile")
def get_profile(current_user: User = Depends(get_current_user)):
    """
    Get user profile data including full name, email, and configured LinkedIn settings.
    """
    return {
        "id": current_user.id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "linkedin_token": current_user.linkedin_token,
        "is_active": current_user.is_active,
        "is_verified": current_user.is_verified,
        "is_admin": current_user.is_admin,
        "created_at": current_user.created_at
    }


@router.put("/profile")
def update_profile(
    profile_data: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Update user profile data (e.g., name or LinkedIn token).
    """
    if profile_data.full_name is not None:
        current_user.full_name = profile_data.full_name
    if profile_data.linkedin_token is not None:
        current_user.linkedin_token = profile_data.linkedin_token
    
    db.commit()
    db.refresh(current_user)
    
    return {
        "message": "Profile updated successfully",
        "full_name": current_user.full_name,
        "linkedin_token": current_user.linkedin_token
    }


@router.post("/forgot-password")
def forgot_password(
    data: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):
    """
    Generate password reset token and email the reset link to the user.
    """
    user = db.query(User).filter(User.email == data.email).first()
    if user:
        expire = datetime.now(UTC) + timedelta(minutes=15)
        token_data = {
            "sub": user.email,
            "purpose": "password-reset",
            "exp": expire
        }
        token = jwt.encode(
            token_data,
            settings.secret_key,
            algorithm=settings.algorithm
        )
        reset_link = f"http://localhost:5173/reset-password?token={token}"

        if settings.smtp_user and settings.smtp_password and settings.smtp_password != "xxxx xxxx xxxx xxxx":
            # ── Send real email via Gmail SMTP ────────────────────────────────
            try:
                html_body = f"""
                <html><body style="font-family:Arial,sans-serif;background:#f3f4f6;padding:30px;">
                  <div style="max-width:480px;margin:auto;background:#fff;border-radius:12px;padding:32px;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
                    <div style="display:flex;align-items:center;gap:10px;margin-bottom:24px;">
                      <div style="background:#0229bf;border-radius:8px;width:32px;height:32px;display:inline-flex;align-items:center;justify-content:center;">
                        <span style="color:white;font-weight:bold;font-size:16px;">✦</span>
                      </div>
                      <span style="font-weight:800;font-size:18px;color:#111;">LinkAuto AI</span>
                    </div>
                    <h2 style="color:#111;margin:0 0 8px;">Reset your password</h2>
                    <p style="color:#555;font-size:14px;margin:0 0 24px;">
                      Hi <strong>{user.full_name or user.email}</strong>, we received a request to reset your password.
                      Click the button below to choose a new password. This link expires in <strong>15 minutes</strong>.
                    </p>
                    <a href="{reset_link}"
                       style="display:inline-block;padding:12px 28px;background:#0229bf;color:white;border-radius:8px;
                              text-decoration:none;font-weight:700;font-size:14px;letter-spacing:0.3px;">
                      Reset Password
                    </a>
                    <p style="color:#999;font-size:11px;margin:24px 0 0;">
                      If you didn't request this, you can safely ignore this email. Your password will not change.<br><br>
                      Or copy this link: <a href="{reset_link}" style="color:#0229bf;word-break:break-all;">{reset_link}</a>
                    </p>
                  </div>
                </body></html>
                """
                msg = MIMEMultipart("alternative")
                msg["Subject"] = "Reset your LinkAuto AI password"
                msg["From"] = f"{settings.smtp_from_name} <{settings.smtp_user}>"
                msg["To"] = user.email
                msg.attach(MIMEText(html_body, "html"))

                with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as server:
                    server.ehlo()
                    server.starttls()
                    server.login(settings.smtp_user, settings.smtp_password)
                    server.sendmail(settings.smtp_user, user.email, msg.as_string())

                logger.info(f"Password reset email sent to: {user.email}")
            except Exception as e:
                logger.error(f"Failed to send password reset email: {e}")
                # Fall back to console so developer can still test
                logger.info(f"RESET LINK (email failed): {reset_link}")
        else:
            # ── No SMTP configured — log to console (development mode) ────────
            logger.info(f"\n==================================================")
            logger.info(f"PASSWORD RESET REQUEST FOR: {user.email}")
            logger.info(f"RESET LINK: {reset_link}")
            logger.info(f"(Configure SMTP_USER & SMTP_PASSWORD in .env to send real emails)")
            logger.info(f"==================================================\n")

    return {"message": "If the email is registered, a password reset link has been sent to that address."}


@router.post("/reset-password")
def reset_password(
    data: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    """
    Validate reset token and update user's password.
    """
    try:
        payload = jwt.decode(
            data.token,
            settings.secret_key,
            algorithms=[settings.algorithm]
        )
        email = payload.get("sub")
        purpose = payload.get("purpose")
        
        if not email or purpose != "password-reset":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid password reset token."
            )
            
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Expired or invalid password reset token."
        )
        
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found."
        )
        
    user.hashed_password = hash_password(data.new_password)
    db.commit()
    return {"message": "Password has been reset successfully."}