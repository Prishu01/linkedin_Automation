from app.core.database import Base, engine, SessionLocal
from app.core.security import hash_password
from sqlalchemy import inspect, text

# Import all models
from app.models.user import User
from app.models.post import Post
from app.models.analytics import Analytics
from app.models.log import Log


def init_db():
    Base.metadata.create_all(bind=engine)

    # Check and add is_admin column if it doesn't exist
    try:
        inspector = inspect(engine)
        columns = [col['name'] for col in inspector.get_columns('users')]
        if 'is_admin' not in columns:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE users ADD COLUMN is_admin BOOLEAN DEFAULT FALSE"))
    except Exception as e:
        from app.core.logger import logger
        logger.error(f"Error checking/migrating users table: {e}")

    # Check and add linkedin_post_urn column if it doesn't exist
    try:
        inspector = inspect(engine)
        columns = [col['name'] for col in inspector.get_columns('posts')]
        if 'linkedin_post_urn' not in columns:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE posts ADD COLUMN linkedin_post_urn VARCHAR(255)"))
    except Exception as e:
        from app.core.logger import logger
        logger.error(f"Error checking/migrating posts table: {e}")

    # Seed default admin user if none exists
    db = SessionLocal()
    try:
        admin_exists = db.query(User).filter(User.is_admin == True).first()
        if not admin_exists:
            existing_admin_email = db.query(User).filter(User.email == "admin@example.com").first()
            if existing_admin_email:
                existing_admin_email.is_admin = True
                db.commit()
            else:
                new_admin = User(
                    full_name="System Administrator",
                    email="admin@example.com",
                    hashed_password=hash_password("admin1234"),
                    is_admin=True,
                    is_verified=True
                )
                db.add(new_admin)
                db.commit()
    except Exception as e:
        from app.core.logger import logger
        logger.error(f"Error seeding admin user: {e}")
    finally:
        db.close()