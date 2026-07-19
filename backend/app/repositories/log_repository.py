from typing import List, Optional
from sqlalchemy.orm import Session
from app.models.log import Log


class LogRepository:

    def __init__(self, db: Session):
        self.db = db

    def create(self, log: Log) -> Log:
        self.db.add(log)
        try:
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        self.db.refresh(log)
        return log

    def get_all(self, limit: int = 100, offset: int = 0) -> List[Log]:
        return (
            self.db.query(Log)
            .order_by(Log.created_at.desc())
            .limit(limit)
            .offset(offset)
            .all()
        )

    def get_by_post_id(self, post_id: int) -> List[Log]:
        return (
            self.db.query(Log)
            .filter(Log.post_id == post_id)
            .order_by(Log.created_at.desc())
            .all()
        )
