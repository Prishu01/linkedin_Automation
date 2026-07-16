from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.user import UserCreate  # We can return user info
from app.schemas.log import LogResponse
from app.repositories.user_repository import UserRepository
from app.repositories.log_repository import LogRepository
from app.services.post_service import PostService

router = APIRouter(
    prefix="/admin",
    tags=["Admin Panel"]
)


def verify_admin(current_user: User = Depends(get_current_user)):
    """
    Dependency to verify if the user is an admin.
    """
    if not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required. Access denied."
        )
    return current_user


@router.get("/users")
def list_users(
    db: Session = Depends(get_db),
    admin: User = Depends(verify_admin)
):
    """
    Get a list of all users registered on the platform.
    """
    # Simple query to get all users
    users = db.query(User).all()
    return [
        {
            "id": u.id,
            "full_name": u.full_name,
            "email": u.email,
            "is_active": u.is_active,
            "created_at": u.created_at
        } for u in users
    ]


@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(verify_admin)
):
    """
    Delete a user from the platform.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found."
        )
    
    # Do not allow admin to delete themselves
    if user.id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete your own account from the admin dashboard."
        )


    db.delete(user)
    db.commit()
    return {"message": "User deleted successfully"}


@router.get("/logs", response_model=List[LogResponse])
def get_logs(
    limit: int = 100,
    db: Session = Depends(get_db),
    admin: User = Depends(verify_admin)
):
    """
    Retrieve audit logs for scheduler and publishing jobs.
    """
    safe_limit = max(1, min(limit, 500))
    repo = LogRepository(db)
    return repo.get_all(limit=safe_limit)


@router.post("/retry/{post_id}")
def retry_failed_post(
    post_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(verify_admin)
):
    """
    Retry publication of a failed post.
    """
    service = PostService(db)
    # The publish_post method handles logging, error tracking, and emailing.
    success = service.publish_post(post_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Retry failed. Check system logs for details."
        )
    return {"message": "Post retried and published successfully"}
