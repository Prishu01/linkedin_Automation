from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class LogResponse(BaseModel):
    id: int
    post_id: Optional[int]
    status: str
    error: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True
