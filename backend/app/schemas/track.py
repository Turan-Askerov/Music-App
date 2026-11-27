from datetime import datetime
from pydantic import BaseModel, ConfigDict

class TrackBase(BaseModel):
    title: str
    artist: str
    album: str | None = None
    year: int | None = None
    genre: str | None = None
    mood: str | None = None
    youtube_id: str | None = None

class TrackCreate(TrackBase):
    file_path: str
    file_size_bytes: int = 0
    duration_seconds: float = 0.0
    mime_type: str = "audio/mpeg"
    cover_path: str | None = None
    has_video: bool = False
    video_path: str | None = None

class TrackUpdate(BaseModel):
    title: str | None = None
    artist: str | None = None
    album: str | None = None
    year: int | None = None
    genre: str | None = None
    mood: str | None = None
    youtube_id: str | None = None
    is_liked: bool | None = None

class TrackResponse(TrackBase):
    id: int
    duration_seconds: float
    file_size_bytes: int
    mime_type: str
    cover_url: str | None = None
    stream_url: str
    has_video: bool
    video_url: str | None = None
    play_count: int
    is_liked: bool
    created_at: datetime
    updated_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)

class TrackListResponse(BaseModel):
    total: int
    items: list[TrackResponse]
