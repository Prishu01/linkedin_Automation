from apscheduler.schedulers.background import BackgroundScheduler
from app.core.database import SessionLocal
from app.services.post_service import PostService
from app.core.logger import logger

scheduler = BackgroundScheduler()


def check_and_publish_posts():
    """
    Check for scheduled posts and publish them. Runs every 1 minute.
    """
    db = SessionLocal()
    try:
        service = PostService(db)
        published_count = service.publish_pending_posts()
        if published_count > 0:
            logger.info(f"Background Scheduler: Successfully published {published_count} pending posts.")
    except Exception as e:
        logger.error(f"Background Scheduler encountered error: {e}")
    finally:
        db.close()


def start_scheduler():
    if not scheduler.running:
        scheduler.add_job(
            check_and_publish_posts,
            "interval",
            minutes=1,
            id="linkedin_auto_post_job",
            replace_existing=True,
            max_instances=1,
            coalesce=True,
            misfire_grace_time=60,
        )
        scheduler.start()
        logger.info("Background scheduler started: Running every minute to check pending posts.")


def shutdown_scheduler():
    if scheduler.running:
        scheduler.shutdown()
        logger.info("Background scheduler shutdown completed.")
