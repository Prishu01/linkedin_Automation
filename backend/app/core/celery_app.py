from celery import Celery
from app.core.config import settings

# Initialize Celery app
celery_app = Celery(
    "linkedin_agent_tasks",
    broker=f"redis://{settings.redis_host}:6379/0",
    backend=f"redis://{settings.redis_host}:6379/0"
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
)


@celery_app.task(name="app.tasks.publish_post_task")
def publish_post_task(post_id: int):
    """
    Asynchronously publish a post. Useful for offloading requests from the web thread
    or scheduling high-volume tasks.
    """
    from app.core.database import SessionLocal
    from app.services.post_service import PostService
    from app.core.logger import logger

    logger.info(f"Celery task received: Publishing post ID {post_id}")
    db = SessionLocal()
    try:
        service = PostService(db)
        success = service.publish_post(post_id)
        return {"post_id": post_id, "success": success}
    except Exception as e:
        logger.error(f"Celery task error publishing post {post_id}: {e}")
        return {"post_id": post_id, "success": False, "error": str(e)}
    finally:
        db.close()
