from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.post import PostCreate, PostUpdate, PostResponse
from app.services.post_service import PostService

router = APIRouter(
    prefix="/posts",
    tags=["Posts"]
)


@router.get("/", response_model=List[PostResponse])
def get_posts(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all posts belonging to the authenticated user.
    Optionally filter by status (DRAFT, SCHEDULED, POSTED, FAILED).
    """
    service = PostService(db)
    return service.get_user_posts(current_user.id, status)


@router.post("/schedule", response_model=PostResponse, status_code=status.HTTP_201_CREATED)
def schedule_post(
    post_data: PostCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Create and schedule a new LinkedIn post.
    """
    service = PostService(db)
    return service.create_post(current_user.id, post_data)


@router.get("/{post_id}", response_model=PostResponse)
def get_post_by_id(
    post_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    service = PostService(db)
    post = service.get_post(post_id, current_user.id)
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found or unauthorized."
        )
    return post


@router.put("/{post_id}", response_model=PostResponse)
def update_post(
    post_id: int,
    post_data: PostUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Update a post's title, content, scheduled time, or status.
    """
    service = PostService(db)
    post = service.update_post(post_id, current_user.id, post_data)
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found or unauthorized."
        )
    return post


@router.delete("/{post_id}")
def delete_post(
    post_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Delete a post.
    """
    service = PostService(db)
    success = service.delete_post(post_id, current_user.id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found or unauthorized."
        )
    return {"message": "Post deleted successfully"}


@router.post("/publish/{post_id}")
def publish_post_manually(
    post_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Manually trigger instant publishing of a post.
    """
    service = PostService(db)
    # First check if the post exists and belongs to the user
    post = service.get_post(post_id, current_user.id)
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Post not found or unauthorized."
        )

    success = service.publish_post(post_id, current_user.id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Publishing failed. Please check system logs."
        )
    return {"message": "Post published successfully", "status": "POSTED"}
