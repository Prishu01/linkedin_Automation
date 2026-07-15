from datetime import datetime
from pydantic import BaseModel, Field


class AnalyticsUpdate(BaseModel):
    likes: int = Field(0, ge=0)
    comments: int = Field(0, ge=0)
    shares: int = Field(0, ge=0)
    impressions: int = Field(0, ge=0)


class AnalyticsResponse(BaseModel):
    id: int
    post_id: int
    likes: int
    comments: int
    shares: int
    impressions: int
    updated_at: datetime

    class Config:
        from_attributes = True
