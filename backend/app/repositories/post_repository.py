from datetime import datetime, UTC
from typing import List, Optional
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.models.post import Post


class PostRepository:

    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, post_id: int, user_id: Optional[int] = None) -> Optional[Post]:
        query = self.db.query(Post).filter(Post.id == post_id)
        if user_id is not None:
            query = query.filter(Post.user_id == user_id)
        return query.first()

    def get_all_by_user(self, user_id: int, status: Optional[str] = None) -> List[Post]:
        query = self.db.query(Post).filter(Post.user_id == user_id)
        if status:
            query = query.filter(Post.status == status.upper())
        return query.order_by(Post.scheduled_time.desc()).all()

    def create(self, post: Post) -> Post:
        self.db.add(post)
        self._commit()
        self.db.refresh(post)
        return post

    def update(self, post: Post) -> Post:
        self._commit()
        self.db.refresh(post)
        return post

    def delete(self, post: Post) -> None:
        self.db.delete(post)
        self._commit()

    def _commit(self) -> None:
        try:
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise

    def get_pending_posts(self) -> List[Post]:
        """
        Fetch all posts that are SCHEDULED and their scheduled_time is less than or equal to now.
        """
        now = datetime.now() # Compare in local server time
        return (
            self.db.query(Post)
            .filter(Post.status == "SCHEDULED")
            .filter(Post.scheduled_time <= now)
            .all()
        )
