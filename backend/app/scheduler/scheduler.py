from apscheduler.schedulers.background import BackgroundScheduler
from app.core.database import SessionLocal
from app.models.user import User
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


def sync_all_analytics():
    """
    Refreshes real like/comment counts from LinkedIn for every user with a
    connected account. Runs every 15 minutes. Best-effort per user — one
    user's failure (e.g. expired token) doesn't block the others.
    """
    db = SessionLocal()
    try:
        service = PostService(db)
        users = db.query(User).filter(User.linkedin_token.isnot(None)).all()
        total_synced = 0
        for user in users:
            try:
                result = service.sync_analytics_from_linkedin(user.id)
                total_synced += result["synced"]
            except Exception as e:
                logger.warning(f"Analytics sync failed for user {user.id}: {e}")
        if total_synced > 0:
            logger.info(f"Background Scheduler: Synced live LinkedIn metrics for {total_synced} posts.")
    except Exception as e:
        logger.error(f"Background analytics sync encountered error: {e}")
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
        scheduler.add_job(
            sync_all_analytics,
            "interval",
            minutes=15,
            id="linkedin_analytics_sync_job",
            replace_existing=True,
            max_instances=1,
            coalesce=True,
            misfire_grace_time=120,
        )
        scheduler.start()
        logger.info("Background scheduler started: publishing checked every minute, analytics synced every 15 minutes.")


def shutdown_scheduler():
    if scheduler.running:
        scheduler.shutdown()
        logger.info("Background scheduler shutdown completed.")
