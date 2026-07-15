from datetime import datetime, timedelta
from typing import Optional
from pydantic import BaseModel, Field, field_validator


class PostGenerateRequest(BaseModel):
    topic: str = Field(..., min_length=2, max_length=200)
    industry: str = Field(..., min_length=2, max_length=100)
    audience: str = Field(..., min_length=2, max_length=100)
    tone: str = Field("professional", min_length=2, max_length=50)  # professional, casual, bold, etc.
    word_count: int = Field(150, ge=50, le=1000)
    include_emojis: bool = True
    include_hashtags: bool = True
    include_cta: bool = True
    include_image: bool = True
    include_caption: bool = True



class PostCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    content: str = Field(..., min_length=1)
    image_url: Optional[str] = Field(None, max_length=1024)
    scheduled_time: datetime

    @field_validator("scheduled_time")
    @classmethod
    def scheduled_time_not_in_past(cls, value: datetime) -> datetime:
        # Compare using naive UTC datetimes (DB column/scheduler use naive UTC time).
        now = datetime.now(value.tzinfo) if value.tzinfo else datetime.utcnow()
        if value < now - timedelta(minutes=5):
            raise ValueError("scheduled_time cannot be in the past.")
        return value


class PostUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    content: Optional[str] = None
    image_url: Optional[str] = Field(None, max_length=1024)
    scheduled_time: Optional[datetime] = None
    status: Optional[str] = None  # DRAFT, SCHEDULED, POSTED, FAILED


class PostResponse(BaseModel):
    id: int
    user_id: int
    title: str
    content: str
    image_url: Optional[str]
    scheduled_time: datetime
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }
