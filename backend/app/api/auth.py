from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.user import UserCreate, UserLogin, ProfileUpdate
from app.services.auth_service import AuthService
from app.core.security import get_current_user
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