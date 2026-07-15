from app.core.database import Base, engine

# Import all models
from app.models.user import User
from app.models.post import Post
from app.models.analytics import Analytics
from app.models.log import Log


def init_db():
    Base.metadata.create_all(bind=engine)