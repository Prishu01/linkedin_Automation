from datetime import datetime, timedelta, UTC
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from urllib.parse import urlencode
import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import RedirectResponse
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

LINKEDIN_AUTH_URL = "https://www.linkedin.com/oauth/v2/authorization"
LINKEDIN_TOKEN_URL = "https://www.linkedin.com/oauth/v2/accessToken"
LINKEDIN_SCOPES = "openid profile email w_member_social"


@router.get("/linkedin")
def linkedin_oauth_start(
    jwt: str = None,
    db: Session = Depends(get_db)
):
    """
    Initiate LinkedIn OAuth flow. Accepts the user's JWT as a query param (because
    browser navigation can't set Authorization headers). Encodes user_id in a JWT
    state param so the callback knows which user to link the token to.
    """
    if not settings.linkedin_client_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="LinkedIn OAuth is not configured. Set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET in .env"
        )

    if not jwt:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token required"
        )

    # Manually decode the app JWT to identify the user (same logic as get_current_user)
    try:
        from jose import jwt as jose_jwt, JWTError as JoseJWTError
        payload = jose_jwt.decode(jwt, settings.secret_key, algorithms=[settings.algorithm])
        email: str = payload.get("sub")
        if not email:
            raise ValueError("No email in token")
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )

    from app.repositories.user_repository import UserRepository
    user = UserRepository(db).get_by_email(email)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    # Encode user_id in state JWT (10-min expiry)
    state_payload = {
        "user_id": user.id,
        "purpose": "linkedin-oauth",
        "exp": datetime.now(UTC) + timedelta(minutes=10)
    }
    from jose import jwt as jose_jwt2
    state_token = jose_jwt2.encode(state_payload, settings.secret_key, algorithm=settings.algorithm)

    callback_uri = f"{settings.public_base_url}/auth/linkedin/callback"

    params = {
        "response_type": "code",
        "client_id": settings.linkedin_client_id,
        "redirect_uri": callback_uri,
        "state": state_token,
        "scope": LINKEDIN_SCOPES,
    }

    auth_url = f"{LINKEDIN_AUTH_URL}?{urlencode(params)}"
    logger.info(f"Redirecting user {user.id} to LinkedIn OAuth")
    return RedirectResponse(url=auth_url)



@router.get("/linkedin/callback")
def linkedin_oauth_callback(
    code: str = None,
    state: str = None,
    error: str = None,
    error_description: str = None,
    db: Session = Depends(get_db)
):
    """
    LinkedIn redirects here after user approves. Exchanges code for access token,
    saves it to the user's account, then redirects back to the frontend Settings page.
    """
    frontend_settings_url = f"{settings.frontend_url}/settings"

    # Handle user denial or LinkedIn error
    if error:
        logger.warning(f"LinkedIn OAuth error: {error} — {error_description}")
        return RedirectResponse(url=f"{frontend_settings_url}?linkedin=error&reason={error}")

    if not code or not state:
        return RedirectResponse(url=f"{frontend_settings_url}?linkedin=error&reason=missing_params")

    # Verify state JWT and extract user_id
    try:
        payload = jwt.decode(state, settings.secret_key, algorithms=[settings.algorithm])
        user_id = payload.get("user_id")
        purpose = payload.get("purpose")
        if not user_id or purpose != "linkedin-oauth":
            raise JWTError("Invalid state token")
    except JWTError as e:
        logger.error(f"LinkedIn OAuth state validation failed: {e}")
        return RedirectResponse(url=f"{frontend_settings_url}?linkedin=error&reason=invalid_state")

    # Find the user in DB
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return RedirectResponse(url=f"{frontend_settings_url}?linkedin=error&reason=user_not_found")

    # Exchange authorization code for access token
    callback_uri = f"{settings.public_base_url}/auth/linkedin/callback"
    try:
        token_response = httpx.post(
            LINKEDIN_TOKEN_URL,
            data={
                "grant_type": "authorization_code",
                "code": code,
                "redirect_uri": callback_uri,
                "client_id": settings.linkedin_client_id,
                "client_secret": settings.linkedin_client_secret,
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"},
            timeout=15.0
        )
        token_response.raise_for_status()
        token_data = token_response.json()
        access_token = token_data.get("access_token")

        if not access_token:
            raise ValueError("No access_token in LinkedIn response")

    except Exception as e:
        logger.error(f"LinkedIn token exchange failed for user {user_id}: {e}")
        return RedirectResponse(url=f"{frontend_settings_url}?linkedin=error&reason=token_exchange_failed")

    # Save token to user record
    user.linkedin_token = access_token
    db.commit()
    logger.info(f"LinkedIn OAuth token saved for user {user_id} ({user.email})")

    return RedirectResponse(url=f"{frontend_settings_url}?linkedin=connected")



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