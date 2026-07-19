from datetime import datetime
from typing import List, Optional
from sqlalchemy.orm import Session

from app.models.post import Post
from app.models.log import Log
from app.models.analytics import Analytics
from app.repositories.post_repository import PostRepository
from app.repositories.log_repository import LogRepository
from app.repositories.analytics_repository import AnalyticsRepository
from app.repositories.user_repository import UserRepository
from app.schemas.post import PostCreate, PostUpdate
from app.services.linkedin_service import get_linkedin_client
from app.services.notification_service import NotificationService
from app.core.logger import logger


class PostService:

    def __init__(self, db: Session):
        self.db = db
        self.post_repo = PostRepository(db)
        self.log_repo = LogRepository(db)
        self.analytics_repo = AnalyticsRepository(db)
        self.user_repo = UserRepository(db)
        self.notifier = NotificationService()

    def create_post(self, user_id: int, post_data: PostCreate) -> Post:
        post = Post(
            user_id=user_id,
            title=post_data.title,
            content=post_data.content,
            image_url=post_data.image_url,
            scheduled_time=post_data.scheduled_time,
            status="SCHEDULED"  # Automatically set to scheduled
        )
        created_post = self.post_repo.create(post)
        
        # Initialize empty analytics row for it
        self.analytics_repo.get_or_create_for_post(created_post.id)

        # Log action
        self.log_repo.create(Log(post_id=created_post.id, status="SCHEDULED"))
        
        return created_post

    def get_post(self, post_id: int, user_id: int) -> Optional[Post]:
        return self.post_repo.get_by_id(post_id, user_id)

    def get_user_posts(self, user_id: int, status: Optional[str] = None) -> List[Post]:
        return self.post_repo.get_all_by_user(user_id, status)

    def update_post(self, post_id: int, user_id: int, post_data: PostUpdate) -> Optional[Post]:
        post = self.post_repo.get_by_id(post_id, user_id)
        if not post:
            return None

        if post_data.title is not None:
            post.title = post_data.title
        if post_data.content is not None:
            post.content = post_data.content
        if post_data.image_url is not None:
            post.image_url = post_data.image_url
        if post_data.scheduled_time is not None:
            post.scheduled_time = post_data.scheduled_time
        if post_data.status is not None:
            post.status = post_data.status.upper()

        updated_post = self.post_repo.update(post)

        # Log change
        self.log_repo.create(Log(post_id=post.id, status=f"UPDATED to {post.status}"))
        
        return updated_post

    def delete_post(self, post_id: int, user_id: int) -> bool:
        post = self.post_repo.get_by_id(post_id, user_id)
        if not post:
            return False
        self.post_repo.delete(post)
        return True

    def publish_post(self, post_id: int, user_id: Optional[int] = None) -> bool:
        """
        Publishes a specific post to LinkedIn.
        Updates DB status, logs the results, and alerts the user.
        """
        post = self.post_repo.get_by_id(post_id, user_id)
        if not post:
            logger.error(f"Cannot publish post: Post {post_id} not found.")
            return False

        # Fetch the user to get credentials/email
        user = post.user
        if not user:
            logger.error(f"Cannot publish post: Post {post_id} has no associated user.")
            return False

        try:
            # Inject user token if present
            client = get_linkedin_client(user.linkedin_token)
            
            # Perform mock or real API call
            urn = client.publish_post(post.content, post.image_url)

            # Mark as POSTED and remember the LinkedIn URN so analytics can be synced later
            post.status = "POSTED"
            post.linkedin_post_urn = urn
            self.post_repo.update(post)

            # Initialize mock analytics metrics immediately upon publish
            self.analytics_repo.get_or_create_for_post(post.id)

            # Log success
            self.log_repo.create(Log(post_id=post.id, status="POST_SUCCESS"))

            # Notify user
            self.notifier.notify_post_published(user.email, post.title, post.id)
            return True

        except Exception as e:
            error_msg = str(e)
            logger.error(f"Failed to publish post {post_id}: {error_msg}")

            # Mark as FAILED
            post.status = "FAILED"
            self.post_repo.update(post)

            # Log failure
            self.log_repo.create(Log(post_id=post.id, status="POST_FAILED", error=error_msg))

            # Notify user of failure
            self.notifier.notify_post_failed(user.email, post.title, post.id, error_msg)
            return False

    def sync_analytics_from_linkedin(self, user_id: int) -> dict:
        """
        Refreshes likes/comments for the user's published posts using LinkedIn's
        Social Actions API. Shares and impressions aren't exposed by that API for
        personal profile posts, so existing values for those are left untouched.
        """
        user = self.user_repo.get_by_id(user_id)
        if not user or not user.linkedin_token:
            return {"synced": 0, "unavailable": 0, "available": False}

        client = get_linkedin_client(user.linkedin_token)
        posts = [
            p for p in self.post_repo.get_all_by_user(user_id, status="POSTED")
            if p.linkedin_post_urn
        ]

        synced = 0
        unavailable = 0
        for post in posts:
            metrics = client.fetch_engagement_metrics(post.linkedin_post_urn)
            if metrics is None:
                unavailable += 1
                continue
            existing = self.analytics_repo.get_or_create_for_post(post.id)
            self.analytics_repo.update_metrics(
                post_id=post.id,
                likes=metrics["likes"],
                comments=metrics["comments"],
                shares=existing.shares,
                impressions=existing.impressions,
            )
            synced += 1

        return {"synced": synced, "unavailable": unavailable, "available": True}

    def publish_pending_posts(self) -> int:
        """
        Invoked by background scheduler every minute.
        """
        pending = self.post_repo.get_pending_posts()
        if not pending:
            return 0

        logger.info(f"Scheduler: Found {len(pending)} pending posts to publish.")
        success_count = 0

        for post in pending:
            # Publish post (ignores user ownership since it's system scheduled)
            success = self.publish_post(post.id)
            if success:
                success_count += 1

        return success_count
